import type { AiCoinMarketDataModel } from "../Models/AiCoinMarketDataModel";

const OPENAI_URL = "https://api.openai.com/v1/chat/completions";

interface OpenAiMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

interface OpenAiResponseChoice {
  message: OpenAiMessage;
}

interface OpenAiResponse {
  choices: OpenAiResponseChoice[];
}

class OpenAiService {
  async getRecommendation(
    marketData: AiCoinMarketDataModel
  ): Promise<string> {
    let apiKey: string =
      (import.meta.env.VITE_CHATGPT_API_KEY as string | undefined) ??
      (import.meta.env.VITE_OPENAI_KEY as string | undefined) ??
      "";

    apiKey = String(apiKey).trim();
    apiKey = apiKey.replace(/^VITE_(?:OPENAI_KEY|CHATGPT_API_KEY)=/i, "").trim();
    apiKey = apiKey.replace(/^["']|["']$/g, "");

    if (!apiKey) {
      throw new Error(
        "Missing OpenAI API key. In crypto-project/.env set: VITE_OPENAI_KEY= then paste only your key (sk-...) with no quotes."
      );
    }

    const messages: OpenAiMessage[] = [
      {
        role: "system",
        content:
          "You are a concise crypto investment assistant. You only respond with BUY or DO NOT BUY plus a short explanation.",
      },
      {
        role: "user",
        content: [
          `Coin: ${marketData.name} (${marketData.symbol.toUpperCase()})`,
          `Current price (USD): ${marketData.current_price_usd}`,
          `Market cap (USD): ${marketData.market_cap_usd}`,
          `24h volume (USD): ${marketData.volume_24h_usd}`,
          `30d change (%): ${marketData.price_change_percentage_30d}`,
          `60d change (%): ${marketData.price_change_percentage_60d}`,
          `200d change (%): ${marketData.price_change_percentage_200d}`,
          "",
          "Based on this data, reply with:",
          "1) BUY or DO NOT BUY on the first line.",
          "2) A short paragraph (2-4 sentences) explaining the reasoning.",
          "3) In a separate line, do a `Fun Fact about this coin.`",
        ].join("\n"),
      },
    ];

    const response = await fetch(OPENAI_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages,
        temperature: 0.4,
      }),
    });

    if (!response.ok) {
      throw new Error("Failed to get recommendation from OpenAI.");
    }

    const json = (await response.json()) as OpenAiResponse;
    const content = json.choices[0]?.message?.content?.trim();

    if (!content) {
      throw new Error("OpenAI returned an empty response.");
    }

    return content;
  }
}

export const openAiService = new OpenAiService();
