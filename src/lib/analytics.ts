// ---------------------------------------------------------------------------
// Blinkit Analytics — Server-side query layer
// ---------------------------------------------------------------------------
// All dashboard metrics are computed here with parameterized SQL against
// PostgreSQL (joins, CTEs, window functions and aggregations). Filters for
// city / customer-segment / category power the dashboard slicers.
// ---------------------------------------------------------------------------
import { pool } from "@/db";

export type Filters = {
  city?: string;
  segment?: string;
  category?: string;
};

const MONTHS = [
  "", "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

function q<T = Record<string, string>>(text: string, params: unknown[] = []) {
  return pool.query(text, params).then((r) => r.rows as T[]);
}

// Build WHERE conditions for order-level queries (aliases: o = orders, c = customers)
function orderConds(filters: Filters, params: unknown[]) {
  const conds: string[] = [];
  if (filters.city) {
    params.push(filters.city);
    conds.push(`o.city = $${params.length}`);
  }
  if (filters.segment) {
    params.push(filters.segment);
    conds.push(`c.segment = $${params.length}`);
  }
  return conds;
}

function and(conds: string[]) {
  return conds.length ? "WHERE " + conds.join(" AND ") : "";
}

// ===========================================================================
// Filter option lists for slicers
// ===========================================================================
export async function getFilterOptions() {
  const [cities, segments, categories] = await Promise.all([
    q<{ city: string }>(`SELECT DISTINCT city FROM orders ORDER BY city`),
    q<{ segment: string }>(
      `SELECT DISTINCT segment FROM customers ORDER BY segment`,
    ),
    q<{ name: string }>(`SELECT name FROM categories ORDER BY name`),
  ]);
  return {
    cities: cities.map((r) => r.city),
    segments: segments.map((r) => r.segment),
    categories: categories.map((r) => r.name),
  };
}

// ===========================================================================
// 1. Executive Overview
// ===========================================================================
export async function getOverview(filters: Filters) {
  const p1: unknown[] = [];
  const conds1 = orderConds(filters, p1);
  const kpiSql = `
    WITH base AS (
      SELECT o.id, o.customer_id, o.status, o.order_total
      FROM orders o
      JOIN customers c ON c.id = o.customer_id
      ${and(conds1)}
    ),
    cust AS (
      SELECT customer_id, COUNT(*) AS cnt
      FROM base WHERE status = 'Delivered'
      GROUP BY customer_id
    )
    SELECT
      COALESCE(SUM(order_total) FILTER (WHERE status='Delivered'),0) AS revenue,
      COUNT(*) AS total_orders,
      COUNT(*) FILTER (WHERE status='Delivered') AS delivered,
      COUNT(*) FILTER (WHERE status='Cancelled') AS cancelled,
      COUNT(*) FILTER (WHERE status='Returned') AS returned,
      (SELECT COUNT(*) FROM cust) AS active_customers,
      (SELECT COUNT(*) FROM cust WHERE cnt > 1) AS repeat_customers
    FROM base;
  `;

  const p2: unknown[] = [];
  const dConds = orderConds(filters, p2);
  const delivSql = `
    SELECT
      ROUND(AVG(d.actual_minutes)::numeric,1) AS avg_delivery,
      ROUND(AVG(d.rating)::numeric,2) AS avg_rating,
      ROUND(100.0*AVG(CASE WHEN d.on_time THEN 1 ELSE 0 END),1) AS on_time_rate
    FROM deliveries d
    JOIN orders o ON o.id = d.order_id
    JOIN customers c ON c.id = o.customer_id
    ${and(dConds)};
  `;

  const p3: unknown[] = [];
  const mConds = orderConds(filters, p3);
  const trendSql = `
    SELECT EXTRACT(MONTH FROM o.order_date)::int AS m,
      COALESCE(SUM(o.order_total) FILTER (WHERE o.status='Delivered'),0) AS revenue,
      COUNT(*) AS orders
    FROM orders o
    JOIN customers c ON c.id = o.customer_id
    ${and(mConds)}
    GROUP BY m ORDER BY m;
  `;

  const p4: unknown[] = [];
  const deptConds = orderConds(filters, p4);
  const deptSql = `
    SELECT cat.department,
      COALESCE(SUM(oi.line_total),0) AS revenue
    FROM order_items oi
    JOIN orders o ON o.id = oi.order_id
    JOIN customers c ON c.id = o.customer_id
    JOIN products pr ON pr.id = oi.product_id
    JOIN categories cat ON cat.id = pr.category_id
    ${and([...deptConds, "o.status='Delivered'"])}
    GROUP BY cat.department ORDER BY revenue DESC;
  `;

  const p5: unknown[] = [];
  const cityConds = orderConds(filters, p5);
  const citySql = `
    SELECT o.city,
      COALESCE(SUM(o.order_total) FILTER (WHERE o.status='Delivered'),0) AS revenue,
      COUNT(*) AS orders
    FROM orders o
    JOIN customers c ON c.id = o.customer_id
    ${and(cityConds)}
    GROUP BY o.city ORDER BY revenue DESC;
  `;

  const [kpi, deliv, trend, dept, city] = await Promise.all([
    q(kpiSql, p1),
    q(delivSql, p2),
    q(trendSql, p3),
    q(deptSql, p4),
    q(citySql, p5),
  ]);

  const k = kpi[0] as Record<string, string>;
  const d = deliv[0] as Record<string, string>;
  const revenue = Number(k.revenue);
  const delivered = Number(k.delivered);
  const totalOrders = Number(k.total_orders);
  const activeCustomers = Number(k.active_customers);
  const repeatCustomers = Number(k.repeat_customers);

  return {
    kpis: {
      revenue,
      totalOrders,
      delivered,
      cancelled: Number(k.cancelled),
      returned: Number(k.returned),
      aov: delivered ? revenue / delivered : 0,
      activeCustomers,
      repeatRate: activeCustomers ? (repeatCustomers / activeCustomers) * 100 : 0,
      avgDelivery: Number(d.avg_delivery) || 0,
      avgRating: Number(d.avg_rating) || 0,
      onTimeRate: Number(d.on_time_rate) || 0,
      cancellationRate: totalOrders ? (Number(k.cancelled) / totalOrders) * 100 : 0,
    },
    trend: trend.map((r: Record<string, string>) => ({
      month: MONTHS[Number(r.m)],
      revenue: Number(r.revenue),
      orders: Number(r.orders),
    })),
    byDepartment: dept.map((r: Record<string, string>) => ({
      label: r.department,
      value: Number(r.revenue),
    })),
    byCity: city.map((r: Record<string, string>) => ({
      city: r.city,
      revenue: Number(r.revenue),
      orders: Number(r.orders),
    })),
  };
}

// ===========================================================================
// 2. Sales Analytics
// ===========================================================================
export async function getSales(filters: Filters) {
  const catFilter = (params: unknown[]) => {
    if (filters.category) {
      params.push(filters.category);
      return `cat.name = $${params.length}`;
    }
    return null;
  };

  // Top products by revenue with window rank
  const p1: unknown[] = [];
  const c1 = orderConds(filters, p1);
  const cf1 = catFilter(p1);
  if (cf1) c1.push(cf1);
  const topProductsSql = `
    WITH product_rev AS (
      SELECT pr.name, pr.brand, cat.name AS category,
        SUM(oi.line_total) AS revenue,
        SUM(oi.quantity) AS units
      FROM order_items oi
      JOIN orders o ON o.id = oi.order_id
      JOIN customers c ON c.id = o.customer_id
      JOIN products pr ON pr.id = oi.product_id
      JOIN categories cat ON cat.id = pr.category_id
      ${and([...c1, "o.status='Delivered'"])}
      GROUP BY pr.name, pr.brand, cat.name
    )
    SELECT *, RANK() OVER (ORDER BY revenue DESC) AS rnk,
      ROUND(100.0*revenue/SUM(revenue) OVER (),2) AS pct_of_total
    FROM product_rev ORDER BY revenue DESC LIMIT 12;
  `;

  // Revenue by category
  const p2: unknown[] = [];
  const c2 = orderConds(filters, p2);
  const cf2 = catFilter(p2);
  if (cf2) c2.push(cf2);
  const byCategorySql = `
    SELECT cat.name AS category,
      SUM(oi.line_total) AS revenue,
      SUM(oi.quantity) AS units,
      COUNT(DISTINCT o.id) AS orders
    FROM order_items oi
    JOIN orders o ON o.id = oi.order_id
    JOIN customers c ON c.id = o.customer_id
    JOIN products pr ON pr.id = oi.product_id
    JOIN categories cat ON cat.id = pr.category_id
    ${and([...c2, "o.status='Delivered'"])}
    GROUP BY cat.name ORDER BY revenue DESC;
  `;

  // Monthly revenue + running total (window)
  const p3: unknown[] = [];
  const c3 = orderConds(filters, p3);
  const cf3 = catFilter(p3);
  if (cf3) c3.push(cf3);
  const monthlySql = `
    WITH monthly AS (
      SELECT EXTRACT(MONTH FROM o.order_date)::int AS m,
        SUM(oi.line_total) AS revenue
      FROM order_items oi
      JOIN orders o ON o.id = oi.order_id
      JOIN customers c ON c.id = o.customer_id
      JOIN products pr ON pr.id = oi.product_id
      JOIN categories cat ON cat.id = pr.category_id
      ${and([...c3, "o.status='Delivered'"])}
      GROUP BY m
    )
    SELECT m, revenue,
      SUM(revenue) OVER (ORDER BY m) AS running_total
    FROM monthly ORDER BY m;
  `;

  // Payment method split
  const p4: unknown[] = [];
  const c4 = orderConds(filters, p4);
  const paymentSql = `
    SELECT o.payment_method,
      COUNT(*) AS orders,
      SUM(o.order_total) AS revenue
    FROM orders o
    JOIN customers c ON c.id = o.customer_id
    ${and([...c4, "o.status='Delivered'"])}
    GROUP BY o.payment_method ORDER BY revenue DESC;
  `;

  // Hourly order pattern
  const p5: unknown[] = [];
  const c5 = orderConds(filters, p5);
  const hourlySql = `
    SELECT EXTRACT(HOUR FROM o.order_date)::int AS hour, COUNT(*) AS orders
    FROM orders o
    JOIN customers c ON c.id = o.customer_id
    ${and(c5)}
    GROUP BY hour ORDER BY hour;
  `;

  const [top, byCat, monthly, payment, hourly] = await Promise.all([
    q(topProductsSql, p1),
    q(byCategorySql, p2),
    q(monthlySql, p3),
    q(paymentSql, p4),
    q(hourlySql, p5),
  ]);

  return {
    topProducts: top.map((r: Record<string, string>) => ({
      name: r.name,
      brand: r.brand,
      category: r.category,
      revenue: Number(r.revenue),
      units: Number(r.units),
      rank: Number(r.rnk),
      pctOfTotal: Number(r.pct_of_total),
    })),
    byCategory: byCat.map((r: Record<string, string>) => ({
      category: r.category,
      revenue: Number(r.revenue),
      units: Number(r.units),
      orders: Number(r.orders),
    })),
    monthly: monthly.map((r: Record<string, string>) => ({
      month: MONTHS[Number(r.m)],
      revenue: Number(r.revenue),
      runningTotal: Number(r.running_total),
    })),
    payments: payment.map((r: Record<string, string>) => ({
      method: r.payment_method,
      orders: Number(r.orders),
      revenue: Number(r.revenue),
    })),
    hourly: hourly.map((r: Record<string, string>) => ({
      hour: Number(r.hour),
      orders: Number(r.orders),
    })),
  };
}

// ===========================================================================
// 3. Customer Analytics
// ===========================================================================
export async function getCustomers(filters: Filters) {
  const p1: unknown[] = [];
  const c1 = orderConds(filters, p1);
  const segmentSql = `
    SELECT c.segment,
      COUNT(DISTINCT c.id) AS customers,
      COUNT(o.id) FILTER (WHERE o.status='Delivered') AS orders,
      COALESCE(SUM(o.order_total) FILTER (WHERE o.status='Delivered'),0) AS revenue
    FROM customers c
    LEFT JOIN orders o ON o.customer_id = c.id
    ${and(c1)}
    GROUP BY c.segment ORDER BY revenue DESC;
  `;

  // Top customers (window rank) with lifetime value
  const p2: unknown[] = [];
  const c2 = orderConds(filters, p2);
  const topCustSql = `
    WITH ltv AS (
      SELECT c.id, c.name, c.city, c.segment,
        COUNT(o.id) FILTER (WHERE o.status='Delivered') AS orders,
        COALESCE(SUM(o.order_total) FILTER (WHERE o.status='Delivered'),0) AS spend
      FROM customers c
      JOIN orders o ON o.customer_id = c.id
      ${and(c2)}
      GROUP BY c.id, c.name, c.city, c.segment
    )
    SELECT *, DENSE_RANK() OVER (ORDER BY spend DESC) AS rnk
    FROM ltv WHERE orders > 0 ORDER BY spend DESC LIMIT 12;
  `;

  // Order frequency distribution (cohort of repeat behavior)
  const p3: unknown[] = [];
  const c3 = orderConds(filters, p3);
  const freqSql = `
    WITH per_cust AS (
      SELECT c.id, COUNT(o.id) FILTER (WHERE o.status='Delivered') AS orders
      FROM customers c
      JOIN orders o ON o.customer_id = c.id
      ${and(c3)}
      GROUP BY c.id
    )
    SELECT
      CASE
        WHEN orders = 1 THEN '1 order'
        WHEN orders BETWEEN 2 AND 3 THEN '2-3 orders'
        WHEN orders BETWEEN 4 AND 6 THEN '4-6 orders'
        WHEN orders BETWEEN 7 AND 10 THEN '7-10 orders'
        ELSE '10+ orders'
      END AS bucket,
      COUNT(*) AS customers
    FROM per_cust WHERE orders > 0
    GROUP BY bucket;
  `;

  // Demographics: revenue by age group & gender
  const p4: unknown[] = [];
  const c4 = orderConds(filters, p4);
  const demoSql = `
    SELECT c.age_group,
      COUNT(DISTINCT c.id) AS customers,
      COALESCE(SUM(o.order_total) FILTER (WHERE o.status='Delivered'),0) AS revenue
    FROM customers c
    JOIN orders o ON o.customer_id = c.id
    ${and(c4)}
    GROUP BY c.age_group ORDER BY c.age_group;
  `;

  // New customers by month (acquisition)
  const acqSql = `
    SELECT EXTRACT(MONTH FROM join_date)::int AS m, COUNT(*) AS customers
    FROM customers
    ${filters.city ? "WHERE city = $1" : ""}
    GROUP BY m ORDER BY m;
  `;
  const acqParams = filters.city ? [filters.city] : [];

  const [seg, topC, freq, demo, acq] = await Promise.all([
    q(segmentSql, p1),
    q(topCustSql, p2),
    q(freqSql, p3),
    q(demoSql, p4),
    q(acqSql, acqParams),
  ]);

  const freqOrder = ["1 order", "2-3 orders", "4-6 orders", "7-10 orders", "10+ orders"];

  return {
    segments: seg.map((r: Record<string, string>) => ({
      segment: r.segment,
      customers: Number(r.customers),
      orders: Number(r.orders),
      revenue: Number(r.revenue),
    })),
    topCustomers: topC.map((r: Record<string, string>) => ({
      name: r.name,
      city: r.city,
      segment: r.segment,
      orders: Number(r.orders),
      spend: Number(r.spend),
      rank: Number(r.rnk),
    })),
    frequency: freqOrder
      .map((bucket) => {
        const found = freq.find((r: Record<string, string>) => r.bucket === bucket);
        return { bucket, customers: found ? Number(found.customers) : 0 };
      }),
    demographics: demo.map((r: Record<string, string>) => ({
      ageGroup: r.age_group,
      customers: Number(r.customers),
      revenue: Number(r.revenue),
    })),
    acquisition: acq.map((r: Record<string, string>) => ({
      month: MONTHS[Number(r.m)],
      customers: Number(r.customers),
    })),
  };
}

// ===========================================================================
// 4. Delivery Analytics
// ===========================================================================
export async function getDelivery(filters: Filters) {
  const p1: unknown[] = [];
  const c1 = orderConds(filters, p1);
  const kpiSql = `
    SELECT
      ROUND(AVG(d.actual_minutes)::numeric,1) AS avg_time,
      ROUND(AVG(d.promised_minutes)::numeric,1) AS avg_promised,
      ROUND(100.0*AVG(CASE WHEN d.on_time THEN 1 ELSE 0 END),1) AS on_time_rate,
      ROUND(AVG(d.distance_km)::numeric,2) AS avg_distance,
      ROUND(AVG(d.rating)::numeric,2) AS avg_rating,
      COUNT(*) AS deliveries
    FROM deliveries d
    JOIN orders o ON o.id = d.order_id
    JOIN customers c ON c.id = o.customer_id
    ${and(c1)};
  `;

  // Partner performance (window rank on avg time)
  const p2: unknown[] = [];
  const c2 = orderConds(filters, p2);
  const partnerSql = `
    WITH perf AS (
      SELECT d.partner_name,
        COUNT(*) AS deliveries,
        ROUND(AVG(d.actual_minutes)::numeric,1) AS avg_time,
        ROUND(100.0*AVG(CASE WHEN d.on_time THEN 1 ELSE 0 END),1) AS on_time_rate,
        ROUND(AVG(d.rating)::numeric,2) AS avg_rating
      FROM deliveries d
      JOIN orders o ON o.id = d.order_id
      JOIN customers c ON c.id = o.customer_id
      ${and(c2)}
      GROUP BY d.partner_name
    )
    SELECT *, RANK() OVER (ORDER BY on_time_rate DESC, avg_time ASC) AS rnk
    FROM perf ORDER BY on_time_rate DESC;
  `;

  // Delivery time distribution buckets
  const p3: unknown[] = [];
  const c3 = orderConds(filters, p3);
  const distSql = `
    SELECT
      CASE
        WHEN d.actual_minutes <= 10 THEN '≤10 min'
        WHEN d.actual_minutes <= 15 THEN '11-15 min'
        WHEN d.actual_minutes <= 20 THEN '16-20 min'
        WHEN d.actual_minutes <= 30 THEN '21-30 min'
        ELSE '30+ min'
      END AS bucket,
      COUNT(*) AS deliveries
    FROM deliveries d
    JOIN orders o ON o.id = d.order_id
    JOIN customers c ON c.id = o.customer_id
    ${and(c3)}
    GROUP BY bucket;
  `;

  // On-time by city
  const p4: unknown[] = [];
  const c4 = orderConds(filters, p4);
  const citySql = `
    SELECT o.city,
      ROUND(AVG(d.actual_minutes)::numeric,1) AS avg_time,
      ROUND(100.0*AVG(CASE WHEN d.on_time THEN 1 ELSE 0 END),1) AS on_time_rate
    FROM deliveries d
    JOIN orders o ON o.id = d.order_id
    JOIN customers c ON c.id = o.customer_id
    ${and(c4)}
    GROUP BY o.city ORDER BY on_time_rate DESC;
  `;

  const [kpi, partner, dist, city] = await Promise.all([
    q(kpiSql, p1),
    q(partnerSql, p2),
    q(distSql, p3),
    q(citySql, p4),
  ]);

  const k = kpi[0] as Record<string, string>;
  const distOrder = ["≤10 min", "11-15 min", "16-20 min", "21-30 min", "30+ min"];

  return {
    kpis: {
      avgTime: Number(k.avg_time) || 0,
      avgPromised: Number(k.avg_promised) || 0,
      onTimeRate: Number(k.on_time_rate) || 0,
      avgDistance: Number(k.avg_distance) || 0,
      avgRating: Number(k.avg_rating) || 0,
      deliveries: Number(k.deliveries) || 0,
    },
    partners: partner.map((r: Record<string, string>) => ({
      name: r.partner_name,
      deliveries: Number(r.deliveries),
      avgTime: Number(r.avg_time),
      onTimeRate: Number(r.on_time_rate),
      avgRating: Number(r.avg_rating),
      rank: Number(r.rnk),
    })),
    distribution: distOrder.map((bucket) => {
      const found = dist.find((r: Record<string, string>) => r.bucket === bucket);
      return { bucket, deliveries: found ? Number(found.deliveries) : 0 };
    }),
    byCity: city.map((r: Record<string, string>) => ({
      city: r.city,
      avgTime: Number(r.avg_time),
      onTimeRate: Number(r.on_time_rate),
    })),
  };
}

// ===========================================================================
// 5. Inventory Analytics
// ===========================================================================
export async function getInventory(filters: Filters) {
  const catCond = (params: unknown[]) => {
    if (filters.category) {
      params.push(filters.category);
      return `cat.name = $${params.length}`;
    }
    return null;
  };

  const p1: unknown[] = [];
  const cc1 = catCond(p1);
  const kpiSql = `
    SELECT
      SUM(i.stock_qty) AS total_stock,
      SUM(i.units_sold_30d) AS total_sold,
      ROUND(SUM(i.units_sold_30d)::numeric / NULLIF(SUM(i.avg_stock),0),2) AS turnover,
      COUNT(*) FILTER (WHERE i.stock_qty <= i.reorder_level) AS below_reorder,
      COUNT(*) FILTER (WHERE i.stock_qty = 0) AS out_of_stock,
      SUM(i.stock_qty * pr.cost) AS stock_value
    FROM inventory i
    JOIN products pr ON pr.id = i.product_id
    JOIN categories cat ON cat.id = pr.category_id
    ${cc1 ? "WHERE " + cc1 : ""};
  `;

  // Turnover by category
  const p2: unknown[] = [];
  const cc2 = catCond(p2);
  const turnoverSql = `
    SELECT cat.name AS category,
      SUM(i.units_sold_30d) AS units_sold,
      SUM(i.stock_qty) AS stock,
      ROUND(SUM(i.units_sold_30d)::numeric / NULLIF(SUM(i.avg_stock),0),2) AS turnover
    FROM inventory i
    JOIN products pr ON pr.id = i.product_id
    JOIN categories cat ON cat.id = pr.category_id
    ${cc2 ? "WHERE " + cc2 : ""}
    GROUP BY cat.name ORDER BY turnover DESC;
  `;

  // Low stock alerts (needs reorder) with window rank on urgency
  const p3: unknown[] = [];
  const cc3 = catCond(p3);
  const lowStockSql = `
    WITH low AS (
      SELECT pr.name, pr.brand, cat.name AS category, i.warehouse,
        i.stock_qty, i.reorder_level, i.units_sold_30d,
        (i.reorder_level - i.stock_qty) AS gap
      FROM inventory i
      JOIN products pr ON pr.id = i.product_id
      JOIN categories cat ON cat.id = pr.category_id
      ${cc3 ? "WHERE " + cc3 + " AND" : "WHERE"} i.stock_qty <= i.reorder_level
    )
    SELECT *, RANK() OVER (ORDER BY gap DESC) AS urgency
    FROM low ORDER BY gap DESC LIMIT 12;
  `;

  // Fast movers
  const p4: unknown[] = [];
  const cc4 = catCond(p4);
  const fastSql = `
    SELECT pr.name, cat.name AS category, i.units_sold_30d, i.stock_qty
    FROM inventory i
    JOIN products pr ON pr.id = i.product_id
    JOIN categories cat ON cat.id = pr.category_id
    ${cc4 ? "WHERE " + cc4 : ""}
    ORDER BY i.units_sold_30d DESC LIMIT 10;
  `;

  // Stock value by warehouse
  const p5: unknown[] = [];
  const cc5 = catCond(p5);
  const warehouseSql = `
    SELECT i.warehouse,
      SUM(i.stock_qty) AS stock,
      ROUND(SUM(i.stock_qty * pr.cost)::numeric,0) AS value
    FROM inventory i
    JOIN products pr ON pr.id = i.product_id
    JOIN categories cat ON cat.id = pr.category_id
    ${cc5 ? "WHERE " + cc5 : ""}
    GROUP BY i.warehouse ORDER BY value DESC;
  `;

  const [kpi, turnover, low, fast, warehouse] = await Promise.all([
    q(kpiSql, p1),
    q(turnoverSql, p2),
    q(lowStockSql, p3),
    q(fastSql, p4),
    q(warehouseSql, p5),
  ]);

  const k = kpi[0] as Record<string, string>;

  return {
    kpis: {
      totalStock: Number(k.total_stock) || 0,
      totalSold: Number(k.total_sold) || 0,
      turnover: Number(k.turnover) || 0,
      belowReorder: Number(k.below_reorder) || 0,
      outOfStock: Number(k.out_of_stock) || 0,
      stockValue: Number(k.stock_value) || 0,
    },
    turnoverByCategory: turnover.map((r: Record<string, string>) => ({
      category: r.category,
      unitsSold: Number(r.units_sold),
      stock: Number(r.stock),
      turnover: Number(r.turnover),
    })),
    lowStock: low.map((r: Record<string, string>) => ({
      name: r.name,
      brand: r.brand,
      category: r.category,
      warehouse: r.warehouse,
      stock: Number(r.stock_qty),
      reorderLevel: Number(r.reorder_level),
      gap: Number(r.gap),
      urgency: Number(r.urgency),
    })),
    fastMovers: fast.map((r: Record<string, string>) => ({
      name: r.name,
      category: r.category,
      unitsSold: Number(r.units_sold_30d),
      stock: Number(r.stock_qty),
    })),
    warehouses: warehouse.map((r: Record<string, string>) => ({
      warehouse: r.warehouse,
      stock: Number(r.stock),
      value: Number(r.value),
    })),
  };
}
