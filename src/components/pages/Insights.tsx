"use client";

import { useEffect, useState } from "react";
import type { InsightsData } from "@/lib/types";
import { Card, Kpi, Loading, Badge } from "@/components/ui";

const impactColor: Record<string, "red" | "yellow" | "slate"> = {
  High: "red", Medium: "yellow", Low: "slate",
};
const effortColor: Record<string, "green" | "blue" | "purple"> = {
  "Quick Win": "green", Strategic: "blue", "Long-term": "purple",
};

export default function Insights() {
  const [data, setData] = useState<InsightsData | null>(null);
  const [tab, setTab] = useState<"insights" | "reco">("insights");
  const [cat, setCat] = useState<string>("All");

  useEffect(() => {
    fetch("/api/analytics/insights").then((r) => r.json()).then(setData);
  }, []);

  if (!data) return <Loading />;

  const categories = ["All", ...Array.from(new Set(data.insights.map((i) => i.category)))];
  const filtered = cat === "All" ? data.insights : data.insights.filter((i) => i.category === cat);
  const highImpact = data.insights.filter((i) => i.impact === "High").length;
  const quickWins = data.recommendations.filter((r) => r.effort === "Quick Win").length;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Total Insights" value={String(data.insights.length)} sub="from EDA + SQL" icon="🔍" accent="#0C831F" />
        <Kpi label="High-Impact Findings" value={String(highImpact)} sub="priority items" icon="🔥" accent="#EF4444" />
        <Kpi label="Recommendations" value={String(data.recommendations.length)} sub="actionable" icon="✅" accent="#2563EB" />
        <Kpi label="Quick Wins" value={String(quickWins)} sub="low effort, high value" icon="⚡" accent="#F8CB46" />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1">
          <button
            onClick={() => setTab("insights")}
            className={`rounded-md px-4 py-1.5 text-sm font-medium transition ${tab === "insights" ? "bg-green-600 text-white" : "text-slate-600 hover:bg-slate-100"}`}
          >
            💡 Business Insights ({data.insights.length})
          </button>
          <button
            onClick={() => setTab("reco")}
            className={`rounded-md px-4 py-1.5 text-sm font-medium transition ${tab === "reco" ? "bg-green-600 text-white" : "text-slate-600 hover:bg-slate-100"}`}
          >
            🎯 Recommendations ({data.recommendations.length})
          </button>
        </div>
        {tab === "insights" && (
          <div className="flex flex-wrap gap-1.5">
            {categories.map((c) => (
              <button
                key={c}
                onClick={() => setCat(c)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition ${cat === c ? "bg-slate-800 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}
              >
                {c}
              </button>
            ))}
          </div>
        )}
      </div>

      {tab === "insights" ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {filtered.map((i) => (
            <Card key={i.id} className="!p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-green-100 text-xs font-bold text-green-700">
                    {i.id}
                  </span>
                  <div>
                    <h4 className="text-sm font-semibold text-slate-800">{i.title}</h4>
                    <span className="text-xs text-slate-400">{i.category}</span>
                  </div>
                </div>
                <Badge color={impactColor[i.impact]}>{i.impact}</Badge>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{i.detail}</p>
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {data.recommendations.map((r) => (
            <Card key={r.id} className="!p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700">
                    {r.id}
                  </span>
                  <div>
                    <h4 className="text-sm font-semibold text-slate-800">{r.action}</h4>
                    <span className="text-xs text-slate-400">{r.area}</span>
                  </div>
                </div>
                <Badge color={effortColor[r.effort]}>{r.effort}</Badge>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{r.rationale}</p>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
