import { formatPrice, tintFor } from "../lib/format";
import type { Product } from "../types";

interface Props {
  product: Product;
  quantityInCart?: number;
  busy?: boolean;
  onAdd?: (product: Product) => void;
}

export default function ProductCard({ product, quantityInCart = 0, busy = false, onAdd }: Props) {
  const soldOut = product.stock === 0;
  const atLimit = quantityInCart >= product.stock; // nothing more can be added

  let note = "";
  if (soldOut) note = "Out of stock";
  else if (quantityInCart > 0) note = `${quantityInCart} in your cart`;
  else if (product.stock <= 5) note = `Only ${product.stock} left`;

  return (
    <article className="card flex flex-col overflow-hidden">
      {product.imageUrl ? (
        <img
          src={product.imageUrl}
          alt={product.name}
          loading="lazy"
          className="h-44 w-full object-cover"
        />
      ) : (
        <div
          className="h-44 w-full"
          style={{ background: tintFor(product.id) }}
          aria-hidden="true"
        />
      )}

      <div className="flex flex-1 flex-col gap-1 p-4">
        <span className="text-[13px] text-muted">{product.category.name}</span>
        <h2 className="text-base font-semibold">{product.name}</h2>
        <p className="text-lg">{formatPrice(product.price)}</p>

        <p className="min-h-5 text-xs text-muted">{note}</p>

        <button
          className="btn-primary mt-auto w-full"
          disabled={soldOut || atLimit || busy}
          onClick={() => onAdd?.(product)}
        >
          {busy ? "Adding..." : atLimit && !soldOut ? "Max in cart" : "Add to cart"}
        </button>
      </div>
    </article>
  );
}