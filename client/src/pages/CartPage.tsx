import { Link } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "../app/hooks";
import {
  clearCart,
  clearCartError,
  removeFromCart,
  setQuantity,
} from "../features/cart/cartSlice";
import { formatPrice, tintFor } from "../lib/format";

const MAX_PER_ITEM = 99;

export default function CartPage() {
  const dispatch = useAppDispatch();
  const { items, itemCount, subtotal, status, error, pendingIds } = useAppSelector(
    (state) => state.cart
  );

  if (status !== "ready") {
    return <p className="py-10 text-center text-muted">Loading your cart...</p>;
  }

  if (items.length === 0) {
    return (
      <div className="card mx-auto max-w-md p-10 text-center">
        <h1 className="text-2xl font-semibold tracking-tight">Your cart is empty</h1>
        <p className="mt-1 mb-6 text-muted">Add something you like and it will show up here.</p>
        <Link to="/" className="btn-primary inline-block">
          Browse products
        </Link>
      </div>
    );
  }

  const hasUnavailable = items.some((item) => !item.inStock);

  return (
    <div>
      <div className="mb-5 flex items-end justify-between">
        <h1 className="text-3xl font-semibold tracking-tight">Your cart</h1>
        <button
          className="text-sm text-muted underline hover:text-ink"
          onClick={() => dispatch(clearCart())}
        >
          Clear cart
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-5 flex items-center justify-between rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          <span>{error}</span>
          <button className="font-medium underline" onClick={() => dispatch(clearCartError())}>
            Dismiss
          </button>
        </div>
      )}

      <div className="grid items-start gap-8 lg:grid-cols-[1fr_320px]">
        <ul className="space-y-3">
          {items.map((item) => {
            const busy = pendingIds.includes(item.productId);
            return (
              <li
                key={item.productId}
                className={`card flex flex-wrap items-center gap-4 p-4 ${busy ? "opacity-60" : ""}`}
              >
                {item.imageUrl ? (
                  <img
                    src={item.imageUrl}
                    alt=""
                    className="h-20 w-20 rounded-lg object-cover"
                  />
                ) : (
                  <div
                    className="h-20 w-20 rounded-lg"
                    style={{ background: tintFor(item.productId) }}
                    aria-hidden="true"
                  />
                )}

                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{item.name}</p>
                  <p className="text-sm text-muted">{formatPrice(item.price)} each</p>
                  {!item.inStock && (
                    <p className="mt-1 text-sm text-amber-800">
                      Not enough stock for this quantity. Reduce it to continue.
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    className="btn-outline w-11 px-0 text-lg"
                    aria-label={`Decrease quantity of ${item.name}`}
                    disabled={busy || item.quantity <= 1}
                    onClick={() =>
                      dispatch(setQuantity({ productId: item.productId, quantity: item.quantity - 1 }))
                    }
                  >
                    −
                  </button>
                  <span className="min-w-6 text-center" aria-live="polite">
                    {item.quantity}
                  </span>
                  <button
                    className="btn-outline w-11 px-0 text-lg"
                    aria-label={`Increase quantity of ${item.name}`}
                    disabled={busy || item.quantity >= MAX_PER_ITEM}
                    onClick={() =>
                      dispatch(setQuantity({ productId: item.productId, quantity: item.quantity + 1 }))
                    }
                  >
                    +
                  </button>
                </div>

                <p className="w-24 text-right font-semibold">{formatPrice(item.lineTotal)}</p>

                <button
                  className="min-h-11 text-sm text-muted underline hover:text-ink"
                  disabled={busy}
                  onClick={() => dispatch(removeFromCart(item.productId))}
                >
                  Remove
                </button>
              </li>
            );
          })}
        </ul>

        <aside className="card p-6 lg:sticky lg:top-6">
          <h2 className="mb-4 text-lg font-semibold">Order summary</h2>

          <div className="mb-2 flex justify-between text-[15px]">
            <span className="text-muted">Items ({itemCount})</span>
            <span>{formatPrice(subtotal)}</span>
          </div>
          <div className="mb-4 flex justify-between text-[15px]">
            <span className="text-muted">Shipping</span>
            <span className="text-muted">At checkout</span>
          </div>
          <div className="mb-5 flex justify-between border-t border-line pt-4 text-lg font-semibold">
            <span>Subtotal</span>
            <span>{formatPrice(subtotal)}</span>
          </div>

          <button
            className="btn-primary w-full"
            disabled={hasUnavailable}
            title="Checkout arrives in the next phase"
          >
            Checkout
          </button>
          {hasUnavailable && (
            <p className="mt-2 text-xs text-muted">Fix the highlighted items to continue.</p>
          )}
        </aside>
      </div>
    </div>
  );
}