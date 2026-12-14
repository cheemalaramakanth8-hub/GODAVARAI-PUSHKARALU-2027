# 🙏 Pushkaralu QR Seva: Vercel Deployment (GitHub + Antigravity + Vercel)

Idi Vercel kosam marchina version: backend Vercel serverless API, database Vercel lo free Postgres (Neon).

## Files
```
api/index.js     # Backend API (5 options ki endpoints)
public/index.html# Frontend
schema.sql       # Database tables (Postgres)
setup.js         # Tables + volunteer logins create chestundi (okasari run)
generate-qrs.js  # Print cheyyadaniki QR sheet
vercel.json, package.json
```

## Step 1: Antigravity lo project open
1. Zip unzip chesi folder ni Antigravity lo open cheyyandi (File → Open Folder).
2. Terminal open chesi: `npm install`

## Step 2: GitHub ki upload
1. github.com lo kotha **private repository** create cheyyandi (e.g. `pushkaralu-qr-seva`).
2. Antigravity terminal lo (GitHub ichina commands ila untayi):
```bash
git init
git add .
git commit -m "first version"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/pushkaralu-qr-seva.git
git push -u origin main
```

## Step 3: Vercel lo deploy
1. vercel.com lo GitHub tho login avvandi.
2. **Add New → Project** → mee repo select → **Import**.
3. Framework Preset: **Other**. Build settings emi marchakandi. **Deploy** nokkandi.
(First deploy lo login work avvadu, ippudu database inka ledu. Parledu.)

## Step 4: Database add (Vercel lo)
1. Vercel project → **Storage** tab → **Create Database** → **Neon (Postgres)** select chesi create cheyyandi, project ki connect cheyyandi.
2. Idi `DATABASE_URL` environment variable automatic ga add chestundi (Settings → Environment Variables lo chudochu).

## Step 5: JWT_SECRET add
Settings → Environment Variables → `JWT_SECRET` = oka long random string (40+ characters) → Save.
Tarvata **Deployments → latest → Redeploy**.

## Step 6: Tables + volunteer logins create (okasari)
1. Vercel → Storage → mee database → **.env.local** tab (leda Connection string) nundi `DATABASE_URL` value copy cheyyandi.
2. Antigravity terminal lo (quotes tho):
```bash
node setup.js "PASTE_DATABASE_URL_HERE" 20
```
(20 = counters sankhya.) Output lo ID, password, counter vastayi. **Ivi save chesi** prati volunteer ki vaari credentials ivvandi.

## Step 7: Verify
- `https://YOUR-APP.vercel.app` open cheyyandi → login page vastundi.
- `https://YOUR-APP.vercel.app/api/alerts` open chesthe `{"error":"Login required"}` vaste backend run avtundi.
- Login ayyi: Data Entry → Checkpoint → Raise → Find → Delete test cheyyandi (phone lo kuda).

## Step 8: QRs print
```bash
FROM=1 TO=500 npm run qrs
```
`qr-sheet.html` browser lo open chesi print cheyyandi.

## Updates push cheyyadam
Code marchaka: `git add . && git commit -m "update" && git push`. Vercel automatic ga redeploy chestundi.

## Troubleshooting
- **Login lo "Server JWT_SECRET set cheyyaledu"**: Step 5 chesi redeploy cheyyandi.
- **"Server error: ..." vaste**: DATABASE_URL set ayyindo, Step 6 run ayyindo check cheyyandi.
- **404**: `public` folder and `api/index.js` GitHub lo unnayo check cheyyandi.
- **Camera open avvadu**: HTTPS link (vercel.app) vadandi. Photo button / manual code kuda untayi.

## Important notes
- **Vercel Hobby (free) plan non-commercial use kosam.** Pedda event ki Pro plan avasaram avvachu, Vercel terms check cheyyandi.
- **Aadhaar**: last 4 digits matrame store. Contact numbers sensitive, HTTPS, strong JWT_SECRET, event tarvata data delete cheyyandi.
- **Alerts**: dashboard prati 8 sec ki check chestundi.
- **Counters** 1,2,3... physical order lo undali (next/previous = ±1).
