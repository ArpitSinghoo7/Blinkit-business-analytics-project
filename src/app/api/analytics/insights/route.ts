import { INSIGHTS, RECOMMENDATIONS } from "@/lib/insights";

export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json({ insights: INSIGHTS, recommendations: RECOMMENDATIONS });
}
