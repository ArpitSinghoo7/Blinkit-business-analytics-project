"use client";

import type { Filters } from "@/lib/analytics";
import type { InventoryData } from "@/lib/types";
import { useAnalytics } from "@/components/useFetch";
import { Card, Kpi, Loading, Table, Badge } from "@/components/ui";
import { HBar, BarChart, Donut } from "@/components/charts";
import { inr, num } from "@/lib/format";

export default function Inventory({ filters }: { filters: Filters }) {
  const { data, loading } = useAnalytics<InventoryData>("inventory", filters);
  if (loading || !data) return <Loading />;
  const k = data.kpis;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Inventory Turnover" value={`${k.turnover}x`} sub="units sold / avg stock" icon="🔄" accent="#0C831F" />
        <Kpi label="Total Stock" value={num(k.totalStock)} sub={`${num(k.totalSold)} sold (30d)`} icon="📦" accent="#2563EB" />
        <Kpi label="Stock Value" value={inr(k.stockValue)} sub="at cost" icon="💰" accent="#F97316" />
        <Kpi label="Reorder Alerts" value={num(k.belowReorder)} sub={`${num(k.outOfStock)} out of stock`} icon="⚠️" accent="#EF4444" />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card title="Turnover by Category" subtitle="Higher = faster moving" className="lg:col-span-2">
          <HBar data={data.turnoverByCategory.map((c) => ({ label: c.category, value: c.turnover }))} format={(n) => `${n}x`} colorByIndex />
        </Card>
        <Card title="Stock Value by Warehouse" subtitle="At cost">
          <Donut data={data.warehouses.map((w) => ({ label: w.warehouse, value: w.value }))} format={(n) => inr(n)} />
        </Card>
      </div>

      <Card title="Fast-Moving Products" subtitle="Top sellers over 30 days">
        <BarChart data={data.fastMovers.map((f) => ({ label: f.name, value: f.unitsSold }))} color="#10B981" format={num} />
      </Card>

      <Card title="Low Stock — Reorder Now" subtitle="At/below reorder level, ranked by urgency (RANK window)">
        <Table
          columns={[
            { key: "urgency", label: "#", render: (r) => <span className="font-semibold text-slate-500">{r.urgency as number}</span> },
            { key: "name", label: "Product", render: (r) => (
              <div><div className="font-medium text-slate-800">{r.name as string}</div><div className="text-xs text-slate-400">{r.brand as string}</div></div>
            ) },
            { key: "category", label: "Category", render: (r) => <Badge color="blue">{r.category as string}</Badge> },
            { key: "warehouse", label: "Warehouse" },
            { key: "stock", label: "Stock", align: "right", render: (r) => num(r.stock as number) },
            { key: "reorderLevel", label: "Reorder Lvl", align: "right", render: (r) => num(r.reorderLevel as number) },
            {
              key: "gap", label: "Status",
              render: (r) => {
                const s = r.stock as number;
                return s === 0 ? <Badge color="red">Out of Stock</Badge> : <Badge color="yellow">Low ({r.gap as number} below)</Badge>;
              },
            },
          ]}
          rows={data.lowStock as unknown as Record<string, unknown>[]}
        />
      </Card>
    </div>
  );
}
