import axios from "axios";
   

const CRYPTOCOMPARE_BASE_URL =
  "https://min-api.cryptocompare.com/data/pricemulti?tsyms=usd&fsyms=<symbols>";

type CryptoCompareResponse = {
  [symbol: string]: {
    USD: number;
  };
};

class CryptoCompareService {
  async getUsdPrices(symbols: string[]): Promise<Record<string, number>> {
    if (symbols.length === 0) {
      return {};
    }

    const uniqueSymbols = Array.from(new Set(symbols.map((s) => s.toUpperCase())));

    const response = await axios.get<CryptoCompareResponse>(
      CRYPTOCOMPARE_BASE_URL,
      {
        params: {
          tsyms: "usd",
          fsyms: uniqueSymbols.join(","),
        },
      }
    );

    const data = response.data;

    const result: Record<string, number> = {};
    uniqueSymbols.forEach((symbol) => {
      const entry = data[symbol];
      if (entry && typeof entry.USD === "number") {
        result[symbol] = entry.USD;
      }
    });

    return result;
  }
}

export const cryptoCompareService = new CryptoCompareService();
