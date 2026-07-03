"use client";

import type { Filters } from "@/lib/analytics";
import type { CustomerData } from "@/lib/types";
import { useAnalytics } from "@/components/useFetch";
import { Card, Kpi, Loading, Table, Badge } from "@/components/ui";
import { Donut, HBar, BarChart, LineChart } from "@/components/charts";
import { inr, num } from "@/lib/format";

const segColor: Record<string, "green" | "blue" | "yellow" | "red"> = {
  Premium: "green", Regular: "blue", New: "yellow", "At-Risk": "red",
};

export default function Customers({ filters }: { filters: Filters }) {
  const { data, loading } = useAnalytics<CustomerData>("customers", filters);
  if (loading || !data) return <Loading />;

  const totalCust = data.segments.reduce((s, x) => s + x.customers, 0);
  const totalRev = data.segments.reduce((s, x) => s + x.revenue, 0);
  const repeat = data.frequency.filter((f) => f.bucket !== "1 order").reduce((s, x) => s + x.customers, 0);
  const active = data.frequency.reduce((s, x) => s + x.customers, 0);
  const topSpender = data.topCustomers[0];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Total Customers" value={num(totalCust)} sub="in selection" icon="👥" accent="#0C831F" />
        <Kpi label="Repeat Customers" value={num(repeat)} sub={`${((repeat / Math.max(active, 1)) * 100).toFixed(1)}% of active`} icon="🔁" accent="#8B5CF6" />
        <Kpi label="Customer Revenue" value={inr(totalRev)} sub="lifetime delivered" icon="💰" accent="#F97316" />
        <Kpi label="Top Spender" value={topSpender?.name ?? "-"} sub={inr(topSpender?.spend ?? 0)} icon="👑" accent="#F8CB46" />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card title="Revenue by Segment" subtitle="Value contribution">
          <Donut data={data.segments.map((s) => ({ label: s.segment, value: s.revenue }))} format={(n) => inr(n)} />
        </Card>
        <Card title="Order Frequency Distribution" subtitle="Repeat behaviour cohorts">
          <BarChart data={data.frequency.map((f) => ({ label: f.bucket, value: f.customers }))} color="#8B5CF6" format={num} />
        </Card>
        <Card title="New Customer Acquisition" subtitle="Sign-ups by month">
          <LineChart data={data.acquisition.map((a) => ({ label: a.month, value: a.customers }))} format={num} color="#2563EB" height={220} />
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card title="Revenue by Age Group" subtitle="Demographic value">
          <HBar data={data.demographics.map((d) => ({ label: d.ageGroup, value: d.revenue }))} format={(n) => inr(n)} colorByIndex />
        </Card>
        <Card title="Customers by Age Group" subtitle="Base distribution">
          <BarChart data={data.demographics.map((d) => ({ label: d.ageGroup, value: d.customers }))} color="#06B6D4" format={num} />
        </Card>
      </div>

      <Card title="Top 12 Customers by Lifetime Value" subtitle="DENSE_RANK over total spend">
        <Table
          columns={[
            { key: "rank", label: "#", render: (r) => <span className="font-semibold text-slate-500">{r.rank as number}</span> },
            { key: "name", label: "Customer" },
            { key: "city", label: "City" },
            { key: "segment", label: "Segment", render: (r) => <Badge color={segColor[r.segment as string] ?? "slate"}>{r.segment as string}</Badge> },
            { key: "orders", label: "Orders", align: "right", render: (r) => num(r.orders as number) },
            { key: "spend", label: "Spend", align: "right", render: (r) => inr(r.spend as number, false) },
          ]}
          rows={data.topCustomers as unknown as Record<string, unknown>[]}
        />
      </Card>
    </div>
  );
}
