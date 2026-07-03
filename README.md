<<<<<<< HEAD
# 🛒 Blinkit Business Analytics — End-to-End Data Analytics Project

A complete, portfolio-grade **Business Intelligence** project for a quick-commerce
grocery business (Blinkit-style). It covers the full analytics lifecycle:
**data cleaning (Python) → SQL modelling & advanced querying → EDA →
an interactive 6-page BI dashboard** — delivered both as a **Power BI spec** and a
**live, fully interactive web dashboard** (Next.js + PostgreSQL).

> **Live dashboard:** run the app (see below) and open `/`. Six pages, KPI cards,
> slicers, drill tables, tooltips and responsive navigation — all powered by
> advanced SQL over a realistic seeded dataset (700 customers, 5,200 orders,
> 17K+ line items, 4.7K deliveries).

---

## 📊 KPIs Tracked

| KPI | Definition |
|-----|------------|
| **Revenue** | Sum of delivered order value |
| **Orders** | Count of all orders |
| **Average Order Value (AOV)** | Revenue ÷ delivered orders |
| **Repeat Customer Rate** | % of active customers with 2+ orders |
| **Delivery Time** | Average actual delivery minutes |
| **On-Time Rate** | % of deliveries within promised window |
| **Cancellation Rate** | Cancelled ÷ total orders |
| **Inventory Turnover** | Units sold (30d) ÷ average stock |
| **Customer Satisfaction (CSAT)** | Average 1–5 delivery rating |

---

## 🗂️ Repository Structure

```
.
├── README.md                         # ← you are here
├── analysis/
│   ├── python/
│   │   ├── data_cleaning.py          # Pandas cleaning pipeline (nulls, dupes, types, outliers)
│   │   └── requirements.txt
│   ├── notebooks/
│   │   └── eda.ipynb                 # Exploratory Data Analysis + visualisations
│   ├── sql/
│   │   ├── 01_schema.sql             # DDL: star schema
│   │   └── 02_analytics_queries.sql  # Joins, CTEs, window functions, aggregations
│   └── powerbi/
│       ├── DASHBOARD_SPEC.md         # 6-page report spec, DAX measures, interactivity
│       └── blinkit_theme.json        # Power BI theme
├── scripts/
│   └── seed.mjs                      # Deterministic dataset generator
└── src/                              # Live Next.js + Drizzle + PostgreSQL web dashboard
    ├── app/                          # App Router pages + API routes
    ├── components/                   # Charts, KPI cards, 6 dashboard pages
    ├── db/                           # Drizzle schema + client
    └── lib/                          # SQL analytics layer, insights, formatters
```

---

## 🧱 Data Model (Star Schema)

**Dimensions:** `categories`, `products`, `customers`
**Facts:** `orders`, `order_items`, `deliveries`, `inventory`

See [`analysis/sql/01_schema.sql`](analysis/sql/01_schema.sql) and
[`analysis/powerbi/DASHBOARD_SPEC.md`](analysis/powerbi/DASHBOARD_SPEC.md).

---

## 🐍 Data Cleaning (Python / Pandas)

[`analysis/python/data_cleaning.py`](analysis/python/data_cleaning.py) implements a
modular, logged pipeline that handles:

- **Missing values** — mode/label imputation; legitimate nulls (unrated deliveries) preserved.
- **Duplicates** — dropped per table with row-count logging.
- **Incorrect types** — dates parsed, numerics coerced, categoricals standardised (`str.title`).
- **Outliers** — IQR winsorisation (1.5× rule) on `order_total`, `actual_minutes`, `distance_km`.
- **Derived flags** — `on_time`, `needs_reorder`, `turnover_ratio`.

```bash
cd analysis/python
pip install -r requirements.txt
python data_cleaning.py --input ./raw --output ./clean
```

---

## 🧮 SQL Analytics

[`analysis/sql/02_analytics_queries.sql`](analysis/sql/02_analytics_queries.sql)
demonstrates production SQL patterns:

- **JOINs** across all seven tables.
- **CTEs** for readable multi-step logic.
- **Window functions** — `RANK`, `DENSE_RANK`, `NTILE`, `SUM/LAG OVER (...)` for
  running totals, MoM growth, revenue share and RFM-style quartiles.
- **Aggregations** with `FILTER (WHERE ...)` for status-scoped metrics.

The same queries are implemented parameterised in
[`src/lib/analytics.ts`](src/lib/analytics.ts) to power the live dashboard's slicers.

---

## 📈 The 6-Page Dashboard

1. **Executive Overview** — headline KPIs, revenue trend, department mix, city league table.
2. **Sales Analytics** — running-total revenue, category & payment mix, hourly pattern, top-12 products (ranked).
3. **Customer Analytics** — segment value, order-frequency cohorts, acquisition, demographics, LTV leaderboard.
4. **Delivery Analytics** — time distribution, on-time by city, partner scorecard (ranked, coaching flags).
5. **Inventory Analytics** — turnover by category, warehouse value, fast movers, reorder alerts (urgency ranked).
6. **Business Insights** — 25 insights (filterable by theme + impact) and 15 recommendations (effort-tagged).

**Interactivity:** City / Segment / Category slicers, reset, hover tooltips, ranked
drill tables, responsive sidebar navigation, tabbed insight/recommendation views.

---

## 💡 25 Business Insights (summary)

Sales: festive-quarter surge · fresh categories lead · 6–9 PM peak · Pareto SKUs · UPI dominance.
Customer: strong repeat rate · Premium over-indexes on spend · At-Risk leakage · 26–35 core · flat acquisition.
Delivery: sub-15-min majority · ~20% late · partner variance · distance drives delay · on-time ↔ rating.
Inventory: reorder alerts · uneven turnover · working capital in slow stock · warehouse imbalance · thin fast-mover cover.
Operations/Geo/Finance: ~8% cancellations · returns ↔ low ratings · metro concentration · city SLA gaps · AOV headroom.

*(Full text on the Business Insights page and in [`src/lib/insights.ts`](src/lib/insights.ts).)*

## ✅ 15 Actionable Recommendations (summary)

Festive readiness · basket bundles · At-Risk win-back · tiered loyalty · cancellation root-cause ·
route optimisation · partner coaching · auto-reorder · right-size slow stock · warehouse rebalancing ·
26–35 targeting · evening-peak promos · nudge off COD · packaging fixes · dark-store expansion.

---

## 🚀 Run the Live Dashboard

Prerequisites: Node 18+, PostgreSQL.

```bash
# 1. Install dependencies
npm install

# 2. Configure DB (defaults to local postgres)
echo 'DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/app_db' > .env

# 3. Create tables
npx drizzle-kit push --config drizzle.config.json

# 4. Seed the realistic dataset
node scripts/seed.mjs

# 5. Start
npm run build && npm run start   # or: npm run dev
```

Open <http://localhost:3000>. Health check at `/api/health`.

---

## 🛠️ Tech Stack

**Analytics:** Python (Pandas, NumPy, Seaborn/Matplotlib), Jupyter, SQL (PostgreSQL), Power BI.
**Live app:** Next.js (App Router) · TypeScript · Drizzle ORM · PostgreSQL · Tailwind CSS · custom SVG/CSS charts.

---

## 📄 License

MIT — free to use for learning and portfolio purposes.
=======
# Blinkit-business-analytics-project
A feature-rich desktop application built with clean architecture, intuitive UI, and efficient functionality. Designed to provide a seamless user experience while showcasing software development best practices
>>>>>>> 74c39c6fcf4d585cbbdc896a19c31e653a140bf2
