"use client";

import { useEffect, useState } from "react";
import type { Filters } from "@/lib/analytics";

function toQuery(filters: Filters) {
  const p = new URLSearchParams();
  if (filters.city) p.set("city", filters.city);
  if (filters.segment) p.set("segment", filters.segment);
  if (filters.category) p.set("category", filters.category);
  const s = p.toString();
  return s ? `?${s}` : "";
}

export function useAnalytics<T>(endpoint: string, filters: Filters) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch(`/api/analytics/${endpoint}${toQuery(filters)}`)
      .then((r) => r.json())
      .then((d) => {
        if (active) {
          setData(d);
          setLoading(false);
        }
      })
      .catch(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [endpoint, filters.city, filters.segment, filters.category]);

  return { data, loading };
}
