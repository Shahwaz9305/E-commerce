import { formatPrice } from "../lib/format";
import type { Product } from "../types";

// Soft tints for products without an image, picked by id so each card keeps its color
const tints = ["#E7E1D3", "#D9E4DD", "#E8D9D2", "#DCDFE8"];

interface Props {
  product: Product;
  onAdd?: (product: Product) => void;
}

export default function ProductCard({ product, onAdd }: Props) {
  const soldOut = product.stock === 0;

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
          style={{ background: tints[product.id % tints.length] }}
          aria-hidden="true"
        />
      )}

      <div className="flex flex-1 flex-col gap-1 p-4">
        <span className="text-[13px] text-muted">{product.category.name}</span>
        <h2 className="text-base font-semibold">{product.name}</h2>
        <p className="text-lg">{formatPrice(product.price)}</p>

        <p className="min-h-5 text-xs text-muted">
          {soldOut ? "Out of stock" : product.stock <= 5 ? `Only ${product.stock} left` : ""}
        </p>

        <button
          className="btn-primary mt-auto w-full"
          disabled={soldOut}
          onClick={() => onAdd?.(product)}
        >
          Add to cart
        </button>
      </div>
    </article>
  );
}