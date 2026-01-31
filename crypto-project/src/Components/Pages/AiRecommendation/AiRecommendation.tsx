import { useState } from "react";
import "./AiRecommendation.css";
import { useAppSelector } from "../../../store";
import { coinGeckoService } from "../../../Services/CoinGeckoService";
import { openAiService } from "../../../Services/OpenAiService";
import { Loader } from "../../Shared/Loader/Loader";
import { CoinCard } from "../../Shared/CoinCard/CoinCard";

interface RecommendationState {
  loading: boolean;
  text?: string;
  error?: string;
}

type RecommendationMap = Record<string, RecommendationState>;

function AiRecommendation() {
  const selectedIds = useAppSelector((state) => state.selectedCoins.ids);
  const coins = useAppSelector((state) => state.coins.items);

  const [recommendations, setRecommendations] = useState<RecommendationMap>({});

  const selectedCoins = selectedIds
    .map((id) => coins.find((coin) => coin.id === id))
    .filter((coin): coin is NonNullable<typeof coin> => !!coin);

  async function handleClick(coinId: string) {
    const current = recommendations[coinId];
    if (current && current.text && !current.error) {
      return;
    }

    setRecommendations((previous) => ({
      ...previous,
      [coinId]: { loading: true, text: undefined, error: undefined },
    }));

    try {
      const marketData = await coinGeckoService.getCoinMarketDataForAi(coinId);
      const text = await openAiService.getRecommendation(marketData);

      setRecommendations((previous) => ({
        ...previous,
        [coinId]: { loading: false, text, error: undefined },
      }));
    } catch (e) {
      const message = e instanceof Error ? e.message : "Failed to get recommendation.";
      setRecommendations((previous) => ({
        ...previous,
        [coinId]: { loading: false, text: undefined, error: message },
      }));
    }
  }

  if (selectedCoins.length === 0) {
    return (
      <div className="ai-page">
        <h2>AI Recommendation</h2>
        <p>Please select at least one coin on the Home page.</p>
      </div>
    );
  }

  return (
    <div className="ai-page">
      <h2>AI Recommendation</h2>
      <p>
        Choose a coin to get a simple BUY / DO NOT BUY suggestion with a short
        explanation.
      </p>

      <div className="ai-coins-list">
        {selectedCoins.map((coin) => {
          const state = recommendations[coin.id];

          return (
            <CoinCard
              key={coin.id}
              coin={coin}
              hideDefaultActions={true}
              rightContent={
                <button
                  type="button"
                  className="ai-coin-button"
                  onClick={() => handleClick(coin.id)}
                  disabled={state?.loading}
                >
                  {state?.loading ? "Getting Recommendation..." : "Get Recommendation"}
                </button>
              }
            />
          );
        })}
      </div>

      <div className="ai-results">
        {selectedCoins.map((coin) => {
          const state = recommendations[coin.id];
          if (!state) return null;

          return (
            <div key={coin.id} className="ai-coin-result">
              <div className="ai-coin-result-title">{coin.symbol.toUpperCase()}</div>
              {state.loading && <Loader />}
              {state.error && <p className="ai-error-text">{state.error}</p>}
              {state.text && !state.error && <pre className="ai-result-text">{state.text}</pre>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default AiRecommendation;
