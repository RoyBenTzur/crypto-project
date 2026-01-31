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

const MAX_POINTS = 300;
const FETCH_INTERVAL_MS = 1000;
let Y_TICKS = 6;
const X_LABEL_EVERY_SECONDS = 60;

function formatTime(ms: number): string {
  return new Date(ms).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

function formatUsd(n: number): string {
  if (!Number.isFinite(n)) return "";
  if (n >= 1000) return `$${Math.round(n).toLocaleString()}`;
  if (n >= 1) return `$${n.toFixed(2)}`;
  return `$${n.toFixed(4)}`;
}

function safeLog10(x: number): number {
  const v = x > 0 ? x : 1e-12;
  return Math.log10(v);
}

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
      .map((coin) => coin.symbol.toUpperCase())
      .slice(0, 5);
  }, [coins, selectedIds]);

  const symbolsKey = useMemo(() => selectedSymbols.join(","), [selectedSymbols]);

  useEffect(() => {
    if (selectedSymbols.length === 0) {
      setHistory({});
      return;
    }

    let isCancelled = false;
    let intervalId: number | undefined;

    async function fetchPricesOnce() {
      try {
        const isFirstLoad = selectedSymbols.some((s) => (history[s]?.length ?? 0) === 0);
        if (isFirstLoad) setIsLoading(true);

        setError(undefined);

        const prices = await cryptoCompareService.getUsdPrices(selectedSymbols);
        if (isCancelled) return;

        const now = Date.now();

        setHistory((previous) => {
          const updated: HistoryMap = { ...previous };

          for (const sym of selectedSymbols) {
            const key = sym.toUpperCase();
            const current = updated[key] ?? [];
            const lastPrice = current.length > 0 ? current[current.length - 1].price : 0;

            const raw =
              (prices as any)?.[key] ??
              (prices as any)?.[key.toLowerCase()] ??
              (prices as any)?.[key.toUpperCase()];

            const nextPrice = typeof raw === "number" && raw > 0 ? raw : lastPrice;

            const next = [...current, { time: now, price: nextPrice }];
            updated[key] = next.slice(-MAX_POINTS);
          }

          return updated;
        });
      } catch {
        if (!isCancelled) setError("Failed to load live prices.");
      } finally {
        if (!isCancelled) setIsLoading(false);
      }
    }

    void fetchPricesOnce();

    intervalId = window.setInterval(() => {
      void fetchPricesOnce();
    }, FETCH_INTERVAL_MS);

    return () => {
      isCancelled = true;
      if (intervalId !== undefined) window.clearInterval(intervalId);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [symbolsKey]);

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

  const paddingLeft = 90;
  const paddingRight = 28;
  const paddingTop = 32;
  const paddingBottom = 62;

  const orderedSymbols = selectedSymbols;

  const allPrices: number[] = [];
  for (const s of orderedSymbols) {
    const pts = history[s] ?? [];
    for (const p of pts) {
      if (Number.isFinite(p.price) && p.price > 0) allPrices.push(p.price);
    }
  }

  const hasAnyData = allPrices.length > 0;

  const usableWidth = chartWidth - paddingLeft - paddingRight;
  const usableHeight = chartHeight - paddingTop - paddingBottom;

  const minPrice = hasAnyData ? Math.min(...allPrices) : 1;
  const maxPrice = hasAnyData ? Math.max(...allPrices) : 10;

  const minLog = safeLog10(minPrice);
  const maxLog = safeLog10(maxPrice);

  function getX(index: number, total: number): number {
    if (total <= 1) return paddingLeft;
    return paddingLeft + (usableWidth * index) / (total - 1);
  }

  function getY(price: number): number {
    if (!Number.isFinite(price) || price <= 0) return paddingTop + usableHeight;
    const pLog = safeLog10(price);
    if (maxLog === minLog) return paddingTop + usableHeight / 2;
    const ratio = (pLog - minLog) / (maxLog - minLog);
    return paddingTop + (1 - ratio) * usableHeight;
  }

  const yTicks = Array.from({ length: Y_TICKS }, (_, i) => {
    if (Y_TICKS === 1) return minPrice;
    const logVal = minLog + (i * (maxLog - minLog)) / (Y_TICKS - 1);
    return Math.pow(10, logVal);
  });

  const xLabelEveryPoints = Math.max(1, Math.round((X_LABEL_EVERY_SECONDS * 1000) / FETCH_INTERVAL_MS));

  const baseSeries = history[orderedSymbols[0]] ?? [];
  const totalPoints = baseSeries.length;

  const xTickIndexes: number[] = [];
  if (totalPoints > 0) {
    for (let i = 0; i < totalPoints; i++) {
      if (i === 0 || i === totalPoints - 1 || i % xLabelEveryPoints === 0) {
        xTickIndexes.push(i);
      }
    }
  }

  return (
    <div className="reports-page">
      <h2>Live Price Reports (USD)</h2>

      {isLoading && <Loader />}
      {error && <p className="reports-error">{error}</p>}

      <div className="reports-chart-wrapper">
        <svg className="reports-chart" viewBox={`0 0 ${chartWidth} ${chartHeight}`}>
          <text
            x={paddingLeft / 2}
            y={paddingTop + usableHeight / 2}
            textAnchor="middle"
            className="reports-axis-label"
            transform={`rotate(-90, ${paddingLeft / 2}, ${paddingTop + usableHeight / 2})`}
          >
            Price (USD)
          </text>

          <text
            x={paddingLeft + usableWidth / 2}
            y={chartHeight - 18}
            textAnchor="middle"
            className="reports-axis-label"
          >
            Time
          </text>

          <line
            x1={paddingLeft}
            y1={paddingTop}
            x2={paddingLeft}
            y2={paddingTop + usableHeight}
            className="reports-axis"
          />
          <line
            x1={paddingLeft}
            y1={paddingTop + usableHeight}
            x2={paddingLeft + usableWidth}
            y2={paddingTop + usableHeight}
            className="reports-axis"
          />

          {yTicks.map((v, i) => {
            const y = getY(v);
            return (
              <g key={i}>
                <line
                  x1={paddingLeft}
                  y1={y}
                  x2={paddingLeft + usableWidth}
                  y2={y}
                  className="reports-grid"
                />
                <text x={paddingLeft - 10} y={y + 4} textAnchor="end" className="reports-tick">
                  {formatUsd(v)}
                </text>
              </g>
            );
          })}

          {xTickIndexes.map((idx) => {
            const t = baseSeries[idx]?.time;
            const x = getX(idx, totalPoints);
            return (
              <g key={idx}>
                <line
                  x1={x}
                  y1={paddingTop + usableHeight}
                  x2={x}
                  y2={paddingTop + usableHeight + 6}
                  className="reports-tick-line"
                />
                <text x={x} y={paddingTop + usableHeight + 24} textAnchor="middle" className="reports-tick">
                  {t ? formatTime(t) : ""}
                </text>
              </g>
            );
          })}

          {!hasAnyData && (
            <text
              x={paddingLeft + usableWidth / 2}
              y={paddingTop + usableHeight / 2}
              textAnchor="middle"
              className="reports-empty"
            >
              Waiting for live data...
            </text>
          )}

          {orderedSymbols.map((symbol, index) => {
            const key = symbol.toUpperCase();
            const points = history[key] ?? [];

            const pathData = points
              .map((point, pointIndex) => {
                const x = getX(pointIndex, points.length);
                const y = getY(point.price);
                const command = pointIndex === 0 ? "M" : "L";
                return `${command} ${x} ${y}`;
              })
              .join(" ");

            return (
              <g key={key}>
                <path d={pathData} className={`reports-line reports-line-${index}`} fill="none" />
                {points.length > 0 && (
                  <circle
                    cx={getX(points.length - 1, points.length)}
                    cy={getY(points[points.length - 1].price)}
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
            <span className={`reports-legend-color reports-line-${index}`} aria-hidden />
            <span className="reports-legend-label">{symbol.toUpperCase()}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
