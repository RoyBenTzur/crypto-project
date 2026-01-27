import axios from "axios";
import type { CoinModel } from "../Models/CoinModel";
import type { CoinDetailsModel } from "../Models/CoinDetailsModel";
import type { AiCoinMarketDataModel } from "../Models/AiCoinMarketDataModel";

const COINGECKO_BASE_URL = "https://api.coingecko.com/api/v3";

class CoinGeckoService {
  async getMarkets(): Promise<CoinModel[]> {
    const url = `${COINGECKO_BASE_URL}/coins/markets`;
    const response = await axios.get<CoinModel[]>(url, {
      params: {
        vs_currency: "usd",
      },
    });

    return response.data;
  }

  async getCoinDetails(coinId: string): Promise<CoinDetailsModel> {
    const url = `${COINGECKO_BASE_URL}/coins/${encodeURIComponent(coinId)}`;
    const response = await axios.get<CoinDetailsModel>(url);
    return response.data;
  }

  async getCoinMarketDataForAi(coinId: string): Promise<AiCoinMarketDataModel> {
    const url = `${COINGECKO_BASE_URL}/coins/${encodeURIComponent(
      coinId
    )}`;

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
    const marketData = data.market_data ?? {};

    const currentPriceUsd =
      marketData.current_price && typeof marketData.current_price.usd === "number"
        ? marketData.current_price.usd
        : 0;

    const marketCapUsd =
      marketData.market_cap && typeof marketData.market_cap.usd === "number"
        ? marketData.market_cap.usd
        : 0;

    const volume24hUsd =
      marketData.total_volume && typeof marketData.total_volume.usd === "number"
        ? marketData.total_volume.usd
        : 0;

    const aiData: AiCoinMarketDataModel = {
      id: data.id,
      name: data.name,
      symbol: data.symbol,
      current_price_usd: currentPriceUsd,
      market_cap_usd: marketCapUsd,
      volume_24h_usd: volume24hUsd,
      price_change_percentage_30d:
        marketData.price_change_percentage_30d_in_currency?.usd ?? 0,
      price_change_percentage_60d:
        marketData.price_change_percentage_60d_in_currency?.usd ?? 0,
      price_change_percentage_200d:
        marketData.price_change_percentage_200d_in_currency?.usd ?? 0,
    };

    return aiData;
  }
}

export const coinGeckoService = new CoinGeckoService();
