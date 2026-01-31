import axios from "axios";
import type { CoinModel } from "../Models/CoinModel";
import type { CoinDetailsModel } from "../Models/CoinDetailsModel";
import type { AiCoinMarketDataModel } from "../Models/AiCoinMarketDataModel";

const COINGECKO_BASE_URL = "https://api.coingecko.com/api/v3";

const MARKETS_CACHE_MS = 5 * 60 * 1000;
let marketsCache: { data: CoinModel[]; at: number } | null = null;
let getMarketsPromise: Promise<CoinModel[]> | null = null;

function getStatus(e: unknown): number | undefined {
  return e && typeof e === "object" && "response" in e
    ? (e as { response?: { status?: number } }).response?.status
    : undefined;
}

function requireNumber(value: unknown, fieldName: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new Error(`Missing market data: ${fieldName}`);
  }
  return value;
}

class CoinGeckoService {
  async getMarkets(): Promise<CoinModel[]> {
    const now = Date.now();

    if (marketsCache && now - marketsCache.at < MARKETS_CACHE_MS) {
      return marketsCache.data;
    }

    if (getMarketsPromise) {
      return getMarketsPromise;
    }

    getMarketsPromise = (async () => {
      try {
        const url = `${COINGECKO_BASE_URL}/coins/markets`;
        const response = await axios.get<CoinModel[]>(url, {
          params: { vs_currency: "usd" },
        });

        marketsCache = { data: response.data, at: Date.now() };
        return response.data;
      } catch (e: unknown) {
        const status = getStatus(e);
        if (status === 429 && marketsCache && marketsCache.data.length > 0) {
          return marketsCache.data;
        }
        throw e;
      } finally {
        getMarketsPromise = null;
      }
    })();

    return getMarketsPromise;
  }

  async getCoinDetails(coinId: string): Promise<CoinDetailsModel> {
    const url = `${COINGECKO_BASE_URL}/coins/${encodeURIComponent(coinId)}`;
    const response = await axios.get<CoinDetailsModel>(url);
    return response.data;
  }

  async getCoinMarketDataForAi(coinId: string): Promise<AiCoinMarketDataModel> {
    const url = `${COINGECKO_BASE_URL}/coins/${encodeURIComponent(coinId)}`;

    try {
      const response = await axios.get(url, {
        params: {
          market_data: true,
          localization: false,
          tickers: false,
          community_data: false,
          developer_data: false,
          sparkline: false,
        },
      });

      const data = response.data;
      const marketData = data?.market_data;

      if (!marketData) {
        throw new Error("Missing market_data from CoinGecko.");
      }

      const currentPriceUsd = requireNumber(marketData.current_price?.usd, "current_price.usd");
      const marketCapUsd = requireNumber(marketData.market_cap?.usd, "market_cap.usd");
      const volume24hUsd = requireNumber(marketData.total_volume?.usd, "total_volume.usd");

      if (currentPriceUsd <= 0 || marketCapUsd <= 0 || volume24hUsd < 0) {
        throw new Error("Invalid market values returned from CoinGecko.");
      }

      const p30 = marketData.price_change_percentage_30d_in_currency?.usd;
      const p60 = marketData.price_change_percentage_60d_in_currency?.usd;
      const p200 = marketData.price_change_percentage_200d_in_currency?.usd;

      const aiData: AiCoinMarketDataModel = {
        id: data.id,
        name: data.name,
        symbol: data.symbol,
        current_price_usd: currentPriceUsd,
        market_cap_usd: marketCapUsd,
        volume_24h_usd: volume24hUsd,
        price_change_percentage_30d: typeof p30 === "number" ? p30 : 0,
        price_change_percentage_60d: typeof p60 === "number" ? p60 : 0,
        price_change_percentage_200d: typeof p200 === "number" ? p200 : 0,
      };

      return aiData;
    } catch (e: unknown) {
      const status = getStatus(e);

      if (status === 429) {
        throw new Error("CoinGecko rate limit (429). Try again in a moment.");
      }

      if (e instanceof Error) {
        throw e;
      }

      throw new Error("Failed to load market data.");
    }
  }
}

export const coinGeckoService = new CoinGeckoService();
