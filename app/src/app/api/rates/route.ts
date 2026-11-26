import { apiSuccess } from "@/lib/api-errors";
import { getUsdExchangeRates } from "@/lib/rates";

export async function GET() {
  const data = await getUsdExchangeRates();
  return apiSuccess(data);
}
