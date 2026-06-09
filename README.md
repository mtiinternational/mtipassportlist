# MTI International — Passport List (Simple Web App)

This is a small client-side web app to store passport records in your browser. Data is saved to `localStorage`, so it will persist after refresh or when you close and reopen the browser on the same machine and profile.

How to use
- Open `index.html` in a browser (double-click or right-click -> Open with)
- Home: press **Add New Passport** to open the form
- Fill fields and press **Save Passport** — the SR No. is automatic
- Use **View Full List** to see all records in a table

Download PDF
- Use the **Download PDF** button to download the full passport list as a PDF.

Run locally
- Easiest: open `index.html` in a browser (double-click). This runs the app without a server.
- For a simple local server (recommended to avoid file:// limits), run one of these in the project folder:

```powershell
# using Python 3 (Windows PowerShell)
python -m http.server 8000
# then open http://localhost:8000 in your browser
```

```bash
# using npx serve (no install required)
npx serve . -l 8000
# then open http://localhost:8000
```

Deployment options (static site)
- GitHub Pages: push this folder to a GitHub repo and enable Pages from the `main` branch (root). The site will serve these static files.
- Netlify: create a new site and drag & drop the folder, or connect your GitHub repo and deploy.
- Vercel: import the repo and deploy as a static site. Select the root folder as the project.

Run with Node + SQLite (server mode)
1. Install Node (>=14) and in the project folder run:

```powershell
npm install
npm start
# server listens on port 3000 by default
```

2. Open http://localhost:3000 — the frontend will detect the server and use the database-backed API.

PDF Download
- Use the **Download PDF** button on the Home or Full List views. The PDF is generated in the browser and downloaded as `passports.pdf`.

Notes and caveats
- Data is stored in the browser's `localStorage` (key `mti_passports_v1`). If you open the site from another device or browser profile, records will not be shared unless you export/import or use a server.
- If you want cloud-backed persistence (multiple devices, shared access), I can add a small server (Node/Express + SQLite) and an API to save/load records.


Notes
- Data is stored only in your browser's localStorage (`mti_passports_v1`). To transfer data, export the storage or copy files.
- No server is required.
