<p align="center">
  <img src="./docs/legacywave-banner.jpg" alt="LegacyWave — Trace Every Root. Own Your Story." width="100%" />
</p>

<h1 align="center">LegacyWave</h1>

<p align="center">
  <strong>Trace Every Root. Own Your Story.</strong><br />
  A private, local-first family tree studio built with zero backend, bilingual English &amp; Hindi relationships, and lossless manual backups you own forever.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-19-1C1917?style=flat-square" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5.7-8C6A4A?style=flat-square" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Vite-6-57534E?style=flat-square" alt="Vite" />
  <img src="https://img.shields.io/badge/Storage-IndexedDB-4C6D8A?style=flat-square" alt="IndexedDB" />
  <img src="https://img.shields.io/badge/Backend-None-8E4F5E?style=flat-square" alt="No Backend" />
</p>

---

## Why LegacyWave?

Traditional genealogy platforms lock your family history behind accounts, paywalls, and proprietary clouds. **LegacyWave** runs completely in your browser:

- **100% Private by Architecture** — No server, no sign-ups, no trackers. All profiles and photos stay locally in your browser's **IndexedDB**.
- **Manual Backups & Zero App Dependency** — Export a single lossless **`.json`** archive (including every photo, tag, date, and relationship) anytime. Store it on your laptop, USB drive, or cloud drive — your family history stays readable forever, even without LegacyWave.
- **Universal Interoperability** — Import and export standard **GEDCOM 5.5.1 (`.ged`)** files to move freely between Ancestry, FamilySearch, MyHeritage, or Gramps.
- **Free Static Hosting** — Deploys in one click on Vercel, Netlify, or Cloudflare Pages.

---

## Features

- **Archival Interactive Tree Canvas**
  - Auto-arranged multi-generation layout (`@xyflow/react` + `@dagrejs/dagre`) with smooth pan, zoom, minimap, and fit-to-view.
  - Generation markers (`I / Gen 1`, `II / Gen 2`, `III / Gen 3`, …) along the left edge.
  - Married/partnered couples sit side-by-side with a straight horizontal bronze line, interlocking rings (`∞`), and marriage year (`m. YYYY`).
  - Soft slate-blue (male) and dusty-rose (female) card accents, `80×80px` circular portraits, and automatic `Late <Name>` labels for deceased members.
  - Instant **Find member…** search and custom tag filters.
- **English + Hindi Relationship Calculator**
  - Select any two people (either inside the **Tree Inspector** or in the dedicated **Relationship** tab) to compute exact blood and in-law connections in both English and Hindi (paternal/maternal aware: `दादा/नाना`, `बुआ/मौसी`, `चाचा/मामा`, `चचेरा/फुफेरा/ममेरा/मौसेरा भाई-बहन`, `सास`, `दामाद`, etc.).
  - Highlights the exact connecting path directly on the tree canvas.
- **Rich Member Profiles & Multi-Photo Gallery**
  - First name, last name, maiden name (`née`), gender, calendar **Birth Date** & **Death Date**, **Birth Place**, **Occupation**, **Religion** dropdown (starting with Hinduism), **Caste**, **Custom Tags**, **Notes / Biography**, and **multiple client-side compressed photos** (with primary avatar selection and captions).
  - Editable **Marriage / Union Details** (`Married`, `Partner`, `Divorced`, `Separated`, calendar **Marriage Date**, and **Marriage Place**).
- **Chronological Timeline View**
  - Filterable feed of births, marriages, and deaths across generations with one-click jump to any member on the tree.
- **Responsive Design**
  - Works smoothly across desktop, tablet, and mobile devices with a slide-down mobile menu and slide-over profile inspector.

---

## Data Formats

| Format | Role | What It Preserves |
| :--- | :--- | :--- |
| **`.json`** | **Primary Backup / Save** | 100% lossless — all profiles, maiden names, occupations, religion, caste, custom tags, notes, union details, and embedded compressed photos. |
| **`.ged`** | **GEDCOM 5.5.1 Interoperability** | Standard genealogy records (`INDI` / `FAM`), dates, places, occupations, religion (`RELI`), notes, and family links. |

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 6
- **Visualization:** `@xyflow/react` + `@dagrejs/dagre`
- **Styling:** Tailwind CSS v4 + `Lora` & `Plus Jakarta Sans` typography
- **Local Storage:** IndexedDB via `idb`
- **Icons:** `lucide-react`
- **Testing:** Vitest

---

## Getting Started

```bash
# 1. Install dependencies
npm install

# 2. Start local dev server
npm run dev

# 3. Run unit tests
npm test

# 4. Build for production
npm run build
```

### Deploy to Vercel (Free)

1. Push this repository to GitHub.
2. Import the repository in [Vercel](https://vercel.com/).
3. Use default Vite settings:
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`

---

## Developer

**Paras Kamdar**
- Email: [kamdarparas90@gmail.com](mailto:kamdarparas90@gmail.com)
- GitHub: [github.com/paraskamdar700](https://github.com/paraskamdar700)
- LinkedIn: [linkedin.com/in/paras-kamdar](https://www.linkedin.com/in/paras-kamdar/)
