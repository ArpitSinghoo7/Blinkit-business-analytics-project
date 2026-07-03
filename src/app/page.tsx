"use client";

import { useEffect, useState } from "react";
import type { Filters } from "@/lib/analytics";
import type { FilterOptions } from "@/lib/types";
import Overview from "@/components/pages/Overview";
import Sales from "@/components/pages/Sales";
import Customers from "@/components/pages/Customers";
import Delivery from "@/components/pages/Delivery";
import Inventory from "@/components/pages/Inventory";
import Insights from "@/components/pages/Insights";

const PAGES = [
  { id: "overview", label: "Executive Overview", icon: "📊" },
  { id: "sales", label: "Sales Analytics", icon: "💵" },
  { id: "customers", label: "Customer Analytics", icon: "👥" },
  { id: "delivery", label: "Delivery Analytics", icon: "🛵" },
  { id: "inventory", label: "Inventory Analytics", icon: "📦" },
  { id: "insights", label: "Business Insights", icon: "💡" },
] as const;

type PageId = (typeof PAGES)[number]["id"];

function Slicer({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (v: string) => void;
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 shadow-sm outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500"
      >
        {["All", ...options].map((o) => (
          <option key={o} value={o}>{o}</option>
        ))}
      </select>
    </label>
  );
}

export default function Dashboard() {
  const [page, setPage] = useState<PageId>("overview");
  const [options, setOptions] = useState<FilterOptions>({ cities: [], segments: [], categories: [] });
  const [city, setCity] = useState("All");
  const [segment, setSegment] = useState("All");
  const [category, setCategory] = useState("All");
  const [navOpen, setNavOpen] = useState(false);

  useEffect(() => {
    fetch("/api/analytics/filters").then((r) => r.json()).then(setOptions);
  }, []);

  const filters: Filters = {
    city: city === "All" ? undefined : city,
    segment: segment === "All" ? undefined : segment,
    category: category === "All" ? undefined : category,
  };

  const showCategory = page === "sales" || page === "inventory";
  const showSegment = page !== "inventory" && page !== "insights";
  const showCity = page !== "insights";
  const showFilters = page !== "insights";
  const activePage = PAGES.find((p) => p.id === page)!;

  const reset = () => { setCity("All"); setSegment("All"); setCategory("All"); };

  return (
    <div className="flex min-h-screen bg-slate-100">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-30 w-64 transform bg-slate-900 text-slate-200 transition-transform lg:static lg:translate-x-0 ${navOpen ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="flex items-center gap-2 border-b border-slate-800 px-5 py-4">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-yellow-400 text-lg font-black text-slate-900">B</span>
          <div>
            <div className="text-sm font-bold leading-tight text-white">Blinkit</div>
            <div className="text-[10px] uppercase tracking-wider text-slate-400">Analytics Suite</div>
          </div>
        </div>
        <nav className="flex flex-col gap-1 p-3">
          {PAGES.map((p) => (
            <button
              key={p.id}
              onClick={() => { setPage(p.id); setNavOpen(false); }}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition ${page === p.id ? "bg-green-600 text-white shadow" : "text-slate-300 hover:bg-slate-800"}`}
            >
              <span>{p.icon}</span>
              {p.label}
            </button>
          ))}
        </nav>
        <div className="absolute bottom-0 w-full border-t border-slate-800 p-4 text-[11px] leading-relaxed text-slate-500">
          Quick-commerce BI dashboard.<br />Data cleaned in Python · modelled in SQL.
        </div>
      </aside>

      {navOpen && <div className="fixed inset-0 z-20 bg-black/40 lg:hidden" onClick={() => setNavOpen(false)} />}

      {/* Main */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur">
          <div className="flex flex-wrap items-center gap-3 px-4 py-3 lg:px-6">
            <button className="rounded-md border border-slate-200 p-2 text-slate-600 lg:hidden" onClick={() => setNavOpen(true)} aria-label="Menu">
              ☰
            </button>
            <div className="mr-auto">
              <h1 className="flex items-center gap-2 text-lg font-bold text-slate-800">
                <span>{activePage.icon}</span>{activePage.label}
              </h1>
              <p className="text-xs text-slate-500">Blinkit Business Analytics · FY2024</p>
            </div>
            {showFilters && (
              <div className="flex flex-wrap items-end gap-3">
                {showCity && <Slicer label="City" value={city} options={options.cities} onChange={setCity} />}
                {showSegment && <Slicer label="Segment" value={segment} options={options.segments} onChange={setSegment} />}
                {showCategory && <Slicer label="Category" value={category} options={options.categories} onChange={setCategory} />}
                <button
                  onClick={reset}
                  className="rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-100"
                >
                  Reset
                </button>
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6">
          {page === "overview" && <Overview filters={filters} />}
          {page === "sales" && <Sales filters={filters} />}
          {page === "customers" && <Customers filters={filters} />}
          {page === "delivery" && <Delivery filters={filters} />}
          {page === "inventory" && <Inventory filters={filters} />}
          {page === "insights" && <Insights />}
        </main>
      </div>
    </div>
  );
}
