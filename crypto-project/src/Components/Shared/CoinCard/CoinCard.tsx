import "./CoinCard.css";
import { useEffect, useState } from "react";
import type { CoinModel } from "../../../Models/CoinModel";
import {
  cancelDialog,
  toggleCoin,
  upsertCoinDetails,
  useAppDispatch,
  useAppSelector,
} from "../../../store";
import { coinGeckoService } from "../../../Services/CoinGeckoService";
import { RemoveCoinDialog } from "../RemoveCoinDialog/RemoveCoinDialog";

interface CoinCardProps {
  coin: CoinModel;
  rightContent?: React.ReactNode;
  hideDefaultActions?: boolean;
}

const TWO_MINUTES = 2 * 60 * 1000;

export function CoinCard(props: CoinCardProps) {
  const { coin, rightContent, hideDefaultActions } = props;

  const dispatch = useAppDispatch();
  const selectedIds = useAppSelector((state) => state.selectedCoins.ids);
  const dialogCoinId = useAppSelector((state) => state.selectedCoins.dialogCoinId);
  const detailsEntry = useAppSelector((state) => state.coins.detailsCache[coin.id]);

  const [isOpen, setIsOpen] = useState(false);
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);
  const [detailsError, setDetailsError] = useState<string | undefined>(undefined);

  const isSelected = selectedIds.includes(coin.id);
  const shouldShowDialog = dialogCoinId === coin.id;

  useEffect(() => {
    if (!isOpen) return;

    const now = Date.now();
    const isCachedAndFresh =
      detailsEntry && now - detailsEntry.fetchedAt < TWO_MINUTES;

    if (isCachedAndFresh) return;

    async function loadDetails() {
      try {
        setIsLoadingDetails(true);
        setDetailsError(undefined);

        const data = await coinGeckoService.getCoinDetails(coin.id);
        dispatch(
          upsertCoinDetails({
            id: coin.id,
            data,
            fetchedAt: Date.now(),
          })
        );
      } catch {
        setDetailsError("Failed to load coin details.");
      } finally {
        setIsLoadingDetails(false);
      }
    }

    void loadDetails();
  }, [coin.id, detailsEntry, dispatch, isOpen]);

  function handleToggleMoreInfo() {
    setIsOpen((previous) => !previous);
  }

  function handleToggleSelected() {
    dispatch(toggleCoin(coin.id));
  }

  function handleCloseDialog() {
    dispatch(cancelDialog());
  }

  const usd = detailsEntry?.data.market_data?.current_price?.usd ?? undefined;
  const eur = detailsEntry?.data.market_data?.current_price?.eur ?? undefined;
  const ils = detailsEntry?.data.market_data?.current_price?.ils ?? undefined;

  return (
    <div className="coin-card">
      <div className="coin-card-header">
        <div className="coin-main">
          <img
            src={coin.image}
            alt={coin.name}
            className="coin-image"
            loading="lazy"
          />
          <div className="coin-text">
            <div className="coin-symbol">{coin.symbol.toUpperCase()}</div>
            <div className="coin-name">{coin.name}</div>
          </div>
        </div>

        <div className="coin-actions">
          {hideDefaultActions ? (
            rightContent ?? null
          ) : (
            <>
              <button
                type="button"
                className="coin-more-info-button"
                onClick={handleToggleMoreInfo}
              >
                {isOpen ? "Hide Info" : "More Info"}
              </button>

              <label className="coin-switch">
                <input
                  type="checkbox"
                  checked={isSelected}
                  onChange={handleToggleSelected}
                />
                <span className="coin-switch-slider" />
              </label>
            </>
          )}
        </div>
      </div>

      {!hideDefaultActions && isOpen && (
        <div className="coin-details">
          {isLoadingDetails && <p>Loading details...</p>}
          {detailsError && <p className="coin-details-error">{detailsError}</p>}

          {!isLoadingDetails && !detailsError && (
            <div className="coin-prices">
              <p>
                <strong>USD:</strong>{" "}
                {usd !== undefined ? `$${usd.toFixed(4)}` : "N/A"}
              </p>
              <p>
                <strong>EUR:</strong>{" "}
                {eur !== undefined ? `€${eur.toFixed(4)}` : "N/A"}
              </p>
              <p>
                <strong>ILS:</strong>{" "}
                {ils !== undefined ? `₪${ils.toFixed(4)}` : "N/A"}
              </p>
            </div>
          )}
        </div>
      )}

      {shouldShowDialog && (
        <RemoveCoinDialog newCoinId={coin.id} onClose={handleCloseDialog} />
      )}
    </div>
  );
}
