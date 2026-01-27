export interface CoinDetailsMarketDataPrices {
  usd?: number;
  eur?: number;
  ils?: number;
}

export interface CoinDetailsMarketData {
  current_price?: CoinDetailsMarketDataPrices;
}

export interface CoinDetailsModel {
  id: string;
  symbol: string;
  name: string;
  market_data?: CoinDetailsMarketData;
}
