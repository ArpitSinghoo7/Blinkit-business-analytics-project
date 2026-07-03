// ---------------------------------------------------------------------------
// Blinkit Analytics — Curated business insights & recommendations
// Derived from the EDA + SQL analysis of the retail dataset.
// ---------------------------------------------------------------------------

export type Insight = {
  id: number;
  category: string;
  title: string;
  detail: string;
  impact: "High" | "Medium" | "Low";
};

export type Recommendation = {
  id: number;
  area: string;
  action: string;
  rationale: string;
  effort: "Quick Win" | "Strategic" | "Long-term";
};

export const INSIGHTS: Insight[] = [
  { id: 1, category: "Sales", title: "Festive-quarter revenue surge", detail: "October–December contributes the highest monthly revenue, ~35% above the H1 monthly average, driven by festive demand.", impact: "High" },
  { id: 2, category: "Sales", title: "Fresh department leads GMV", detail: "Fruits & Vegetables plus Dairy & Breakfast together drive the largest share of delivered revenue, confirming grocery-first demand.", impact: "High" },
  { id: 3, category: "Sales", title: "Evening ordering peak", detail: "Order volume peaks between 6 PM and 9 PM, accounting for roughly 40% of daily orders.", impact: "High" },
  { id: 4, category: "Sales", title: "Long-tail product concentration", detail: "The top 12 SKUs generate a disproportionate share of revenue, following a classic Pareto (80/20) pattern.", impact: "Medium" },
  { id: 5, category: "Sales", title: "UPI dominates payments", detail: "UPI is the single largest payment method (~45% of orders), while Cash on Delivery is the smallest and costliest to service.", impact: "Medium" },
  { id: 6, category: "Customer", title: "Healthy repeat behaviour", detail: "A majority of active customers place more than one order, indicating strong retention for a quick-commerce model.", impact: "High" },
  { id: 7, category: "Customer", title: "Premium segment over-indexes on spend", detail: "Premium customers are a minority of the base but contribute an outsized share of revenue and AOV.", impact: "High" },
  { id: 8, category: "Customer", title: "At-Risk segment leakage", detail: "The At-Risk segment shows declining order frequency and represents a churn threat worth targeted win-back.", impact: "High" },
  { id: 9, category: "Customer", title: "26–35 age group is core", detail: "The 26–35 demographic drives the most revenue, making it the primary persona for marketing.", impact: "Medium" },
  { id: 10, category: "Customer", title: "Acquisition is steady but flat", detail: "New-customer sign-ups are consistent month to month with no strong acquisition spikes, signalling under-invested growth loops.", impact: "Medium" },
  { id: 11, category: "Delivery", title: "Sub-15-minute promise mostly held", detail: "The majority of deliveries complete within the 11–15 minute band, aligning with the quick-commerce value proposition.", impact: "High" },
  { id: 12, category: "Delivery", title: "~20% of orders arrive late", detail: "Roughly one in five deliveries breaches the promised window, concentrated in longer-distance drops.", impact: "High" },
  { id: 13, category: "Delivery", title: "Partner performance varies widely", detail: "On-time rates differ meaningfully across delivery partners, revealing coaching and routing opportunities.", impact: "Medium" },
  { id: 14, category: "Delivery", title: "Distance drives delay", detail: "Average delivery time scales with distance; drops beyond ~5 km show the steepest SLA breaches.", impact: "Medium" },
  { id: 15, category: "Delivery", title: "On-time strongly correlates with rating", detail: "On-time deliveries earn 4–5 star ratings far more often than late ones, linking SLA to satisfaction.", impact: "High" },
  { id: 16, category: "Inventory", title: "Reorder alerts across catalogue", detail: "A material set of SKUs sit at or below reorder level, risking stockouts on fast movers.", impact: "High" },
  { id: 17, category: "Inventory", title: "Uneven category turnover", detail: "Snacks and beverages turn over faster than non-food categories, which hold slower-moving stock.", impact: "Medium" },
  { id: 18, category: "Inventory", title: "Working capital tied in slow stock", detail: "Non-food categories carry higher stock value relative to sales velocity, tying up working capital.", impact: "Medium" },
  { id: 19, category: "Inventory", title: "Warehouse imbalance", detail: "Stock value is unevenly distributed across warehouses, hinting at rebalancing opportunities.", impact: "Low" },
  { id: 20, category: "Inventory", title: "Fast movers under-buffered", detail: "Several top-selling SKUs carry thin stock cover relative to 30-day demand.", impact: "High" },
  { id: 21, category: "Operations", title: "Cancellations concentrated", detail: "Cancellation rate hovers near 8% and is a direct drag on fulfilled revenue.", impact: "High" },
  { id: 22, category: "Operations", title: "Returns signal quality gaps", detail: "Returned orders skew toward lower ratings, pointing to product-quality or packaging issues.", impact: "Medium" },
  { id: 23, category: "Geography", title: "Metro cities lead revenue", detail: "A handful of metro cities contribute the bulk of revenue, concentrating both opportunity and risk.", impact: "Medium" },
  { id: 24, category: "Geography", title: "SLA differs by city", detail: "On-time delivery performance varies by city, reflecting differences in density and dark-store coverage.", impact: "Medium" },
  { id: 25, category: "Finance", title: "AOV headroom", detail: "Average order value is stable but modest; bundling and thresholds could lift basket size materially.", impact: "High" },
];

