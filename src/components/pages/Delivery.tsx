"use client";

import type { Filters } from "@/lib/analytics";
import type { DeliveryData } from "@/lib/types";
import { useAnalytics } from "@/components/useFetch";
import { Card, Kpi, Loading, Table, Badge } from "@/components/ui";
import { BarChart, HBar } from "@/components/charts";
import { num, pct } from "@/lib/format";

export default function Delivery({ filters }: { filters: Filters }) {
  const { data, loading } = useAnalytics<DeliveryData>("delivery", filters);
  if (loading || !data) return <Loading />;
  const k = data.kpis;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Avg Delivery Time" value={`${k.avgTime} min`} sub={`promised ${k.avgPromised} min`} icon="🛵" accent="#0C831F" />
        <Kpi label="On-Time Rate" value={pct(k.onTimeRate)} sub="within window" icon="⏱️" accent="#10B981" />
        <Kpi label="Avg Distance" value={`${k.avgDistance} km`} sub="per delivery" icon="📍" accent="#2563EB" />
        <Kpi label="Avg Rating" value={`${k.avgRating} ★`} sub={`${num(k.deliveries)} deliveries`} icon="⭐" accent="#F8CB46" />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card title="Delivery Time Distribution" subtitle="Deliveries by time bucket">
          <BarChart data={data.distribution.map((d) => ({ label: d.bucket, value: d.deliveries }))} color="#0C831F" format={num} />
        </Card>
        <Card title="On-Time Rate by City" subtitle="SLA adherence">
          <HBar data={data.byCity.map((c) => ({ label: c.city, value: c.onTimeRate }))} format={(n) => pct(n)} colorByIndex />
        </Card>
      </div>

      <Card title="Delivery Partner Performance" subtitle="Ranked by on-time rate (RANK window function)">
        <Table
          columns={[
            { key: "rank", label: "#", render: (r) => <span className="font-semibold text-slate-500">{r.rank as number}</span> },
            { key: "name", label: "Partner" },
            { key: "deliveries", label: "Deliveries", align: "right", render: (r) => num(r.deliveries as number) },
            { key: "avgTime", label: "Avg Time", align: "right", render: (r) => `${r.avgTime as number} min` },
            { key: "onTimeRate", label: "On-Time", align: "right", render: (r) => pct(r.onTimeRate as number) },
            {
              key: "status", label: "Status",
              render: (r) => {
                const rate = r.onTimeRate as number;
                return rate >= 80 ? <Badge color="green">Excellent</Badge> : rate >= 72 ? <Badge color="yellow">Good</Badge> : <Badge color="red">Needs Coaching</Badge>;
              },
            },
            { key: "avgRating", label: "Rating", align: "right", render: (r) => `${r.avgRating as number} ★` },
          ]}
          rows={data.partners as unknown as Record<string, unknown>[]}
        />
      </Card>

      <Card title="Avg Delivery Time by City" subtitle="Lower is better">
        <BarChart data={data.byCity.map((c) => ({ label: c.city, value: c.avgTime }))} color="#EC4899" format={(n) => `${n} min`} />
      </Card>
    </div>
  );
}
