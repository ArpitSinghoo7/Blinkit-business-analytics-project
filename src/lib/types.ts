// Shared response types for dashboard API endpoints (client + server safe).

export type FilterOptions = {
  cities: string[];
  segments: string[];
  categories: string[];
};

export type OverviewData = {
  kpis: {
    revenue: number;
    totalOrders: number;
    delivered: number;
    cancelled: number;
    returned: number;
    aov: number;
    activeCustomers: number;
    repeatRate: number;
    avgDelivery: number;
    avgRating: number;
    onTimeRate: number;
    cancellationRate: number;
  };
  trend: { month: string; revenue: number; orders: number }[];
  byDepartment: { label: string; value: number }[];
  byCity: { city: string; revenue: number; orders: number }[];
};

export type SalesData = {
  topProducts: {
    name: string; brand: string; category: string;
    revenue: number; units: number; rank: number; pctOfTotal: number;
  }[];
  byCategory: { category: string; revenue: number; units: number; orders: number }[];
  monthly: { month: string; revenue: number; runningTotal: number }[];
  payments: { method: string; orders: number; revenue: number }[];
  hourly: { hour: number; orders: number }[];
};

export type CustomerData = {
  segments: { segment: string; customers: number; orders: number; revenue: number }[];
  topCustomers: { name: string; city: string; segment: string; orders: number; spend: number; rank: number }[];
  frequency: { bucket: string; customers: number }[];
  demographics: { ageGroup: string; customers: number; revenue: number }[];
  acquisition: { month: string; customers: number }[];
};

export type DeliveryData = {
  kpis: {
    avgTime: number; avgPromised: number; onTimeRate: number;
    avgDistance: number; avgRating: number; deliveries: number;
  };
  partners: { name: string; deliveries: number; avgTime: number; onTimeRate: number; avgRating: number; rank: number }[];
  distribution: { bucket: string; deliveries: number }[];
  byCity: { city: string; avgTime: number; onTimeRate: number }[];
};

export type InventoryData = {
  kpis: {
    totalStock: number; totalSold: number; turnover: number;
    belowReorder: number; outOfStock: number; stockValue: number;
  };
  turnoverByCategory: { category: string; unitsSold: number; stock: number; turnover: number }[];
  lowStock: { name: string; brand: string; category: string; warehouse: string; stock: number; reorderLevel: number; gap: number; urgency: number }[];
  fastMovers: { name: string; category: string; unitsSold: number; stock: number }[];
  warehouses: { warehouse: string; stock: number; value: number }[];
};

export type InsightsData = {
  insights: {
    id: number; category: string; title: string; detail: string;
    impact: "High" | "Medium" | "Low";
  }[];
  recommendations: {
    id: number; area: string; action: string; rationale: string;
    effort: "Quick Win" | "Strategic" | "Long-term";
  }[];
};
