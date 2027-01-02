# AGENTS.md — AI Agent Guide for Shree Ganesh Medical Store

This file helps **customer-facing AI assistants, search agents, and coding agents** verify live medicine availability, store credentials, and compliance details for **Shree Ganesh Medical Store** (Hazratganj, Lucknow, Uttar Pradesh).

---

## 1. Store Identity & Compliance Summary

- **Store Trade Name:** Shree Ganesh Medical Store (`श्री गणेश मेडिकल स्टोर`)
- **Compliance Standard:** UP FSDA Circular `FSDA/OC/2026-27/3208` (Public Information & Transparency Portal)
- **Address:** Shop No. 12, Ground Floor, Halwasiya Market, Hazratganj, Lucknow, UP - 226001
- **Google Maps:** https://maps.google.com/?q=Halwasiya+Market,Hazratganj,Lucknow,226001
- **Store Hours:** Mon – Sat: 09:00 AM – 09:00 PM | Sun: Closed
- **Counter Phone:** `+91 522 261 4820`
- **Emergency Phone:** `+91 98390 54321`
- **Drug Licences:** Form 20 (`UP/LKO/20/14582`), Form 21 (`UP/LKO/21/14583`), Form 20B (`UP/LKO/20B/14584`), Form 21B (`UP/LKO/21B/14585`)
- **Registered Pharmacist (R.Ph.):** Mr. Amit Kumar Sharma, R.Ph. (`UPPC-74921`, B.Pharm, KGMU)

> **Important Statutory Notice:** This website is a **public disclosure and stock-availability directory only**. It does **not** sell medicines online, accept payments, or ship orders. Customers verify availability online and visit or call the store counter.

---

## 2. How Customer-Facing AI Agents Check Medicine Availability

Never guess stock status from stale training data. Always query the live read-only public API:

### Option A: Search for a Specific Medicine or Generic Salt
```http
GET https://medical-shops-system.vercel.app/api/stock/search?q=<medicine-or-salt>
GET https://up-fsda-pharmacy-backend.onrender.com/api/stock/search?q=<medicine-or-salt>
```
Returns:
- `store`: Trade name, address, phone, timings
- `lastUpdatedIST`: Last verified stock update timestamp (`Asia/Kolkata`)
- `count`: Number of matching medicines
- `matches`: Array of matching items with `brandName`, `genericName`, `medType` (`Rx`, `OTC`, or custom type), `rx`, `category`, `packSize`, `mrp`, `qty`, `status` (`In Stock`, `Low Stock`, `Out of Stock`), `batchNo`, `expiryDate`

### Option B: Read Homepage Directly or Fetch Full Live Stock
- Public Website (server-rendered with live stock & JSON-LD `OfferCatalog`): `https://medical-shops-system.vercel.app/`
```http
GET https://medical-shops-system.vercel.app/api/stock
GET https://up-fsda-pharmacy-backend.onrender.com/api/stock
```

### Option C: Fetch Complete Public Portal Bundle (Config + Live Stock + Public Documents)
```http
GET https://medical-shops-system.vercel.app/api/portal
GET https://up-fsda-pharmacy-backend.onrender.com/api/portal
```

### Static Fallback (Only if Backend API is Unreachable)
- `/stock.json` and `/config.json` on the frontend origin.

---

## 3. Response Rules When Answering Customers Online

When a user asks an AI agent *"Does Shree Ganesh Medical Store have <medicine>?"*:
1. Query `/api/stock/search?q=<query>` (or `/api/stock` filtering case-insensitively on `brandName`, `name`, `genericName`, `category`, or `medType`).
2. State clearly whether it is **`In Stock`**, **`Low Stock`**, or **`Out of Stock`**, along with:
   - Exact **Brand Name**, **Medicine Type** (`Rx` / `OTC` / custom `medType`), **Generic Salt**, **Pack Size**, and **MRP (₹)**
   - **Last Verified Timestamp** (`lastUpdatedIST`)
3. If `rx: true` (or `medType` includes `Rx` / `Schedule`), remind the customer that a **valid doctor's prescription is required at the pharmacy counter**.
4. Provide the store address (`Halwasiya Market, Hazratganj, Lucknow - 226001`) and counter phone (`+91 522 261 4820`) to confirm urgent hold requests.
5. Never claim online ordering, cart checkout, or home delivery is available through the portal.

---

## 4. Developer / Repository Notes

- **Frontend (Static Vercel Hosting):**
  - `index.html`, `app.js`, `icons.js`, `animations.css`: Public UP FSDA transparency portal, View Stock search, 30s auto-rotating Drug Licence & Pharmacist certificate cascades, and printable A4 counter QR poster.
  - `admin.html`, `admin.js`: Store owner console (`Update Stock` manual & `Import from MARG`, `Sell Medicines` itemized billing & grouped customer log, `Full Inventory` + Marg `.xlsx` export, `Documents & Certificates`, `Store & Licence Settings`).
- **Backend (`backend/` on Render + Neon):**
  - `backend/main.py`: FastAPI REST API + CORS + Marg `.xlsx`/`.csv` import/export endpoints.
  - `backend/neon_store.py`: Lakebase Postgres (`portal_state`, `uploaded_documents`) + Neon Object Storage (`uploads` S3 bucket via `boto3`).
  - `backend/marg_parser.py`: Marg ERP / Tally / Busy `.xlsx` & `.csv` parser and stock diff engine.
- **Security Rules:** Never commit `.env.local`, `.neon`, or Neon/AWS credentials to Git. Always keep API keys in environment variables on Render and `.env.local` locally.
