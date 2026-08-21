# 🏆 Geier Golf Trophy 2026 — Golfclub Geier

Eine mobile-first Web-Applikation (PWA) für das Golf-Turnier in Bulgarien (Varna / Kap Kaliakra), 10. – 15. August 2026. Entwickelt für den **Golfclub Geier** mit Next.js (App Router), React, TypeScript und Tailwind CSS.

---

## 🎯 Features
- 📊 **Live Leaderboard**: Automatische Berechnung der Netto-Stableford-Punkte & Bonuspunkte.
- 🎯 **Sonderwertungen**: Punkte-Eingabe für *Nearest to the Pin (NTP)* und *Longest Drive (LD)* (+2 Zusatzpunkte pro Wertung).
- ⛳ **Course Handicap Rechner**: Automatische Spielvorgabenberechnung nach DGV/USGA ($\text{Math.round}(\text{HCP} \times (\text{Slope} / 113) + (\text{CR} - \text{Par}))$).
- 🎲 **Tag 1 Scramble**: Synchronisierte Wertung für das 2er-Scramble auf Thracian Cliffs.
- 💾 **Offline-Storage**: Automatische Speicherung aller Ergebnisse in `localStorage`.
- 📱 **Mobile-First PWA**: Optimiert für Smartphones und Tablets.

---

## 💻 Lokale Entwicklung

```bash
# 1. In den Projektordner wechseln
cd "Golfturnier 2026"

# 2. Abhängigkeiten installieren
npm install

# 3. Entwicklungsserver starten
npm run dev
```

Die Applikation ist anschliessend unter **http://localhost:3000** erreichbar.

---

## 🚀 Deployment auf GitHub & Vercel

Um das Projekt auf GitHub und Vercel zu veröffentlichen:

### 1. Git Repository initialisieren & Commit erstellen
```bash
git init
git add .
git commit -m "Initial release of Geier Golf Trophy 2026"
```

### 2. GitHub Repository verknüpfen & pushen
```bash
git branch -M main
git remote add origin https://github.com/DEIN_GITHUB_USER/golfturnier-2026.git
git push -u origin main
```

### 3. Vercel Deployment
1. Gehe zu [Vercel Dashboard](https://vercel.com/dashboard)
2. Klicke auf **"Add New..."** ➔ **"Project"**
3. Importiere das GitHub Repository **`golfturnier-2026`**
4. Klicke auf **"Deploy"** (Vercel erkennt das Next.js Framework automatisch)
