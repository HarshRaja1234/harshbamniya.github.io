"""
Live traffic demo for the website (runs on GitHub Actions every ~30 min).

For each camera slot: download the newest ~10 s TfL JamCam clip, run YOLO + ByteTrack,
draw boxes, count each MOVING vehicle once, and write a small H.264 video for the page.
If a camera is switched off (TfL then shows a still grey card), the next backup camera is used.

Output folder (given as the first argument):
  cam1.mp4 / cam1.jpg, cam2.mp4 / cam2.jpg, latest.json
Camera images: Powered by TfL Open Data.
"""
import json
import os
import subprocess
import sys
import urllib.request
from datetime import datetime, timezone

import cv2
import numpy as np
from ultralytics import YOLO

OUT = sys.argv[1] if len(sys.argv) > 1 else "traffic-live"
MODEL = os.environ.get("TRAFFIC_MODEL", "yolo11s.pt")
CLIP_URL = "https://s3-eu-west-1.amazonaws.com/jamcams.tfl.gov.uk/{}.mp4"

# Each slot: first camera that works is used. All are head-on street views with motorbikes.
SLOTS = [
    [("00001.06714", "A205 Upper Richmond Rd, East Sheen"),
     ("00001.03761", "Westhorne Ave, Eltham"),
     ("00001.08951", "A41 Finchley Rd, Swiss Cottage")],
    [("00001.02315", "Barking Rd / Green St, East Ham"),
     ("00001.01414", "A10 Stoke Newington Rd"),
     ("00002.00871", "A406 Fore St, Edmonton")],
]
CLASSES = {1: "cycle", 2: "car", 3: "bike", 5: "bus", 7: "truck"}
COLORS = {1: (60, 220, 220), 2: (248, 189, 56), 3: (128, 222, 74), 5: (36, 191, 251), 7: (133, 113, 251)}  # BGR
WORK = (704, 576)       # 2x the camera size: small vehicles are found better
OUT_SIZE = (528, 432)   # what the page shows
MIN_FRAMES, MIN_MOVE = 5, 25  # a vehicle counts if tracked 5+ frames and it moved 25+ px


def ffmpeg_exe():
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except ImportError:
        return "ffmpeg"


def download(cam_id, path):
    req = urllib.request.Request(CLIP_URL.format(cam_id), headers={"User-Agent": "traffic-demo"})
    with urllib.request.urlopen(req, timeout=30) as r:
        data = r.read()
    with open(path, "wb") as f:
        f.write(data)


def read_frames(path):
    cap = cv2.VideoCapture(path)
    fps = cap.get(cv2.CAP_PROP_FPS) or 25.0
    frames = []
    while True:
        ok, fr = cap.read()
        if not ok:
            break
        frames.append(fr)
    cap.release()
    return frames, fps


def is_live(frames):
    """Camera off -> TfL sends a still card. A real clip has motion between frames."""
    if len(frames) < 20:
        return False
    a = cv2.cvtColor(frames[0], cv2.COLOR_BGR2GRAY).astype(np.int16)
    diffs = [np.abs(cv2.cvtColor(f, cv2.COLOR_BGR2GRAY).astype(np.int16) - a).mean() for f in frames[5::10]]
    return max(diffs) > 2.0


def detect(model, frames):
    votes, path, out = {}, {}, []
    for i, fr in enumerate(frames):
        fr = cv2.resize(fr, WORK, interpolation=cv2.INTER_CUBIC)
        r = model.track(fr, persist=i > 0, classes=list(CLASSES), conf=0.3, imgsz=704,
                        verbose=False, tracker="bytetrack.yaml")[0]
        for b in r.boxes:
            c = int(b.cls[0])
            lab = CLASSES[c]
            x1, y1, x2, y2 = map(int, b.xyxy[0])
            tid = int(b.id[0]) if b.id is not None else None
            if tid is not None:
                v = votes.setdefault(tid, {})
                v[lab] = v.get(lab, 0) + 1
                cx, cy = (x1 + x2) / 2, (y1 + y2) / 2
                p = path.setdefault(tid, [cx, cy, cx, cy])
                p[2], p[3] = cx, cy
            cv2.rectangle(fr, (x1, y1), (x2, y2), COLORS[c], 2)
            t = lab + (f" #{tid}" if tid is not None else "")
            (tw, th), _ = cv2.getTextSize(t, cv2.FONT_HERSHEY_SIMPLEX, 0.45, 1)
            cv2.rectangle(fr, (x1, y1 - th - 6), (x1 + tw + 4, y1), COLORS[c], -1)
            cv2.putText(fr, t, (x1 + 2, y1 - 4), cv2.FONT_HERSHEY_SIMPLEX, 0.45, (10, 10, 10), 1)
        out.append(cv2.resize(fr, OUT_SIZE, interpolation=cv2.INTER_AREA))
    counts = {v: 0 for v in CLASSES.values()}
    for tid, v in votes.items():
        x0, y0, x1, y1 = path[tid]
        if sum(v.values()) >= MIN_FRAMES and ((x1 - x0) ** 2 + (y1 - y0) ** 2) ** 0.5 >= MIN_MOVE:
            counts[max(v, key=v.get)] += 1
    return out, counts


def write_mp4(frames, fps, path):
    """Small browser-friendly H.264 (yuv420p, faststart, no audio)."""
    w, h = OUT_SIZE
    cmd = [ffmpeg_exe(), "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "bgr24",
           "-s", f"{w}x{h}", "-r", f"{fps:.3f}", "-i", "-", "-an", "-c:v", "libx264",
           "-preset", "slow", "-crf", "30", "-pix_fmt", "yuv420p", "-movflags", "+faststart", path]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for f in frames:
        p.stdin.write(f.tobytes())
    p.stdin.close()
    if p.wait() != 0:
        raise RuntimeError("ffmpeg failed")


def main():
    os.makedirs(OUT, exist_ok=True)
    cams = []
    for n, slot in enumerate(SLOTS, 1):
        for cam_id, name in slot:
            tmp = os.path.join(OUT, f"_raw{n}.mp4")
            try:
                download(cam_id, tmp)
                frames, fps = read_frames(tmp)
                if not is_live(frames):
                    print(f"[skip] {name}: camera off / still image")
                    continue
                model = YOLO(MODEL)  # fresh tracker for every clip
                boxed, counts = detect(model, frames)
                write_mp4(boxed, fps, os.path.join(OUT, f"cam{n}.mp4"))
                cv2.imwrite(os.path.join(OUT, f"cam{n}.jpg"), boxed[len(boxed) // 2], [cv2.IMWRITE_JPEG_QUALITY, 75])
                cams.append({"slot": n, "id": cam_id, "name": name, "video": f"cam{n}.mp4",
                             "poster": f"cam{n}.jpg", "counts": counts})
                print(f"[ok] {name}: {counts}")
                break
            except Exception as e:  # network / bad clip -> try the next camera
                print(f"[error] {name}: {e}")
            finally:
                if os.path.exists(tmp):
                    os.remove(tmp)
    if not cams:
        sys.exit("No camera worked this time.")
    with open(os.path.join(OUT, "latest.json"), "w") as f:
        json.dump({"updated": datetime.now(timezone.utc).isoformat(timespec="seconds"),
                   "model": os.path.basename(MODEL), "cams": cams}, f, indent=1)


if __name__ == "__main__":
    main()
