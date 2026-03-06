# HR Management Dashboard System

A complete frontend HR dashboard to manage:

- Employee records (add, edit, delete, search)
- Daily attendance (present, absent, WFH, half-day, on leave)
- Leave workflow (create requests, approve/reject, delete)
- Leave balances (entitlement vs used vs remaining)
- Dashboard KPIs (employee count, present/absent today, pending leaves, approved leave days)
- Data export to JSON
- Local data persistence using browser `localStorage`

## Project Files

- `index.html` — dashboard structure and sections
- `style.css` — responsive UI styling
- `app.js` — business logic, calculations, data persistence

## How to Run

### Option 1: Open directly

Open `index.html` in your browser.

### Option 2: Run with a simple local server (recommended)

From the project root:

```bash
python3 -m http.server 8000
```

Then visit:

```text
http://localhost:8000
```

## Notes

- The app starts with demo data on first load.
- Use **Reset Data** to restore demo data at any time.
- Use **Export Data** to download all current HR records as JSON.