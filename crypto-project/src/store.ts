import { configureStore, createSlice, type PayloadAction } from "@reduxjs/toolkit";
import {
  useDispatch,
  useSelector,
  type TypedUseSelectorHook,
} from "react-redux";
import type { CoinModel } from "./Models/CoinModel";
import type { CoinDetailsModel } from "./Models/CoinDetailsModel";

// Local storage key for selected coins
const SELECTED_COINS_KEY = "selectedCoins";

function loadSelectedCoins(): string[] {
  try {
    const raw = localStorage.getItem(SELECTED_COINS_KEY);
    if (!raw) {
      return [];
    }

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }

    const ids = parsed.filter((x) => typeof x === "string");
    return ids.slice(0, 5);
  } catch {
    return [];
  }
}

function saveSelectedCoins(ids: string[]): void {
  try {
    const limited = ids.slice(0, 5);
    localStorage.setItem(SELECTED_COINS_KEY, JSON.stringify(limited));
  } catch {
    // Ignore persistence errors (for example, in private mode)
  }
}

// Coins slice
interface CoinsDetailsCacheEntry {
  data: CoinDetailsModel;
  fetchedAt: number;
}

interface CoinsState {
  items: CoinModel[];
  status: "idle" | "loading" | "succeeded" | "failed";
  error?: string;
  detailsCache: Record<string, CoinsDetailsCacheEntry>;
}

const initialCoinsState: CoinsState = {
  items: [],
  status: "idle",
  error: undefined,
  detailsCache: {},
};

const coinsSlice = createSlice({
  name: "coins",
  initialState: initialCoinsState,
  reducers: {
    setCoins(state, action: PayloadAction<CoinModel[]>) {
      state.items = action.payload;
    },
    setCoinsStatus(state, action: PayloadAction<CoinsState["status"]>) {
      state.status = action.payload;
    },
    setCoinsError(state, action: PayloadAction<string | undefined>) {
      state.error = action.payload;
    },
    upsertCoinDetails(
      state,
      action: PayloadAction<{ id: string; data: CoinDetailsModel; fetchedAt: number }>
    ) {
      const { id, data, fetchedAt } = action.payload;
      state.detailsCache[id] = { data, fetchedAt };
    },
  },
});

// Selected coins slice
interface SelectedCoinsState {
  ids: string[];
  dialogCoinId: string | null;
}

const initialSelectedCoinsState: SelectedCoinsState = {
  ids: loadSelectedCoins(),
  dialogCoinId: null,
};

const selectedCoinsSlice = createSlice({
  name: "selectedCoins",
  initialState: initialSelectedCoinsState,
  reducers: {
    toggleCoin(state, action: PayloadAction<string>) {
      const id = action.payload;
      if (state.ids.includes(id)) {
        state.ids = state.ids.filter((existingId) => existingId !== id);
        state.dialogCoinId = null;
      } else {
        if (state.ids.length < 5) {
          state.ids.push(id);
        } else {
          // Do not add the 6th coin yet; open the dialog instead
          state.dialogCoinId = id;
        }
      }
    },
    replaceCoin(
      state,
      action: PayloadAction<{ removeId: string; addId: string }>
    ) {
      const { removeId, addId } = action.payload;
      state.ids = state.ids.filter((existingId) => existingId !== removeId);
      if (!state.ids.includes(addId) && state.ids.length < 5) {
        state.ids.push(addId);
      }
      state.dialogCoinId = null;
    },
    cancelDialog(state) {
      state.dialogCoinId = null;
    },
  },
});

// UI slice
interface UiState {
  searchText: string;
}

const initialUiState: UiState = {
  searchText: "",
};

const uiSlice = createSlice({
  name: "ui",
  initialState: initialUiState,
  reducers: {
    setSearchText(state, action: PayloadAction<string>) {
      state.searchText = action.payload;
    },
  },
});

export const { setCoins, setCoinsStatus, setCoinsError, upsertCoinDetails } =
  coinsSlice.actions;
export const { toggleCoin, replaceCoin, cancelDialog } =
  selectedCoinsSlice.actions;
export const { setSearchText } = uiSlice.actions;

export const store = configureStore({
  reducer: {
    coins: coinsSlice.reducer,
    selectedCoins: selectedCoinsSlice.reducer,
    ui: uiSlice.reducer,
  },
});

store.subscribe(() => {
  const state = store.getState();
  saveSelectedCoins(state.selectedCoins.ids);
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

export const useAppDispatch: () => AppDispatch = () =>
  useDispatch<AppDispatch>();
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;

export class AppConfig {
  readonly maxSelectedCoins = 5;
}

export const appConfig = new AppConfig();
