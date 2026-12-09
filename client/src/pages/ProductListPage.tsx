import { useEffect, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import axios from "axios";
import { api, getErrorMessage } from "../api/http";
import { useAppDispatch, useAppSelector } from "../app/hooks";
import { addToCart, clearCartError } from "../features/cart/cartSlice";
import type { Category, Product, ProductList } from "../types";
import ProductCard from "../components/ProductCard";
import Pagination from "../components/Pagination";

const PAGE_SIZE = 12;

export default function ProductListPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const [params, setParams] = useSearchParams();

  const user = useAppSelector((state) => state.auth.user);
  const {
    items: cartItems,
    pendingIds,
    error: cartError,
  } = useAppSelector((state) => state.cart);

  const [categories, setCategories] = useState<Category[]>([]);
  const [data, setData] = useState<ProductList | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // The URL is the single source of truth for the filters
  const search = params.get("search") ?? "";
  const categoryId = params.get("categoryId") ?? "";
  const sort = params.get("sort") ?? "newest";
  const page = Math.max(1, Math.floor(Number(params.get("page"))) || 1);

  // The text box is local state, so typing is instant; the URL updates after a pause
  const [searchInput, setSearchInput] = useState(search);

  function handleAdd(product: Product) {
    if (!user) {
      // Send guests to log in, and bring them back here afterwards
      navigate("/login", { state: { from: location } });
      return;
    }
    dispatch(addToCart({ productId: product.id }));
  }

  function updateParams(changes: Record<string, string | null>) {
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      for (const [key, value] of Object.entries(changes)) {
        if (value) next.set(key, value);
        else next.delete(key);
      }
      // Any filter change goes back to page 1, unless this change IS the page
      if (!("page" in changes)) next.delete("page");
      return next;
    });
  }

  // Load categories once, for the dropdown
  useEffect(() => {
    api
      .get<Category[]>("/categories")
      .then((res) => setCategories(res.data))
      .catch(() => {
        // The filter just stays empty if this fails
      });
  }, []);

  // Debounce: update the URL 400 ms after the user stops typing
  useEffect(() => {
    if (searchInput.trim() === search) return;
    const timer = setTimeout(() => {
      updateParams({ search: searchInput.trim() || null });
    }, 400);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput]);

  // Keep the text box in sync when the URL changes (Back button, Clear filters)
  useEffect(() => {
    setSearchInput(search);
  }, [search]);

  // Fetch products whenever the URL filters change
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    api
      .get<ProductList>("/products", {
        params: {
          page,
          limit: PAGE_SIZE,
          sort,
          search: search || undefined,
          categoryId: categoryId || undefined,
        },
        signal: controller.signal,
      })
      .then((res) => {
        setData(res.data);
        setLoading(false);
      })
      .catch((err) => {
        if (axios.isCancel(err)) return; // a newer request replaced this one
        setError(getErrorMessage(err));
        setLoading(false);
      });

    return () => controller.abort();
  }, [page, search, categoryId, sort]);

  // Jump back to the top when the page changes
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [page]);

  const hasFilters = Boolean(search || categoryId);

  return (
    <div>
      <h1 className="text-3xl font-semibold tracking-tight">All products</h1>
      <p className="mt-1 mb-6 text-[15px] text-muted">
        {data ? `${data.total} product${data.total === 1 ? "" : "s"}` : "\u00A0"}
      </p>

      {/* Cart errors, such as "Only 5 in stock" */}
      {cartError && (
        <div
          role="alert"
          className="mb-5 flex items-center justify-between rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          <span>{cartError}</span>
          <button className="font-medium underline" onClick={() => dispatch(clearCartError())}>
            Dismiss
          </button>
        </div>
      )}

      {/* Filters */}
      <div className="mb-7 grid grid-cols-1 gap-3 sm:grid-cols-[2fr_1fr_1fr]">
        <input
          className="input"
          type="search"
          aria-label="Search products"
          placeholder="Search products"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
        />
        <select
          className="input"
          aria-label="Category"
          value={categoryId}
          onChange={(e) => updateParams({ categoryId: e.target.value || null })}
        >
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          className="input"
          aria-label="Sort"
          value={sort}
          onChange={(e) =>
            updateParams({ sort: e.target.value === "newest" ? null : e.target.value })
          }
        >
          <option value="newest">Newest</option>
          <option value="price_asc">Price: low to high</option>
          <option value="price_desc">Price: high to low</option>
        </select>
      </div>

      {/* Content */}
      {error ? (
        <div className="card p-8 text-center">
          <p className="mb-4 text-red-700">{error}</p>
          <button
            className="btn-outline"
            onClick={() => setParams((p) => new URLSearchParams(p))}
          >
            Try again
          </button>
        </div>
      ) : loading && !data ? (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i} className="card h-72 animate-pulse bg-line/40" />
          ))}
        </div>
      ) : data && data.items.length === 0 ? (
        <div className="card p-10 text-center">
          <p className="text-lg font-medium">No products found</p>
          <p className="mt-1 mb-5 text-muted">Try a different search or category.</p>
          {hasFilters && (
            <button className="btn-outline" onClick={() => setParams(new URLSearchParams())}>
              Clear filters
            </button>
          )}
        </div>
      ) : (
        data && (
          <>
            <div
              className={`grid grid-cols-2 gap-4 transition-opacity md:grid-cols-3 lg:grid-cols-4 ${
                loading ? "opacity-60" : ""
              }`}
            >
              {data.items.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  quantityInCart={
                    cartItems.find((item) => item.productId === product.id)?.quantity ?? 0
                  }
                  busy={pendingIds.includes(product.id)}
                  onAdd={handleAdd}
                />
              ))}
            </div>
            <Pagination
              page={data.page}
              totalPages={data.totalPages}
              onChange={(p) => updateParams({ page: String(p) })}
            />
          </>
        )
      )}
    </div>
  );
}