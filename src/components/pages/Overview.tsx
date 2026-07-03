"use client";

import type { Filters } from "@/lib/analytics";
import type { OverviewData } from "@/lib/types";
import { useAnalytics } from "@/components/useFetch";
import { Card, Kpi, Loading, Table, Badge } from "@/components/ui";
import { BarChart, LineChart, Donut, HBar } from "@/components/charts";
import { inr, num, pct } from "@/lib/format";

export default function Overview({ filters }: { filters: Filters }) {
  const { data, loading } = useAnalytics<OverviewData>("overview", filters);
  if (loading || !data) return <Loading />;
  const k = data.kpis;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Total Revenue" value={inr(k.revenue)} sub={`${num(k.delivered)} delivered orders`} icon="💰" accent="#0C831F" tooltip="Sum of delivered order value" />
        <Kpi label="Total Orders" value={num(k.totalOrders)} sub={`${num(k.cancelled)} cancelled`} icon="📦" accent="#2563EB" tooltip="All orders placed" />
        <Kpi label="Avg Order Value" value={inr(k.aov, false)} sub="per delivered order" icon="🧾" accent="#F97316" tooltip="Revenue / delivered orders" />
        <Kpi label="Repeat Customer Rate" value={pct(k.repeatRate)} sub={`${num(k.activeCustomers)} active customers`} icon="🔁" accent="#8B5CF6" tooltip="Customers with 2+ orders" />
        <Kpi label="Avg Delivery Time" value={`${k.avgDelivery} min`} sub={`${pct(k.onTimeRate)} on-time`} icon="🛵" accent="#06B6D4" tooltip="Average actual delivery minutes" />
        <Kpi label="Cancellation Rate" value={pct(k.cancellationRate)} sub={`${num(k.cancelled)} orders`} icon="🚫" accent="#EF4444" tooltip="Cancelled / total orders" />
        <Kpi label="Customer Satisfaction" value={`${k.avgRating} ★`} sub="avg delivery rating" icon="⭐" accent="#F8CB46" tooltip="Average of 1-5 delivery ratings" />
        <Kpi label="On-Time Delivery" value={pct(k.onTimeRate)} sub="within promised window" icon="⏱️" accent="#10B981" tooltip="Share of on-time deliveries" />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card title="Monthly Revenue Trend" subtitle="Delivered GMV across the year" className="lg:col-span-2">
          <LineChart data={data.trend.map((t) => ({ label: t.month, value: t.revenue }))} format={(n) => inr(n)} />
        </Card>
        <Card title="Revenue by Department" subtitle="Share of GMV">
          <Donut data={data.byDepartment} format={(n) => inr(n)} />
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card title="Top Cities by Revenue" subtitle="Delivered GMV per city">
          <HBar
            data={data.byCity.slice(0, 8).map((c) => ({ label: c.city, value: c.revenue }))}
            format={(n) => inr(n)}
            colorByIndex
          />
        </Card>
        <Card title="Order Volume by Month" subtitle="All orders">
          <BarChart data={data.trend.map((t) => ({ label: t.month, value: t.orders }))} color="#2563EB" format={num} />
        </Card>
      </div>

      <Card title="City Performance Summary" subtitle="Delivered revenue and total orders">
        <Table
          columns={[
            { key: "city", label: "City" },
            { key: "orders", label: "Orders", align: "right", render: (r) => num(r.orders as number) },
            { key: "revenue", label: "Revenue", align: "right", render: (r) => inr(r.revenue as number, false) },
            {
              key: "aov", label: "AOV", align: "right",
              render: (r) => inr((r.revenue as number) / Math.max(r.orders as number, 1), false),
            },
            {
              key: "tier", label: "Tier",
              render: (r) => {
                const rev = r.revenue as number;
                const top = Math.max(...data.byCity.map((c) => c.revenue));
                const ratio = rev / top;
                return ratio > 0.66 ? <Badge color="green">High</Badge> : ratio > 0.33 ? <Badge color="yellow">Mid</Badge> : <Badge color="slate">Low</Badge>;
              },
            },
          ]}
          rows={data.byCity as unknown as Record<string, unknown>[]}
        />
      </Card>
    </div>
  );
}
