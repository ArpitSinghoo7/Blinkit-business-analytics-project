# Power BI Dashboard Specification — Blinkit Business Analytics

This document specifies the interactive Power BI report. The same data model
and visual logic are implemented in the accompanying live web dashboard
(`/` in the Next.js app) so reviewers can explore it without Power BI Desktop.

## Data Model (Star Schema)

```
                +-------------+
                | categories  |
                +------+------+
                       |
+-----------+   +------v------+   +-----------+
| customers |   |  products   |   | inventory |
+-----+-----+   +------+------+   +-----+-----+
      |                |                |
   +--v----------------v----------------v--+
   |               order_items             |
   +------------------+--------------------+
                      |
                +-----v-----+     +------------+
                |  orders   +-----+ deliveries |
                +-----------+     +------------+
```

Relationships (1 → *): categories→products, products→order_items,
products→inventory, customers→orders, orders→order_items, orders→deliveries.

## Core DAX Measures

```DAX
Total Revenue      = CALCULATE(SUM(orders[order_total]), orders[status] = "Delivered")
Total Orders       = COUNTROWS(orders)
Avg Order Value    = DIVIDE([Total Revenue], CALCULATE(COUNTROWS(orders), orders[status]="Delivered"))
Repeat Cust Rate   = DIVIDE(
                        CALCULATE(DISTINCTCOUNT(orders[customer_id]),
                                  FILTER(VALUES(orders[customer_id]), [Total Orders] > 1)),
                        DISTINCTCOUNT(orders[customer_id]))
Avg Delivery Time  = AVERAGE(deliveries[actual_minutes])
On-Time Rate       = DIVIDE(CALCULATE(COUNTROWS(deliveries), deliveries[on_time]=TRUE), COUNTROWS(deliveries))
Cancellation Rate  = DIVIDE(CALCULATE(COUNTROWS(orders), orders[status]="Cancelled"), [Total Orders])
Inventory Turnover = DIVIDE(SUM(inventory[units_sold_30d]), SUM(inventory[avg_stock]))
Cust Satisfaction  = AVERAGE(deliveries[rating])
```

## Report Pages

| # | Page | Key visuals | KPIs |
|---|------|-------------|------|
| 1 | **Executive Overview** | Revenue trend line, department donut, top-cities bar, KPI cards | Revenue, Orders, AOV, Repeat Rate, Delivery Time, Cancellation, CSAT, On-time |
| 2 | **Sales Analytics** | Running-total line, payment donut, category bars, hourly histogram, top-products table | Revenue, Units, Top Category, Peak Hour |
| 3 | **Customer Analytics** | Segment donut, frequency histogram, acquisition line, demographics bars, LTV table | Customers, Repeat Customers, Revenue, Top Spender |
| 4 | **Delivery Analytics** | Time-bucket histogram, on-time-by-city bars, partner scorecard | Avg Time, On-Time %, Distance, Rating |
| 5 | **Inventory Analytics** | Turnover bars, warehouse donut, fast movers, reorder table | Turnover, Stock, Stock Value, Reorder Alerts |
| 6 | **Business Insights** | Insight cards (25), recommendation cards (15), impact/effort tags | Insights, High-impact, Recommendations, Quick Wins |

## Interactivity

- **Slicers:** City, Customer Segment, Category (sync where relevant), Date range.
- **Drill-through:** Right-click a city/product → detail page filtered to that entity.
- **Bookmarks:** "Executive view", "Ops view", "Reset filters" navigation states.
- **Tooltips:** Custom report-page tooltips showing revenue + orders + rating on hover.
- **Buttons:** Left-nav button strip for responsive page navigation.
- **Conditional formatting:** Partner status (Excellent/Good/Needs Coaching), reorder alerts.

## Theme

- Primary: Blinkit Green `#0C831F`, Accent Yellow `#F8CB46`.
- Neutral slate backgrounds, card-based layout, rounded corners.

## Assets

- `blinkit_theme.json` — Power BI theme file (colors + fonts).
- Export the `.pbix` here once built in Power BI Desktop.
