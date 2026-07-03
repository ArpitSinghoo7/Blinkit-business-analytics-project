import type { Filters } from "@/lib/analytics";

export function parseFilters(req: Request): Filters {
  const url = new URL(req.url);
  const filters: Filters = {};
  const city = url.searchParams.get("city");
  const segment = url.searchParams.get("segment");
  const category = url.searchParams.get("category");
  if (city && city !== "All") filters.city = city;
  if (segment && segment !== "All") filters.segment = segment;
  if (category && category !== "All") filters.category = category;
  return filters;
}
