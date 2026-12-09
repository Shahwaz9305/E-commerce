import { createAsyncThunk, createSlice, isAnyOf } from "@reduxjs/toolkit";
import { api, getErrorMessage } from "../../api/http";
import { logout } from "../auth/authSlice";
import type { Cart, CartItem } from "../../types";

interface CartState {
  items: CartItem[];
  itemCount: number;
  subtotal: number;
  status: "idle" | "loading" | "ready";
  error: string | null;
  pendingIds: number[]; // product ids with a request in flight
}

const initialState: CartState = {
  items: [],
  itemCount: 0,
  subtotal: 0,
  status: "idle",
  error: null,
  pendingIds: [],
};

type Config = { rejectValue: string };

export const fetchCart = createAsyncThunk<Cart, void, Config>(
  "cart/fetch",
  async (_, { rejectWithValue }) => {
    try {
      return (await api.get<Cart>("/cart")).data;
    } catch (err) {
      return rejectWithValue(getErrorMessage(err));
    }
  }
);

export const addToCart = createAsyncThunk<
  Cart,
  { productId: number; quantity?: number },
  Config
>("cart/add", async ({ productId, quantity = 1 }, { rejectWithValue }) => {
  try {
    return (await api.post<Cart>("/cart/items", { productId, quantity })).data;
  } catch (err) {
    return rejectWithValue(getErrorMessage(err));
  }
});

export const setQuantity = createAsyncThunk<
  Cart,
  { productId: number; quantity: number },
  Config
>("cart/setQuantity", async ({ productId, quantity }, { rejectWithValue }) => {
  try {
    return (await api.patch<Cart>(`/cart/items/${productId}`, { quantity })).data;
  } catch (err) {
    return rejectWithValue(getErrorMessage(err));
  }
});

export const removeFromCart = createAsyncThunk<Cart, number, Config>(
  "cart/remove",
  async (productId, { rejectWithValue }) => {
    try {
      return (await api.delete<Cart>(`/cart/items/${productId}`)).data;
    } catch (err) {
      return rejectWithValue(getErrorMessage(err));
    }
  }
);

export const clearCart = createAsyncThunk<Cart, void, Config>(
  "cart/clear",
  async (_, { rejectWithValue }) => {
    try {
      return (await api.delete<Cart>("/cart")).data;
    } catch (err) {
      return rejectWithValue(getErrorMessage(err));
    }
  }
);

function startPending(state: CartState, id: number) {
  state.error = null;
  if (!state.pendingIds.includes(id)) state.pendingIds.push(id);
}
function endPending(state: CartState, id: number) {
  state.pendingIds = state.pendingIds.filter((x) => x !== id);
}

const cartSlice = createSlice({
  name: "cart",
  initialState,
  reducers: {
    clearCartError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // fetch
      .addCase(fetchCart.pending, (state) => {
        if (state.status === "idle") state.status = "loading";
      })
      .addCase(fetchCart.rejected, (state, action) => {
        state.status = "ready";
        state.error = action.payload ?? "Could not load your cart";
      })
      // add
      .addCase(addToCart.pending, (state, action) => startPending(state, action.meta.arg.productId))
      .addCase(addToCart.fulfilled, (state, action) => endPending(state, action.meta.arg.productId))
      .addCase(addToCart.rejected, (state, action) => {
        endPending(state, action.meta.arg.productId);
        state.error = action.payload ?? "Could not add the item";
      })
      // change quantity
      .addCase(setQuantity.pending, (state, action) => startPending(state, action.meta.arg.productId))
      .addCase(setQuantity.fulfilled, (state, action) => endPending(state, action.meta.arg.productId))
      .addCase(setQuantity.rejected, (state, action) => {
        endPending(state, action.meta.arg.productId);
        state.error = action.payload ?? "Could not update the quantity";
      })
      // remove
      .addCase(removeFromCart.pending, (state, action) => startPending(state, action.meta.arg))
      .addCase(removeFromCart.fulfilled, (state, action) => endPending(state, action.meta.arg))
      .addCase(removeFromCart.rejected, (state, action) => {
        endPending(state, action.meta.arg);
        state.error = action.payload ?? "Could not remove the item";
      })
      // clear
      .addCase(clearCart.rejected, (state, action) => {
        state.error = action.payload ?? "Could not clear the cart";
      })
      // logging out empties the local cart
      .addCase(logout.fulfilled, () => initialState)
      // every successful call returns the full cart, so each one just replaces it
      .addMatcher(
        isAnyOf(
          fetchCart.fulfilled,
          addToCart.fulfilled,
          setQuantity.fulfilled,
          removeFromCart.fulfilled,
          clearCart.fulfilled
        ),
        (state, action) => {
          state.items = action.payload.items;
          state.itemCount = action.payload.itemCount;
          state.subtotal = action.payload.subtotal;
          state.status = "ready";
        }
      );
  },
});

export const { clearCartError } = cartSlice.actions;
export default cartSlice.reducer;