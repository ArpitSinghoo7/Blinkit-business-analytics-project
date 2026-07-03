import { getFilterOptions } from "@/lib/analytics";

export const dynamic = "force-dynamic";

export async function GET() {
  const data = await getFilterOptions();
  return Response.json(data);
}
