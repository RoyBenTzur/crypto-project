import { useEffect } from "react";
import "./Home.css";
import { ParallaxHeader } from "../../Layout/ParallaxHeader/ParallaxHeader";
import { CoinCard } from "../../Shared/CoinCard/CoinCard";
import { Loader } from "../../Shared/Loader/Loader";
import {
  setCoins,
  setCoinsError,
  setCoinsStatus,
  useAppDispatch,
  useAppSelector,
} from "../../../store";
import { coinGeckoService } from "../../../Services/CoinGeckoService";

function Home() {
  const dispatch = useAppDispatch();
  const coins = useAppSelector((state) => state.coins.items);
  const status = useAppSelector((state) => state.coins.status);
  const error = useAppSelector((state) => state.coins.error);
  const searchText = useAppSelector((state) => state.ui.searchText);

  const coinsList = Array.isArray(coins) ? coins : [];

  useEffect(() => {
    if (status !== "idle") {
      return;
    }

    async function loadCoins() {
      try {
        dispatch(setCoinsStatus("loading"));
        const data = await coinGeckoService.getMarkets();
        dispatch(setCoins(Array.isArray(data) ? data : []));
        dispatch(setCoinsStatus("succeeded"));
        dispatch(setCoinsError(undefined));
      } catch (e) {
        dispatch(setCoinsStatus("failed"));
        dispatch(setCoinsError("Failed to load coins list."));
      }
    }

    if (coinsList.length === 0) {
      void loadCoins();
    }
  }, [coinsList.length, dispatch, status]);

  const normalizedSearch = (searchText ?? "").trim().toLowerCase();

  const filteredCoins =
    normalizedSearch === ""
      ? coinsList
      : coinsList.filter((coin) => {
          const name = (coin.name ?? "").toLowerCase();
          const symbol = (coin.symbol ?? "").toLowerCase();
          return (
            name.includes(normalizedSearch) || symbol.includes(normalizedSearch)
          );
        });

  return (
    <div className="home-page">
      <ParallaxHeader />

      <section className="home-content">
        {status === "loading" && <Loader />}

        {status === "failed" && (
          <p className="home-error">{error ?? "Something went wrong."}</p>
        )}

        {status !== "loading" && filteredCoins.length === 0 && (
          <p className="home-empty">No coins match your search.</p>
        )}

        <div className="home-coins-grid">
          {filteredCoins.map((coin) => (
            <CoinCard key={coin.id} coin={coin} />
          ))}
        </div>
      </section>
    </div>
  );
}

export default Home;
