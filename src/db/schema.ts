// ---------------------------------------------------------------------------
// Blinkit Business Analytics — Database Schema (Drizzle ORM / PostgreSQL)
// ---------------------------------------------------------------------------
// A normalized star-ish schema modelling a quick-commerce grocery business.
// Dimensions: categories, products, customers
// Facts:      orders, order_items, deliveries, inventory
// ---------------------------------------------------------------------------
import {
  pgTable,
  serial,
  integer,
  text,
  numeric,
  timestamp,
  boolean,
  date,
  index,
} from "drizzle-orm/pg-core";

// -- Dimension: Product categories -----------------------------------------
export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  department: text("department").notNull(),
});

// -- Dimension: Products ----------------------------------------------------
export const products = pgTable(
  "products",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    brand: text("brand").notNull(),
    categoryId: integer("category_id")
      .notNull()
      .references(() => categories.id),
    price: numeric("price", { precision: 10, scale: 2 }).notNull(),
    cost: numeric("cost", { precision: 10, scale: 2 }).notNull(),
    unit: text("unit").notNull(),
  },
  (t) => [index("products_category_idx").on(t.categoryId)],
);

// -- Dimension: Customers ---------------------------------------------------
export const customers = pgTable(
  "customers",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    city: text("city").notNull(),
    area: text("area").notNull(),
    segment: text("segment").notNull(), // Premium / Regular / New / At-Risk
    gender: text("gender").notNull(),
    ageGroup: text("age_group").notNull(),
    joinDate: date("join_date").notNull(),
  },
  (t) => [index("customers_city_idx").on(t.city)],
);

// -- Fact: Orders -----------------------------------------------------------
export const orders = pgTable(
  "orders",
  {
    id: serial("id").primaryKey(),
    customerId: integer("customer_id")
      .notNull()
      .references(() => customers.id),
    orderDate: timestamp("order_date", { withTimezone: false }).notNull(),
    status: text("status").notNull(), // Delivered / Cancelled / Returned
    paymentMethod: text("payment_method").notNull(),
    city: text("city").notNull(),
    orderTotal: numeric("order_total", { precision: 10, scale: 2 }).notNull(),
  },
  (t) => [
    index("orders_customer_idx").on(t.customerId),
    index("orders_date_idx").on(t.orderDate),
    index("orders_status_idx").on(t.status),
  ],
);

// -- Fact: Order line items -------------------------------------------------
export const orderItems = pgTable(
  "order_items",
  {
    id: serial("id").primaryKey(),
    orderId: integer("order_id")
      .notNull()
      .references(() => orders.id),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id),
    quantity: integer("quantity").notNull(),
    unitPrice: numeric("unit_price", { precision: 10, scale: 2 }).notNull(),
    lineTotal: numeric("line_total", { precision: 10, scale: 2 }).notNull(),
  },
  (t) => [
    index("order_items_order_idx").on(t.orderId),
    index("order_items_product_idx").on(t.productId),
  ],
);

// -- Fact: Deliveries -------------------------------------------------------
export const deliveries = pgTable(
  "deliveries",
  {
    id: serial("id").primaryKey(),
    orderId: integer("order_id")
      .notNull()
      .references(() => orders.id),
    partnerName: text("partner_name").notNull(),
    promisedMinutes: integer("promised_minutes").notNull(),
    actualMinutes: integer("actual_minutes").notNull(),
    distanceKm: numeric("distance_km", { precision: 6, scale: 2 }).notNull(),
    onTime: boolean("on_time").notNull(),
    rating: numeric("rating", { precision: 2, scale: 1 }), // 1.0 - 5.0, null if no rating
  },
  (t) => [index("deliveries_order_idx").on(t.orderId)],
);

// -- Fact: Inventory snapshot ----------------------------------------------
export const inventory = pgTable(
  "inventory",
  {
    id: serial("id").primaryKey(),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id),
    warehouse: text("warehouse").notNull(),
    stockQty: integer("stock_qty").notNull(),
    reorderLevel: integer("reorder_level").notNull(),
    unitsSold30d: integer("units_sold_30d").notNull(),
    avgStock: integer("avg_stock").notNull(),
    lastRestock: date("last_restock").notNull(),
  },
  (t) => [index("inventory_product_idx").on(t.productId)],
);
