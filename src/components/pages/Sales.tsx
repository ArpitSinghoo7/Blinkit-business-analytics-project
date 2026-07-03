"use client";

import type { Filters } from "@/lib/analytics";
import type { SalesData } from "@/lib/types";
import { useAnalytics } from "@/components/useFetch";
import { Card, Kpi, Loading, Table, Badge } from "@/components/ui";
import { LineChart, Donut, HBar, BarChart } from "@/components/charts";
import { inr, num, pct } from "@/lib/format";

export default function Sales({ filters }: { filters: Filters }) {
  const { data, loading } = useAnalytics<SalesData>("sales", filters);
  if (loading || !data) return <Loading />;

  const totalRev = data.byCategory.reduce((s, c) => s + c.revenue, 0);
  const totalUnits = data.byCategory.reduce((s, c) => s + c.units, 0);
  const peakHour = data.hourly.reduce((a, b) => (b.orders > a.orders ? b : a), data.hourly[0] ?? { hour: 0, orders: 0 });
  const topCat = data.byCategory[0];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Delivered Revenue" value={inr(totalRev)} sub="across all categories" icon="💵" accent="#0C831F" />
        <Kpi label="Units Sold" value={num(totalUnits)} sub="total quantity" icon="📊" accent="#2563EB" />
        <Kpi label="Top Category" value={topCat?.category ?? "-"} sub={inr(topCat?.revenue ?? 0)} icon="🏆" accent="#F97316" />
        <Kpi label="Peak Order Hour" value={`${peakHour.hour}:00`} sub={`${num(peakHour.orders)} orders`} icon="🕐" accent="#8B5CF6" />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card title="Revenue & Running Total" subtitle="Cumulative GMV (window function)" className="lg:col-span-2">
          <LineChart data={data.monthly.map((m) => ({ label: m.month, value: m.revenue }))} format={(n) => inr(n)} color="#0C831F" />
        </Card>
        <Card title="Payment Mix" subtitle="Revenue by method">
          <Donut data={data.payments.map((p) => ({ label: p.method, value: p.revenue }))} format={(n) => inr(n)} />
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card title="Revenue by Category" subtitle="Delivered GMV">
          <HBar data={data.byCategory.map((c) => ({ label: c.category, value: c.revenue }))} format={(n) => inr(n)} colorByIndex />
        </Card>
        <Card title="Hourly Order Pattern" subtitle="When customers order">
          <BarChart data={data.hourly.map((h) => ({ label: `${h.hour}`, value: h.orders }))} color="#F8CB46" format={num} />
        </Card>
      </div>

      <Card title="Top 12 Products by Revenue" subtitle="Ranked with % of total (RANK + window share)">
        <Table
          columns={[
            { key: "rank", label: "#", render: (r) => <span className="font-semibold text-slate-500">{r.rank as number}</span> },
            { key: "name", label: "Product", render: (r) => (
              <div><div className="font-medium text-slate-800">{r.name as string}</div><div className="text-xs text-slate-400">{r.brand as string}</div></div>
            ) },
            { key: "category", label: "Category", render: (r) => <Badge color="blue">{r.category as string}</Badge> },
            { key: "units", label: "Units", align: "right", render: (r) => num(r.units as number) },
            { key: "revenue", label: "Revenue", align: "right", render: (r) => inr(r.revenue as number, false) },
            { key: "pctOfTotal", label: "% Total", align: "right", render: (r) => pct(r.pctOfTotal as number) },
          ]}
          rows={data.topProducts as unknown as Record<string, unknown>[]}
        />
      </Card>
    </div>
  );
}
