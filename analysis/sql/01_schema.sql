-- ============================================================================
-- Blinkit Business Analytics — PostgreSQL Schema (DDL)
-- ============================================================================
-- Star-style model: dimension tables (categories, products, customers) and
-- fact tables (orders, order_items, deliveries, inventory).
-- ============================================================================

DROP TABLE IF EXISTS order_items, deliveries, inventory, orders,
                     products, customers, categories CASCADE;

-- ---------------------------------------------------------------------------
-- Dimensions
-- ---------------------------------------------------------------------------
CREATE TABLE categories (
    id          SERIAL PRIMARY KEY,
    name        TEXT NOT NULL,
    department  TEXT NOT NULL
);

CREATE TABLE products (
    id          SERIAL PRIMARY KEY,
    name        TEXT NOT NULL,
    brand       TEXT NOT NULL,
    category_id INTEGER NOT NULL REFERENCES categories(id),
    price       NUMERIC(10,2) NOT NULL,
    cost        NUMERIC(10,2) NOT NULL,
    unit        TEXT NOT NULL
);
CREATE INDEX products_category_idx ON products(category_id);

CREATE TABLE customers (
    id          SERIAL PRIMARY KEY,
    name        TEXT NOT NULL,
    city        TEXT NOT NULL,
    area        TEXT NOT NULL,
    segment     TEXT NOT NULL,          -- Premium / Regular / New / At-Risk
    gender      TEXT NOT NULL,
    age_group   TEXT NOT NULL,
    join_date   DATE NOT NULL
);
CREATE INDEX customers_city_idx ON customers(city);

-- ---------------------------------------------------------------------------
-- Facts
-- ---------------------------------------------------------------------------
CREATE TABLE orders (
    id             SERIAL PRIMARY KEY,
    customer_id    INTEGER NOT NULL REFERENCES customers(id),
    order_date     TIMESTAMP NOT NULL,
    status         TEXT NOT NULL,       -- Delivered / Cancelled / Returned
    payment_method TEXT NOT NULL,
    city           TEXT NOT NULL,
    order_total    NUMERIC(10,2) NOT NULL
);
CREATE INDEX orders_customer_idx ON orders(customer_id);
CREATE INDEX orders_date_idx     ON orders(order_date);
CREATE INDEX orders_status_idx   ON orders(status);

CREATE TABLE order_items (
    id         SERIAL PRIMARY KEY,
    order_id   INTEGER NOT NULL REFERENCES orders(id),
    product_id INTEGER NOT NULL REFERENCES products(id),
    quantity   INTEGER NOT NULL,
    unit_price NUMERIC(10,2) NOT NULL,
    line_total NUMERIC(10,2) NOT NULL
);
CREATE INDEX order_items_order_idx   ON order_items(order_id);
CREATE INDEX order_items_product_idx ON order_items(product_id);

CREATE TABLE deliveries (
    id               SERIAL PRIMARY KEY,
    order_id         INTEGER NOT NULL REFERENCES orders(id),
    partner_name     TEXT NOT NULL,
    promised_minutes INTEGER NOT NULL,
    actual_minutes   INTEGER NOT NULL,
    distance_km      NUMERIC(6,2) NOT NULL,
    on_time          BOOLEAN NOT NULL,
    rating           NUMERIC(2,1)         -- NULL when customer did not rate
);
CREATE INDEX deliveries_order_idx ON deliveries(order_id);

CREATE TABLE inventory (
    id             SERIAL PRIMARY KEY,
    product_id     INTEGER NOT NULL REFERENCES products(id),
    warehouse      TEXT NOT NULL,
    stock_qty      INTEGER NOT NULL,
    reorder_level  INTEGER NOT NULL,
    units_sold_30d INTEGER NOT NULL,
    avg_stock      INTEGER NOT NULL,
    last_restock   DATE NOT NULL
);
CREATE INDEX inventory_product_idx ON inventory(product_id);
