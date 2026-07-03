import { getDelivery } from "@/lib/analytics";
import { parseFilters } from "@/lib/parseFilters";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const data = await getDelivery(parseFilters(req));
  return Response.json(data);
}
