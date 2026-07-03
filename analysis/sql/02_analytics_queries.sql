-- ============================================================================
-- Blinkit Business Analytics — Advanced SQL Query Library
-- ----------------------------------------------------------------------------
-- Demonstrates JOINs, CTEs, window functions, aggregations and filtering.
-- These queries back the six-page BI dashboard.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Executive KPI snapshot (aggregations + FILTER)
-- ---------------------------------------------------------------------------
WITH base AS (
    SELECT o.id, o.customer_id, o.status, o.order_total
    FROM orders o
),
cust AS (
    SELECT customer_id, COUNT(*) AS cnt
    FROM base WHERE status = 'Delivered'
    GROUP BY customer_id
)
SELECT
    SUM(order_total) FILTER (WHERE status = 'Delivered')            AS revenue,
    COUNT(*)                                                         AS total_orders,
    COUNT(*) FILTER (WHERE status = 'Cancelled')                    AS cancelled,
    ROUND(SUM(order_total) FILTER (WHERE status='Delivered')
          / COUNT(*) FILTER (WHERE status='Delivered'), 2)          AS avg_order_value,
    ROUND(100.0 * (SELECT COUNT(*) FROM cust WHERE cnt > 1)
                / (SELECT COUNT(*) FROM cust), 2)                    AS repeat_rate_pct
FROM base;

-- ---------------------------------------------------------------------------
-- 2. Monthly revenue with running total (window function)
-- ---------------------------------------------------------------------------
WITH monthly AS (
    SELECT date_trunc('month', order_date) AS month,
           SUM(order_total) AS revenue
    FROM orders
    WHERE status = 'Delivered'
    GROUP BY 1
)
SELECT month,
       revenue,
       SUM(revenue) OVER (ORDER BY month)                 AS running_total,
       ROUND(100.0 * (revenue - LAG(revenue) OVER (ORDER BY month))
             / NULLIF(LAG(revenue) OVER (ORDER BY month), 0), 1) AS mom_growth_pct
FROM monthly
ORDER BY month;

-- ---------------------------------------------------------------------------
-- 3. Top products by revenue with rank & share (RANK + window SUM)
-- ---------------------------------------------------------------------------
WITH product_rev AS (
    SELECT p.name, c.name AS category,
           SUM(oi.line_total) AS revenue,
           SUM(oi.quantity)   AS units
    FROM order_items oi
    JOIN orders   o ON o.id = oi.order_id AND o.status = 'Delivered'
    JOIN products p ON p.id = oi.product_id
    JOIN categories c ON c.id = p.category_id
    GROUP BY p.name, c.name
)
SELECT name, category, revenue, units,
       RANK() OVER (ORDER BY revenue DESC)                        AS revenue_rank,
       ROUND(100.0 * revenue / SUM(revenue) OVER (), 2)           AS pct_of_total
FROM product_rev
ORDER BY revenue DESC
LIMIT 10;

-- ---------------------------------------------------------------------------
-- 4. Customer lifetime value & RFM-style ranking (DENSE_RANK)
-- ---------------------------------------------------------------------------
WITH ltv AS (
    SELECT c.id, c.name, c.segment,
           COUNT(o.id) FILTER (WHERE o.status='Delivered')        AS orders,
           SUM(o.order_total) FILTER (WHERE o.status='Delivered') AS spend,
           MAX(o.order_date)                                      AS last_order
    FROM customers c
    JOIN orders o ON o.customer_id = c.id
    GROUP BY c.id, c.name, c.segment
)
SELECT *,
       DENSE_RANK() OVER (ORDER BY spend DESC)                    AS value_rank,
       NTILE(4) OVER (ORDER BY spend DESC)                        AS value_quartile
FROM ltv
WHERE orders > 0
ORDER BY spend DESC
LIMIT 20;

-- ---------------------------------------------------------------------------
-- 5. Delivery partner performance (aggregation + RANK)
-- ---------------------------------------------------------------------------
SELECT d.partner_name,
       COUNT(*)                                                   AS deliveries,
       ROUND(AVG(d.actual_minutes), 1)                           AS avg_minutes,
       ROUND(100.0 * AVG((d.on_time)::int), 1)                   AS on_time_pct,
       ROUND(AVG(d.rating), 2)                                    AS avg_rating,
       RANK() OVER (ORDER BY AVG((d.on_time)::int) DESC)         AS sla_rank
FROM deliveries d
GROUP BY d.partner_name
ORDER BY on_time_pct DESC;

-- ---------------------------------------------------------------------------
-- 6. Inventory turnover & reorder alerts by category
-- ---------------------------------------------------------------------------
SELECT c.name AS category,
       SUM(i.units_sold_30d)                                      AS units_sold,
       SUM(i.stock_qty)                                           AS on_hand,
       ROUND(SUM(i.units_sold_30d)::numeric
             / NULLIF(SUM(i.avg_stock), 0), 2)                    AS turnover_ratio,
       COUNT(*) FILTER (WHERE i.stock_qty <= i.reorder_level)     AS reorder_alerts
FROM inventory i
JOIN products p   ON p.id = i.product_id
JOIN categories c ON c.id = p.category_id
GROUP BY c.name
ORDER BY turnover_ratio DESC;

-- ---------------------------------------------------------------------------
-- 7. Cohort: order-frequency distribution (CTE + CASE bucketing)
-- ---------------------------------------------------------------------------
WITH per_cust AS (
    SELECT customer_id, COUNT(*) AS orders
    FROM orders WHERE status = 'Delivered'
    GROUP BY customer_id
)
SELECT CASE
         WHEN orders = 1              THEN '1 order'
         WHEN orders BETWEEN 2 AND 3  THEN '2-3 orders'
         WHEN orders BETWEEN 4 AND 6  THEN '4-6 orders'
         WHEN orders BETWEEN 7 AND 10 THEN '7-10 orders'
         ELSE '10+ orders'
       END AS bucket,
       COUNT(*) AS customers
FROM per_cust
GROUP BY 1
ORDER BY MIN(orders);

-- ---------------------------------------------------------------------------
-- 8. City scorecard (multi-metric aggregation)
-- ---------------------------------------------------------------------------
SELECT o.city,
       COUNT(*)                                                   AS orders,
       SUM(o.order_total) FILTER (WHERE o.status='Delivered')     AS revenue,
       ROUND(AVG(dl.actual_minutes), 1)                          AS avg_delivery_min,
       ROUND(100.0 * AVG((dl.on_time)::int), 1)                  AS on_time_pct
FROM orders o
LEFT JOIN deliveries dl ON dl.order_id = o.id
GROUP BY o.city
ORDER BY revenue DESC;
