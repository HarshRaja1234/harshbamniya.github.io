# 🦊 Tikku Run

Ek chhote fox ka bada safar: 3 worlds aur 21 levels wala free platformer game. Phone aur PC dono par chalta hai.

## 🔗 Zaroori links

| Kya | Link |
|---|---|
| 🎮 **Game** | https://harshraja1234.github.io/harshbamniya.github.io/tikku-run/ |
| 📊 **Dashboard (stats)** | https://harshraja1234.github.io/harshbamniya.github.io/tikku-run/stats.html |
| 🔒 Privacy policy | https://harshraja1234.github.io/harshbamniya.github.io/tikku-run/privacy.html |
| 📈 GoatCounter (visitors, events) | https://harshbamniya1432.goatcounter.com |
| 🔥 Firebase database | https://console.firebase.google.com/project/tikku-run/firestore |
| 👤 Firebase users | https://console.firebase.google.com/project/tikku-run/authentication/users |

**Dashboard** mein ye sab dikhta hai:
- har mode mein kitne khiladi hain
- is hafte kitne log active the
- aaj ka challenge kitno ne khela
- invite se kitne dost aaye
- har level par kitne khiladi ruke (sabse mushkil level kaunsa hai)
- har mode ke Top 5

Isme login nahi lagta. Page par **↻ Refresh** dabao to naya data aata hai.

## 📁 Files

| File | Kaam |
|---|---|
| `index.html` | game ka page (Firebase aur GoatCounter ki setting bhi yahin hai) |
| `game.js` | poora game: levels, boss, kirdaar, online leaderboard, invite |
| `stats.html` | dashboard |
| `sw.js` | offline chalane wala service worker. Har update par iska `CACHE` version badhao |
| `manifest.json`, `icon-*.png` | phone par app jaisa install karne ke liye |
| `privacy.html` | privacy policy (Play Store aur Facebook login ke liye) |

Made by Harsh Bamniya
