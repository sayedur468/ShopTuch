
import { useEffect, useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import type { DemoProduct } from "../data/demoProducts";
import ProductCard from "../components/ProductCard";
import { useProductStore } from "../stores/productStore";

export default function ShopPage() {
  const [params, setParams] = useSearchParams();
  const category = params.get("category") ?? "All";

  const products = useProductStore((state) => state.products);
  const loading = useProductStore((state) => state.loading);
  const error = useProductStore((state) => state.error);
  const fetchProducts = useProductStore((state) => state.fetchProducts);

  useEffect(() => {
    void fetchProducts();
  }, [fetchProducts]);

  const categories = useMemo(
    () =>
      Array.from(
        new Set(
          products
            .map((product) => product.category?.name)
            .filter((name): name is string => Boolean(name))
        )
      ).sort(),
    [products]
  );

  const displayProducts = useMemo<DemoProduct[]>(() => {
    return products
      .filter(
        (product) =>
          category === "All" ||
          product.category?.name === category
      )
      .map((product) => ({
        id: product.id,
        name: product.name,
        slug: product.slug,
        category: product.category?.name ?? "Uncategorized",
        price: Number(
          product.sale_price ?? product.regular_price
        ),
        sku: product.sku,
        image: product.image_url ?? "",
        description: product.description ?? "",
        tag: product.is_best_seller
          ? "Bestseller"
          : product.is_new
            ? "New"
            : undefined,
      }));
  }, [products, category]);

  const handleCategoryChange = (value: string) => {
    setParams(value === "All" ? {} : { category: value });
  };

  return (
    <section className="section shop-page">
      <p className="eyebrow">SHOP THE COLLECTION</p>

      <h1>Modern essentials</h1>

      <div className="shop-intro-row">
        <p className="muted">
          Explore the ShopTuch edit: considered pieces for
          every day and every occasion.
        </p>

        <Link className="text-link" to="/wishlist">
          View your wishlist ↗
        </Link>
      </div>

      <div className="filter-row">
        <label>
          Category{" "}
          <select
            value={category}
            onChange={(event) =>
              handleCategoryChange(event.target.value)
            }
          >
            <option value="All">All</option>

            {categories.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </label>

        <span>
          {loading
            ? "Loading pieces..."
            : `${displayProducts.length} pieces`}
        </span>
      </div>

      {loading && products.length === 0 ? (
        <div className="page-state" aria-live="polite">
          <p>Loading the collection...</p>
        </div>
      ) : error ? (
        <div className="page-state" role="alert">
          <h2>Unable to load products</h2>
          <p>{error}</p>
          <button
            type="button"
            className="button button-dark"
            onClick={() => void fetchProducts()}
          >
            Try again
          </button>
        </div>
      ) : displayProducts.length > 0 ? (
        <div className="product-grid">
          {displayProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
            />
          ))}
        </div>
      ) : (
        <div className="page-state">
          <h2>
            {products.length === 0
              ? "No products available yet."
              : "No pieces in this category yet."}
          </h2>

          <Link className="button button-dark" to="/shop">
            View all pieces
          </Link>
        </div>
      )}
    </section>
  );
}
