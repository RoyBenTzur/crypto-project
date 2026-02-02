export class AppConfig {
  readonly maxSelectedCoins = 5;

  readonly coinGeckoMarketsUrl =
    "https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd";

  readonly coinGeckoCoinUrl = "https://api.coingecko.com/api/v3/coins/";

  readonly cryptoCompareLiveUrl =
    "https://min-api.cryptocompare.com/data/pricemulti?tsyms=usd&fsyms=";

  readonly openAiChatUrl = "https://api.openai.com/v1/chat/completions";
}

export const appConfig = new AppConfig();


