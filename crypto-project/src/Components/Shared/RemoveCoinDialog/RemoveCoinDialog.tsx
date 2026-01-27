import "./RemoveCoinDialog.css";
import { useState } from "react";
import {
  replaceCoin,
  useAppDispatch,
  useAppSelector,
} from "../../../store";

interface RemoveCoinDialogProps {
  newCoinId: string;
  onClose: () => void;
}

export function RemoveCoinDialog(props: RemoveCoinDialogProps) {
  const { newCoinId, onClose } = props;
  const dispatch = useAppDispatch();
  const selectedIds = useAppSelector((state) => state.selectedCoins.ids);
  const coins = useAppSelector((state) => state.coins.items);

  const [selectedToRemove, setSelectedToRemove] = useState<string | null>(
    selectedIds[0] ?? null
  );

  if (selectedIds.length < 5) {
    return null;
  }

  function handleConfirm() {
    if (!selectedToRemove) {
      return;
    }

    dispatch(
      replaceCoin({
        removeId: selectedToRemove,
        addId: newCoinId,
      })
    );
    onClose();
  }

  function handleCancel() {
    onClose();
  }

  function getCoinLabel(id: string): string {
    const coin = coins.find((item) => item.id === id);
    if (!coin) {
      return id;
    }

    return `${coin.symbol.toUpperCase()} - ${coin.name}`;
  }

  return (
    <div className="remove-dialog-backdrop">
      <div className="remove-dialog">
        <h2>Maximum 5 coins selected</h2>
        <p>
          You are trying to select a new coin. Please choose one of the already
          selected coins to remove.
        </p>

        <div className="remove-dialog-list">
          {selectedIds.map((id) => (
            <label key={id} className="remove-dialog-option">
              <input
                type="radio"
                name="coin-to-remove"
                value={id}
                checked={selectedToRemove === id}
                onChange={() => setSelectedToRemove(id)}
              />
              <span>{getCoinLabel(id)}</span>
            </label>
          ))}
        </div>

        <div className="remove-dialog-actions">
          <button type="button" onClick={handleCancel}>
            Cancel
          </button>
          <button type="button" onClick={handleConfirm} className="primary">
            Confirm
          </button>
        </div>
      </div>
    </div>
  );
}
