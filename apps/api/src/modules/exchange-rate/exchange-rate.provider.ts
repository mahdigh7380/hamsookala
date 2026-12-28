import { Injectable } from '@nestjs/common';
import Decimal from 'decimal.js';

export interface RateFetchResult {
  ok: boolean;
  rateToman?: Decimal;
  source: string;
  error?: string;
}

export abstract class ExchangeRateProvider {
  abstract fetchAedToToman(): Promise<RateFetchResult>;
}

@Injectable()
export class TgjuExchangeRateProvider extends ExchangeRateProvider {
  private readonly endpoint =
    'https://api.tgju.org/v1/market/indicator/summary-table-data/price_aed';

  async fetchAedToToman(): Promise<RateFetchResult> {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      const res = await fetch(this.endpoint, {
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      });
      clearTimeout(timeout);

      if (!res.ok) {
        return {
          ok: false,
          source: 'TGJU',
          error: `HTTP ${res.status} from TGJU`,
        };
      }

      const data: any = await res.json();
      const rawPrice = data?.data?.[0]?.[0];
      if (!rawPrice) {
        return {
          ok: false,
          source: 'TGJU',
          error: 'ساختار پاسخ TGJU تغییر کرده است',
        };
      }

      // TGJU returns prices in Rial; divide by 10 to convert to Toman
      const cleaned = String(rawPrice).replace(/,/g, '').trim();
      const rial = new Decimal(cleaned);
      if (rial.lte(0)) {
        return {
          ok: false,
          source: 'TGJU',
          error: 'نرخ دریافتی نامعتبر است',
        };
      }

      return {
        ok: true,
        rateToman: rial.div(10),
        source: 'TGJU',
      };
    } catch (err: any) {
      return {
        ok: false,
        source: 'TGJU',
        error: err?.message || 'خطا در اتصال به TGJU',
      };
    }
  }
}
