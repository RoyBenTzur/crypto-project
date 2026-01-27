import { useEffect, useMemo, useState } from "react";
import "./Reports.css";
import { useAppSelector } from "../../../store";
import { cryptoCompareService } from "../../../Services/CryptoCompareService";
import { Loader } from "../../Shared/Loader/Loader";

interface PricePoint {
  time: number;
  price: number;
}

type HistoryMap = Record<string, PricePoint[]>;

const MAX_POINTS = 120;

export default function Reports() {
  const selectedIds = useAppSelector((state) => state.selectedCoins.ids);
  const coins = useAppSelector((state) => state.coins.items);
  const [history, setHistory] = useState<HistoryMap>({});
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | undefined>(undefined);

  const selectedSymbols = useMemo(() => {
    return selectedIds
      .map((id) => coins.find((coin) => coin.id === id))
      .filter((coin): coin is NonNullable<typeof coin> => !!coin)
      .map((coin) => coin.symbol.toUpperCase());
  }, [coins, selectedIds]);

  useEffect(() => {
    if (selectedSymbols.length === 0) {
      setHistory({});
      return;
    }

    let isCancelled = false;
    let intervalId: number | undefined;

    async function fetchPricesOnce() {
      try {
        setIsLoading(true);
        setError(undefined);

        const prices = await cryptoCompareService.getUsdPrices(selectedSymbols);
        if (isCancelled) {
          return;
        }

        const now = Date.now();

        setHistory((previous) => {
          const updated: HistoryMap = { ...previous };

          Object.keys(prices).forEach((symbol) => {
            const price = prices[symbol];
            const current = updated[symbol] ?? [];
            const next = [...current, { time: now, price }];
            updated[symbol] = next.slice(-MAX_POINTS);
          });

          return updated;
        });
      } catch (e) {
        if (!isCancelled) {
          setError("Failed to load live prices.");
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    }

    void fetchPricesOnce();

    intervalId = window.setInterval(() => {
      void fetchPricesOnce();
    }, 1000);

    return () => {
      isCancelled = true;
      if (intervalId !== undefined) {
        window.clearInterval(intervalId);
      }
    };
  }, [selectedSymbols]);

  if (selectedSymbols.length === 0) {
    return (
      <div className="reports-page">
        <h2>Reports</h2>
        <p>Please select up to five coins on the Home page to see live data.</p>
      </div>
    );
  }

  const chartWidth = 1100;
  const chartHeight = 520;
  const padding = 48;

  // Use selection order so legend color matches line color (green=1st, blue=2nd, etc.)
  const orderedSymbols = selectedSymbols.filter(
    (s) => (history[s]?.length ?? 0) > 0
  );

  // Normalize each coin's line to its own min–max so all lines are visible
  // (avoids USDT/BNB/ETH squashed at bottom when BTC is ~97k)
  function getYForSeries(price: number, points: PricePoint[]): number {
    if (points.length === 0) return chartHeight / 2;
    const seriesPrices = points.map((p) => p.price);
    const lo = Math.min(...seriesPrices);
    const hi = Math.max(...seriesPrices);
    if (hi === lo) return chartHeight / 2;
    const usableHeight = chartHeight - padding * 2;
    const ratio = (price - lo) / (hi - lo);
    return chartHeight - padding - ratio * usableHeight;
  }

  function getX(index: number, total: number): number {
    if (total <= 1) {
      return padding;
    }
    const usableWidth = chartWidth - padding * 2;
    return padding + (usableWidth * index) / (total - 1);
  }

  return (
    <div className="reports-page">
      <h2>Live Price Reports (USD)</h2>

      {isLoading && <Loader />}
      {error && <p className="reports-error">{error}</p>}

      <div className="reports-chart-wrapper">
        <svg
          className="reports-chart"
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
        >
          {/* Y-axis label */}
          <text
            x={padding / 2}
            y={chartHeight / 2}
            textAnchor="middle"
            className="reports-axis-label"
            transform={`rotate(-90, ${padding / 2}, ${chartHeight / 2})`}
          >
            Price ($)
          </text>
          {/* X-axis label */}
          <text
            x={chartWidth / 2}
            y={chartHeight - padding / 3}
            textAnchor="middle"
            className="reports-axis-label"
          >
            Live time
          </text>
          {/* Axes */}
          <line
            x1={padding}
            y1={padding}
            x2={padding}
            y2={chartHeight - padding}
            className="reports-axis"
          />
          <line
            x1={padding}
            y1={chartHeight - padding}
            x2={chartWidth - padding}
            y2={chartHeight - padding}
            className="reports-axis"
          />

          {orderedSymbols.map((symbol, index) => {
            const points = history[symbol] ?? [];

            const pathData = points
              .map((point, pointIndex) => {
                const x = getX(pointIndex, points.length);
                const y = getYForSeries(point.price, points);
                const command = pointIndex === 0 ? "M" : "L";
                return `${command} ${x} ${y}`;
              })
              .join(" ");

            return (
              <g key={symbol}>
                <path
                  d={pathData}
                  className={`reports-line reports-line-${index}`}
                  fill="none"
                />
                {/* Last point dot */}
                {points.length > 0 && (
                  <circle
                    cx={getX(points.length - 1, points.length)}
                    cy={getYForSeries(points[points.length - 1].price, points)}
                    r={4}
                    className="reports-point"
                  />
                )}
              </g>
            );
          })}
        </svg>
      </div>

      <div className="reports-legend" aria-label="Which color is which coin">
        <span className="reports-legend-title">Coin:</span>
        {orderedSymbols.map((symbol, index) => (
          <div key={symbol} className="reports-legend-item">
            <span
              className={`reports-legend-color reports-line-${index}`}
              aria-hidden
            />
            <span className="reports-legend-label">{symbol}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
