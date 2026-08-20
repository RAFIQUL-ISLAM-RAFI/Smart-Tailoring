# THREADLINE

A premium, database-driven management platform for a tailoring studio — built on top of the existing **TailoringShopDB** SQL Server schema.

THREADLINE turns the ten tables in `TailoringShopDB` (Customer, Orders, Order_item, Order_status, Design, Fabric, Employee, Payment, Delivery, Measurement) into a full working product: a dashboard, an order pipeline with a visual status timeline, a fabric inventory with stock indicators, customer fitting profiles, and more — all wired to real REST endpoints, with no mock data.

---

## 1. Overview

- **Frontend:** vanilla HTML/CSS/JS single-page app (no framework), styled with a custom design system, Chart.js for analytics.
- **Backend:** Node.js + Express REST API using the `mssql` driver against SQL Server.
- **Database:** the supplied `TailoringShopDB` schema, used as-is — no structural changes.

The design identity ("THREADLINE") is original: an ink/bone/brass/oxblood palette, `Fraunces` + `Inter` + `IBM Plex Mono` type system, and a tape-measure motif used as a signature divider and as the order-status progress track.

## 2. Features

- **Dashboard:** live totals (customers, orders, revenue, pending payments, fabric stock, active deliveries), orders-by-status and payment-status charts, popular designs, low-stock fabric list, recent orders/payments, upcoming deliveries.
- **Orders:** searchable/filterable list, multi-item order creation (customer → items → design/fabric/qty/price → auto-computed total), a detail view with a Pending → Confirmed → … → Delivered visual timeline, in-place status updates, and safe deletion (cleans up related payments/deliveries/items in one transaction).
- **Customers, Employees, Designs, Fabrics, Payments, Deliveries:** full CRUD with search, validation, loading/success/error states and toasts. Fabrics show a stock-level indicator; payments and deliveries pick an order from a live list.
- **Measurements:** a fitting-card view per customer (not a bare table) with add/edit/delete.
- **Global search:** one search box in the topbar, grouped results across customers, orders, employees, fabrics and designs.
- **Dark mode:** toggle in the topbar, persisted to `localStorage`, charts and modals re-theme correctly.
- **Responsive:** collapsible sidebar on tablet/mobile, tables become stacked cards on small screens.

## 3. Tech stack

| Layer     | Choice |
|-----------|--------|
| Frontend  | HTML5, CSS3 (custom design system), vanilla JS, Chart.js |
| Backend   | Node.js, Express.js |
| Database  | Microsoft SQL Server, via `mssql` |
| Security  | Helmet, CORS, parameterized queries throughout, centralized error translation |

## 4. Architecture

```
TailoringShop/
├── frontend/
│   ├── index.html
│   ├── css/
│   │   ├── style.css        # design tokens + all components
│   │   └── responsive.css
│   ├── js/
│   │   ├── api.js           # fetch wrapper / REST client
│   │   ├── utils.js         # toast, modal, formatters
│   │   ├── crud-page.js     # generic list+CRUD engine (used by 6 of the 9 modules)
│   │   ├── state.js         # theme persistence
│   │   ├── app.js           # routing, sidebar, topbar search, theme toggle
│   │   └── {dashboard,orders,customers,measurements,designs,fabrics,employees,payments,deliveries}.js
│   └── assets/
│
├── backend/
│   ├── server.js
│   ├── config/database.js       # connection pool
│   ├── middleware/errorHandler.js  # translates raw SQL errors into safe messages
│   ├── routes/                  # one file per resource
│   ├── controllers/             # generic CRUD controller + order/dashboard/search controllers
│   ├── services/                # generic CRUD factory + order/dashboard services (joins, transactions)
│   └── utils/ApiError.js
│
├── database/
│   └── TailoringShopDB.sql      # the supplied schema + sample data, unmodified
│
├── .env.example
├── package.json
└── README.md
```

Most reference-style tables (Customer, Employee, Fabric, Design, Order_status, Payment, Delivery, Measurement) share one generic CRUD service/controller pair — new-record IDs are computed as `MAX(id) + 1` because the schema's primary keys are plain `INT`, not `IDENTITY`. Orders are hand-written because creating one touches `Orders` **and** `Order_item` inside a single SQL transaction, and deleting one has to clean up `Payment`/`Delivery`/`Order_item` first to respect the foreign keys.

## 5. Database setup

1. In SQL Server Management Studio (or `sqlcmd`), run `database/TailoringShopDB.sql`. It creates the `TailoringShopDB` database, all ten tables with their constraints, and the sample data exactly as supplied.
2. Note your server name/instance, and a login with access to that database.

## 6. Environment variables

Copy `.env.example` to `.env` and fill in your SQL Server details:

```
PORT=4000
NODE_ENV=development
CORS_ORIGIN=*

DB_SERVER=localhost
DB_PORT=1433
DB_NAME=TailoringShopDB
DB_USER=sa
DB_PASSWORD=your_password_here
DB_ENCRYPT=false
DB_TRUST_CERT=true
```

## 7. Installation

```bash
npm install
```

## 8. Running it

The Express server serves both the API and the static frontend, so one process is enough:

```bash
npm start        # production
npm run dev       # nodemon, auto-restart on change
```

Then open `http://localhost:4000`.

If you'd rather serve the frontend separately (e.g. VS Code Live Server) during development, just point `frontend/js/api.js`'s `BASE` constant at your API's origin (e.g. `http://localhost:4000/api`) and make sure `CORS_ORIGIN` in `.env` allows that origin.

## 9. API overview

All endpoints are namespaced under `/api` and return `{ success, data }` on success or `{ success: false, message }` on failure.

```
GET    /api/health

GET    /api/customers          POST   /api/customers
GET    /api/customers/:id      PUT    /api/customers/:id      DELETE /api/customers/:id

GET    /api/orders             POST   /api/orders            (body: { customer_id, status_id, order_date, items[] })
GET    /api/orders/:id         PATCH  /api/orders/:id/status  DELETE /api/orders/:id

GET    /api/employees | /api/fabrics | /api/designs | /api/payments | /api/deliveries | /api/measurements
       — same POST / :id GET / PUT / DELETE pattern as customers

GET    /api/order-statuses

GET    /api/dashboard/summary
GET    /api/search?q=...
```

Deleting a record that other rows still depend on returns a `409` with a clear message rather than a raw SQL error — the API never exposes internal database errors to the client.

## 10. Troubleshooting

| Symptom | Likely cause |
|---|---|
| `/api/health` returns `503` | SQL Server isn't reachable — check `DB_SERVER`, `DB_PORT`, credentials, and that SQL Server allows TCP/IP connections. |
| `Login failed for user` | Check `DB_USER` / `DB_PASSWORD`, and that SQL Server is set to Mixed Mode authentication if you're using a SQL login. |
| Deleting a customer/order fails with a 409 | Expected — related records (orders, measurements, payments…) still reference it. Remove those first, or add a cascading policy if that's the behavior you want. |
| Charts don't appear | Chart.js is loaded from a CDN — confirm you have internet access, or vendor the library locally. |

## 11. Screenshots

_Add screenshots of the Dashboard, Orders detail view, and Fabrics module here._