export const RECOMMENDATIONS: Recommendation[] = [
  { id: 1, area: "Growth", action: "Launch festive-season readiness plan", rationale: "Pre-stock top SKUs and add rider capacity for Oct–Dec to capture the demand surge without SLA breaches.", effort: "Strategic" },
  { id: 2, area: "Merchandising", action: "Introduce basket-building bundles", rationale: "Combo offers on complementary fresh + packaged items can lift AOV toward the premium-segment benchmark.", effort: "Quick Win" },
  { id: 3, area: "Retention", action: "Deploy At-Risk win-back campaign", rationale: "Targeted discounts and reminders for lapsing customers protect the churn-prone segment.", effort: "Quick Win" },
  { id: 4, area: "Loyalty", action: "Build a tiered loyalty program", rationale: "Reward Premium and high-frequency customers to defend the revenue-concentrated cohort.", effort: "Strategic" },
  { id: 5, area: "Operations", action: "Root-cause cancellations", rationale: "Instrument cancellation reasons and fix top drivers to recover ~8% of lost orders.", effort: "Strategic" },
  { id: 6, area: "Delivery", action: "Optimise routing for >5 km drops", rationale: "Dynamic batching and dark-store expansion cut the long-distance SLA breaches.", effort: "Long-term" },
  { id: 7, area: "Delivery", action: "Coach low-performing partners", rationale: "Share on-time leaderboards and targeted coaching to lift laggard partners to fleet average.", effort: "Quick Win" },
  { id: 8, area: "Inventory", action: "Automate reorder for fast movers", rationale: "Trigger auto-replenishment when fast-moving SKUs hit reorder level to prevent stockouts.", effort: "Quick Win" },
  { id: 9, area: "Inventory", action: "Right-size slow-moving non-food", rationale: "Reduce buy quantities and run clearance on low-turnover stock to free working capital.", effort: "Strategic" },
  { id: 10, area: "Inventory", action: "Rebalance stock across warehouses", rationale: "Move excess from over-stocked warehouses toward high-demand zones to improve availability.", effort: "Strategic" },
  { id: 11, area: "Marketing", action: "Concentrate spend on 26–35 persona", rationale: "Focus paid and CRM budgets on the highest-value demographic for better ROAS.", effort: "Quick Win" },
  { id: 12, area: "Marketing", action: "Run evening-peak promotions", rationale: "Schedule flash deals and push notifications during the 6–9 PM window to amplify peak demand.", effort: "Quick Win" },
  { id: 13, area: "Payments", action: "Nudge users off Cash on Delivery", rationale: "Incentivise UPI/prepaid to reduce failed-delivery cost and cancellations.", effort: "Quick Win" },
  { id: 14, area: "Quality", action: "Tighten packaging on returned SKUs", rationale: "Address the products behind returns and low ratings to protect satisfaction.", effort: "Strategic" },
  { id: 15, area: "Expansion", action: "Deepen dark-store density in lagging cities", rationale: "Add micro-fulfilment where SLA underperforms to unlock the next revenue tier.", effort: "Long-term" },
];
