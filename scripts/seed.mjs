/**
 * Blinkit Business Analytics — Database Seeder
 * ------------------------------------------------------------------
 * Generates a realistic, deterministic quick-commerce retail dataset:
 *   ~10 categories, ~60 products, ~700 customers, ~5000 orders,
 *   line items, deliveries and inventory snapshots.
 *
 * Deterministic (seeded PRNG) so the dashboard numbers are reproducible.
 * Run with:  node scripts/seed.mjs
 * ------------------------------------------------------------------
 */
import "dotenv/config";
import pg from "pg";

const { Pool } = pg;
const pool = new Pool({
  connectionString:
    process.env.DATABASE_URL ||
    "postgresql://postgres:postgres@127.0.0.1:5432/app_db",
});

// -- Seeded pseudo-random number generator (mulberry32) --------------------
let _seed = 20240117;
function rng() {
  _seed |= 0;
  _seed = (_seed + 0x6d2b79f5) | 0;
  let t = Math.imul(_seed ^ (_seed >>> 15), 1 | _seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const randInt = (min, max) => Math.floor(rng() * (max - min + 1)) + min;
const pick = (arr) => arr[Math.floor(rng() * arr.length)];
const round2 = (n) => Math.round(n * 100) / 100;
function weighted(pairs) {
  const total = pairs.reduce((s, p) => s + p[1], 0);
  let r = rng() * total;
  for (const [v, w] of pairs) {
    if (r < w) return v;
    r -= w;
  }
  return pairs[pairs.length - 1][0];
}

// -- Reference data --------------------------------------------------------
const CATEGORIES = [
  { name: "Fruits & Vegetables", department: "Fresh" },
  { name: "Dairy & Breakfast", department: "Fresh" },
  { name: "Snacks & Munchies", department: "Packaged" },
  { name: "Cold Drinks & Juices", department: "Packaged" },
  { name: "Instant & Frozen Food", department: "Packaged" },
  { name: "Bakery & Biscuits", department: "Packaged" },
  { name: "Personal Care", department: "Non-Food" },
  { name: "Household Care", department: "Non-Food" },
  { name: "Baby Care", department: "Non-Food" },
  { name: "Pet Care", department: "Non-Food" },
];

const PRODUCTS_BY_CAT = {
  "Fruits & Vegetables": [
    ["Banana Robusta", "Fresho", 45, "1 kg"],
    ["Tomato Local", "Fresho", 30, "1 kg"],
    ["Onion", "Fresho", 40, "1 kg"],
    ["Apple Shimla", "Fresho", 160, "1 kg"],
    ["Baby Spinach", "Fresho", 35, "250 g"],
    ["Green Capsicum", "Fresho", 55, "500 g"],
  ],
  "Dairy & Breakfast": [
    ["Toned Milk", "Amul", 54, "1 L"],
    ["Farm Eggs", "Eggoz", 84, "6 pcs"],
    ["Butter", "Amul", 56, "100 g"],
    ["Cheese Slices", "Britannia", 145, "200 g"],
    ["Greek Yogurt", "Epigamia", 65, "90 g"],
    ["Paneer", "Amul", 95, "200 g"],
  ],
  "Snacks & Munchies": [
    ["Classic Salted Chips", "Lays", 20, "52 g"],
    ["Aloo Bhujia", "Haldiram", 55, "200 g"],
    ["Peanut Butter", "Pintola", 320, "1 kg"],
    ["Roasted Almonds", "Happilo", 399, "200 g"],
    ["Popcorn", "Act II", 40, "70 g"],
    ["Nachos", "Doritos", 99, "150 g"],
  ],
  "Cold Drinks & Juices": [
    ["Cola Can", "Coca-Cola", 40, "300 ml"],
    ["Orange Juice", "Tropicana", 110, "1 L"],
    ["Sparkling Water", "Bisleri", 35, "750 ml"],
    ["Energy Drink", "Red Bull", 125, "250 ml"],
    ["Green Tea", "Lipton", 250, "25 bags"],
    ["Coconut Water", "Raw Pressery", 70, "200 ml"],
  ],
  "Instant & Frozen Food": [
    ["Instant Noodles", "Maggi", 14, "70 g"],
    ["Frozen Peas", "Safal", 75, "500 g"],
    ["Ready Poha", "MTR", 45, "80 g"],
    ["Frozen Fries", "McCain", 99, "420 g"],
    ["Cup Soup", "Knorr", 55, "45 g"],
    ["Frozen Paratha", "ID", 120, "5 pcs"],
  ],
  "Bakery & Biscuits": [
    ["Brown Bread", "Britannia", 45, "400 g"],
    ["Choco Cookies", "Sunfeast", 30, "120 g"],
    ["Rusk", "Parle", 55, "300 g"],
    ["Croissant", "Theobroma", 60, "1 pc"],
    ["Digestive Biscuits", "McVities", 70, "250 g"],
    ["Muffin", "English Oven", 40, "2 pcs"],
  ],
  "Personal Care": [
    ["Shampoo", "Dove", 199, "340 ml"],
    ["Toothpaste", "Colgate", 95, "150 g"],
    ["Face Wash", "Himalaya", 155, "100 ml"],
    ["Hand Wash", "Dettol", 99, "200 ml"],
    ["Deodorant", "Nivea", 220, "150 ml"],
    ["Sunscreen", "Lakme", 350, "50 g"],
  ],
  "Household Care": [
    ["Dish Wash Gel", "Vim", 110, "750 ml"],
    ["Detergent Powder", "Surf Excel", 210, "1 kg"],
    ["Floor Cleaner", "Lizol", 185, "975 ml"],
    ["Toilet Cleaner", "Harpic", 95, "500 ml"],
    ["Garbage Bags", "Origami", 149, "30 pcs"],
    ["Air Freshener", "Godrej", 99, "220 ml"],
  ],
  "Baby Care": [
    ["Baby Diapers", "Pampers", 699, "M 62"],
    ["Baby Wipes", "Huggies", 199, "72 pcs"],
    ["Baby Lotion", "Johnson", 165, "200 ml"],
    ["Baby Food", "Cerelac", 240, "300 g"],
    ["Baby Powder", "Himalaya", 130, "200 g"],
    ["Baby Shampoo", "Sebamed", 420, "150 ml"],
  ],
  "Pet Care": [
    ["Dog Food", "Pedigree", 320, "1.2 kg"],
    ["Cat Food", "Whiskas", 155, "480 g"],
    ["Pet Treats", "Drools", 199, "300 g"],
    ["Cat Litter", "Fussie", 499, "5 L"],
    ["Pet Shampoo", "Himalaya", 240, "200 ml"],
    ["Chew Sticks", "Pedigree", 99, "60 g"],
  ],
};

const CITIES = [
  "Mumbai",
  "Delhi",
  "Bangalore",
  "Hyderabad",
  "Pune",
  "Chennai",
  "Kolkata",
  "Ahmedabad",
];
const AREAS = ["North Zone", "South Zone", "East Zone", "West Zone", "Central"];
const SEGMENTS = ["Premium", "Regular", "New", "At-Risk"];
const GENDERS = ["Male", "Female"];
const AGE_GROUPS = ["18-25", "26-35", "36-45", "46-60", "60+"];
const PAYMENTS = ["UPI", "Credit Card", "Debit Card", "Wallet", "Cash on Delivery"];
const PARTNERS = [
  "Rahul S.",
  "Priya K.",
  "Amit R.",
  "Sneha M.",
  "Vikram J.",
  "Deepa N.",
  "Arjun P.",
  "Kavya L.",
];
const WAREHOUSES = ["WH-North", "WH-South", "WH-East", "WH-West", "WH-Central"];
const FIRST = [
  "Aarav", "Vivaan", "Aditya", "Diya", "Anaya", "Ishaan", "Kabir", "Myra",
  "Sara", "Reyansh", "Aadhya", "Krishna", "Ananya", "Rohan", "Neha", "Karan",
  "Pooja", "Rahul", "Sneha", "Manish", "Tara", "Nikhil", "Riya", "Varun",
];
const LAST = [
  "Sharma", "Verma", "Patel", "Reddy", "Nair", "Iyer", "Singh", "Gupta",
  "Mehta", "Rao", "Das", "Bose", "Kapoor", "Joshi", "Malhotra", "Chopra",
];

// -- Batch insert helper ---------------------------------------------------
async function bulkInsert(client, table, columns, rows) {
  if (rows.length === 0) return;
  const chunkSize = 500;
  for (let i = 0; i < rows.length; i += chunkSize) {
    const chunk = rows.slice(i, i + chunkSize);
    const values = [];
    const placeholders = chunk
      .map((row, r) => {
        const ph = row.map((_, c) => `$${r * columns.length + c + 1}`);
        values.push(...row);
        return `(${ph.join(",")})`;
      })
      .join(",");
    await client.query(
      `INSERT INTO ${table} (${columns.join(",")}) VALUES ${placeholders}`,
      values,
    );
  }
}

async function main() {
  const client = await pool.connect();
  try {
    console.log("→ Clearing existing data...");
    await client.query(`
      TRUNCATE TABLE order_items, deliveries, inventory, orders,
      products, customers, categories RESTART IDENTITY CASCADE;
    `);

    // -- Categories --------------------------------------------------------
    console.log("→ Seeding categories...");
    await bulkInsert(
      client,
      "categories",
      ["name", "department"],
      CATEGORIES.map((c) => [c.name, c.department]),
    );

    // -- Products ----------------------------------------------------------
    console.log("→ Seeding products...");
    const productRows = [];
    const productMeta = []; // {id, price, cost}
    let catId = 0;
    for (const cat of CATEGORIES) {
      catId += 1;
      for (const [name, brand, price, unit] of PRODUCTS_BY_CAT[cat.name]) {
        const cost = round2(price * (0.55 + rng() * 0.2)); // 55%-75% of price
        productRows.push([name, brand, catId, price, cost, unit]);
      }
    }
    await bulkInsert(
      client,
      "products",
      ["name", "brand", "category_id", "price", "cost", "unit"],
      productRows,
    );
    productRows.forEach((r, idx) => {
      productMeta.push({ id: idx + 1, price: r[3], cost: r[4] });
    });

    // -- Customers ---------------------------------------------------------
    console.log("→ Seeding customers...");
    const NUM_CUSTOMERS = 700;
    const customerRows = [];
    for (let i = 0; i < NUM_CUSTOMERS; i++) {
      const name = `${pick(FIRST)} ${pick(LAST)}`;
      const city = pick(CITIES);
      const area = pick(AREAS);
      const segment = weighted([
        ["Premium", 20],
        ["Regular", 45],
        ["New", 20],
        ["At-Risk", 15],
      ]);
      const gender = pick(GENDERS);
      const ageGroup = pick(AGE_GROUPS);
      const month = randInt(1, 12);
      const day = randInt(1, 28);
      const joinDate = `2024-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      customerRows.push([name, city, area, segment, gender, ageGroup, joinDate]);
    }
    await bulkInsert(
      client,
      "customers",
      ["name", "city", "area", "segment", "gender", "age_group", "join_date"],
      customerRows,
    );

    // -- Orders + order_items + deliveries ---------------------------------
    console.log("→ Seeding orders, items and deliveries...");
    const NUM_ORDERS = 5200;
    const orderRows = [];
    const orderTotals = []; // parallel array for line items generation
    for (let i = 0; i < NUM_ORDERS; i++) {
      const customerId = randInt(1, NUM_CUSTOMERS);
      const city = pick(CITIES);
      // Seasonality: more orders in festive months (Oct-Dec)
      const month = weighted([
        [1, 7], [2, 7], [3, 8], [4, 8], [5, 9], [6, 8],
        [7, 8], [8, 9], [9, 9], [10, 12], [11, 13], [12, 13],
      ]);
      const day = randInt(1, 28);
      const hour = weighted([
        [8, 8], [9, 10], [10, 9], [11, 7], [12, 10], [13, 9],
        [17, 8], [18, 12], [19, 14], [20, 13], [21, 10], [22, 6],
      ]);
      const minute = randInt(0, 59);
      const orderDate = `2024-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")} ${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00`;
      const status = weighted([
        ["Delivered", 88],
        ["Cancelled", 8],
        ["Returned", 4],
      ]);
      const paymentMethod = weighted([
        ["UPI", 45],
        ["Credit Card", 18],
        ["Debit Card", 12],
        ["Wallet", 15],
        ["Cash on Delivery", 10],
      ]);

      // Build line items
      const numItems = randInt(1, 6);
      const usedProducts = new Set();
      let total = 0;
      const items = [];
      for (let j = 0; j < numItems; j++) {
        const p = pick(productMeta);
        if (usedProducts.has(p.id)) continue;
        usedProducts.add(p.id);
        const qty = randInt(1, 4);
        const lineTotal = round2(p.price * qty);
        total += lineTotal;
        items.push([p.id, qty, p.price, lineTotal]);
      }
      total = round2(total);
      orderRows.push([customerId, orderDate, status, paymentMethod, city, total]);
      orderTotals.push({ status, items });
    }
    await bulkInsert(
      client,
      "orders",
      ["customer_id", "order_date", "status", "payment_method", "city", "order_total"],
      orderRows,
    );

    // order items
    const itemRows = [];
    const deliveryRows = [];
    orderTotals.forEach((o, idx) => {
      const orderId = idx + 1;
      for (const [pid, qty, unitPrice, lineTotal] of o.items) {
        itemRows.push([orderId, pid, qty, unitPrice, lineTotal]);
      }
      // Deliveries for non-cancelled orders
      if (o.status !== "Cancelled") {
        const partner = pick(PARTNERS);
        const promised = randInt(8, 16);
        // 78% on time, else 5-20 min late
        const late = rng() > 0.78;
        const actual = late
          ? promised + randInt(4, 20)
          : Math.max(5, promised - randInt(0, 4));
        const onTime = actual <= promised;
        const distance = round2(0.5 + rng() * 6.5);
        // Rating: higher when on time; some null
        let rating = null;
        if (rng() > 0.12) {
          if (o.status === "Returned") {
            rating = weighted([[2, 20], [3, 35], [4, 30], [5, 15]]);
          } else if (onTime) {
            rating = weighted([[3, 8], [4, 32], [5, 60]]);
          } else {
            rating = weighted([[2, 22], [3, 33], [4, 30], [5, 15]]);
          }
          rating = round2(rating);
        }
        deliveryRows.push([
          orderId,
          partner,
          promised,
          actual,
          distance,
          onTime,
          rating,
        ]);
      }
    });
    await bulkInsert(
      client,
      "order_items",
      ["order_id", "product_id", "quantity", "unit_price", "line_total"],
      itemRows,
    );
    await bulkInsert(
      client,
      "deliveries",
      ["order_id", "partner_name", "promised_minutes", "actual_minutes", "distance_km", "on_time", "rating"],
      deliveryRows,
    );

    // -- Inventory ---------------------------------------------------------
    console.log("→ Seeding inventory...");
    const invRows = [];
    for (const p of productMeta) {
      const warehouse = pick(WAREHOUSES);
      const unitsSold = randInt(120, 1600);
      const avgStock = randInt(80, 700);
      const stockQty = randInt(0, 900);
      const reorderLevel = randInt(80, 220);
      const month = randInt(10, 12);
      const day = randInt(1, 28);
      const lastRestock = `2024-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      invRows.push([
        p.id,
        warehouse,
        stockQty,
        reorderLevel,
        unitsSold,
        avgStock,
        lastRestock,
      ]);
    }
    await bulkInsert(
      client,
      "inventory",
      ["product_id", "warehouse", "stock_qty", "reorder_level", "units_sold_30d", "avg_stock", "last_restock"],
      invRows,
    );

    // -- Summary -----------------------------------------------------------
    const counts = await client.query(`
      SELECT
        (SELECT COUNT(*) FROM categories) AS categories,
        (SELECT COUNT(*) FROM products) AS products,
        (SELECT COUNT(*) FROM customers) AS customers,
        (SELECT COUNT(*) FROM orders) AS orders,
        (SELECT COUNT(*) FROM order_items) AS order_items,
        (SELECT COUNT(*) FROM deliveries) AS deliveries,
        (SELECT COUNT(*) FROM inventory) AS inventory;
    `);
    console.log("✔ Seed complete:", counts.rows[0]);
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
