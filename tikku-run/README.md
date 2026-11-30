# 🦊 Tikku Run

Ek chhote fox ka bada safar: 3 worlds aur 21 levels wala free platformer game. Phone aur PC dono par chalta hai.

## 🔗 Zaroori links

| Kya | Link |
|---|---|
| 🎮 **Game** | https://harshraja1234.github.io/harshbamniya.github.io/tikku-run/ |
| 📊 **Dashboard (stats)** | https://harshraja1234.github.io/harshbamniya.github.io/tikku-run/stats.html |
| 💰 **Admin (kharid → gems)** | https://harshraja1234.github.io/harshbamniya.github.io/tikku-run/admin.html |
| 🔒 Privacy policy | https://harshraja1234.github.io/harshbamniya.github.io/tikku-run/privacy.html |
| 📄 Terms, Refund, Contact | https://harshraja1234.github.io/harshbamniya.github.io/tikku-run/policies.html |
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

## 📺 Ads ("ad dekho, inaam lo")

Game mein ye ad wali jagah taiyaar hain:
- **💎 Gems Kharido** screen: ad dekho, +50 gems (din mein 5 baar tak)
- **Game over**: **5 ad** dekho, 1 jaan wapas (jitni baar chaho)
- **World Map**: ad dekho, agla level shield ke saath shuru karo

Abhi ads **band** hain, isliye ad wale buttons chhupe rehte hain. Chalu karne ke liye `index.html` mein `ADS_CONFIG` badlo:
- AdSense approve hone ke baad: `{ provider: 'adsense', client: 'ca-pub-XXXXXXXXXXXXXXXX' }`
- Game CrazyGames par ho to: `{ provider: 'crazygames' }`

**Test karna ho to** link ke aakhir mein `?adtest=1` lagao. Isme nakli ad chalta hai, asli paise nahi:
https://harshraja1234.github.io/harshbamniya.github.io/tikku-run/?adtest=1

Gems se ye cheezein bina ad ke bhi milti hain:
- game over par **500 gems mein 1 jaan wapas**
- map par, game shuru karne se pehle, **500 gems mein +1 jaan** (ek game mein max 2)

## 💰 Asli paise (₹) se gems

Packs: **₹10 = 500 💎**, **₹49 = 3,000 💎**, **₹99 = 7,000 💎**. Ye game.js mein `GEM_PACKS` mein badal sakte ho.

**Sabse achha: Razorpay (gems apne aap milte hain).** Payment server ka code aur poora setup guide PC par `F:\harsh\ai models\New Game\payments-worker\` folder mein hai (`SETUP - Razorpay.md`). Server ka link `PAY_CONFIG.worker` mein daalte hi UPI ki jagah Razorpay chalega.

**Bina Razorpay ke:** `index.html` mein `PAY_CONFIG` bharo:
- `upi: 'tumhari-upi-id@bank'`: phone par pack dabate hi UPI app khulega, amount aur note pehle se bhara hoga
- ya `link: 'https://rzp.io/...'`: Razorpay ya Instamojo payment page

Jab tak dono khaali hain, packs par "(jald)" likha aata hai.

**Admin page mein aur kya hai:** 💰 Kamaai (aaj / is mahine / kul), ✍️ haath se free gems, 🌐 Hinglish/English button, aur 👥 **Admins**. Admins box mein malik (hb8084@gmail.com) kisi ka Google email daal ke use admin bana sakta hai ya hata sakta hai. Admin kharid approve kar sakte hain, gems de sakte hain aur kamaai dekh sakte hain. Admin jodna/hatana sirf malik kar sakta hai.

**Payment aane ke baad gems kaise dein (aasaan tarika: Admin page):**
1. **Admin page** kholo: https://harshraja1234.github.io/harshbamniya.github.io/tikku-run/admin.html. Ye sirf game wale Google account se khulta hai.
2. Jo khiladi pack dabata hai, uski kharid **"Pending kharid"** list mein apne aap aa jaati hai: naam, ₹, gems, Player ID, time.
3. UPI app mein dekho ki paise aaye hain, phir **✅ Gems do** dabao. Paise nahi aaye ya kharid do baar likhi hai, to **Hatao** dabao.
4. Khiladi ko 15 second mein gems mil jaate hain. Page har 30 second mein khud refresh hota hai.

**Purana tarika (Firebase console se, agar kabhi zaroorat pade):**
1. Payment ke note mein `TikkuRun <gems> <Player ID>` likha hoga. Khiladi apna Player ID store screen se copy bhi kar sakta hai.
2. Firebase console kholo (**hb8084@gmail.com** account se): Firestore Database → Data → **+ Start collection** → naam `grants`. Collection pehle se bani ho to bas use kholo.
3. **Document ID** = khiladi ka **Player ID**. Field: `gems`, type **number**, value = us khiladi ke **ab tak ke kul kharide gems**.
   - Pehli baar 500 kharide: `gems = 500`
   - Baad mein 3000 aur kharide: `gems = 3500` (jodna hai, naya document nahi banana)
4. Game 15 second ke andar khud check karta hai aur naye gems khiladi ke wallet mein daal deta hai. Khiladi "KHARIDE GEMS CHECK KARO" bhi daba sakta hai.

Security: `grants` mein sirf admin (tumhara Google account) likh sakta hai. Har khiladi sirf apna document padh sakta hai. `buyreq` (pending kharid) mein khiladi sirf apne naam se, aur sirf sahi daam wala pack likh sakta hai. Use padh ya badal sirf admin sakta hai.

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
