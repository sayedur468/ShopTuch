
import { useState } from "react";
import { Heart } from "lucide-react";
import { Link } from "react-router-dom";
import type { DemoProduct } from "../data/demoProducts";
import { useShopStore } from "../stores/shopStore";

export default function ProductCard({
  product,
}: {
  product: DemoProduct;
}) {
  const saved = useShopStore((s) =>
    s.wishlist.includes(product.id)
  );

  const toggle = useShopStore((s) => s.toggleWishlist);

  const [imageError, setImageError] = useState(false);

  return (
    <article className="product-card product-card-v3">
      <div className="product-image-wrap">
        <Link
          to={`/product/${product.slug}`}
          aria-label={`View ${product.name}`}
        >
          {!imageError ? (
            <img
              src={product.image}
              alt={product.name}
              loading="lazy"
              decoding="async"
              onError={() => setImageError(true)}
            />
          ) : (
            <div
              className="product-image-fallback"
              role="img"
              aria-label={`${product.name} image unavailable`}
            >
              <span>SHOPTUCH</span>
            </div>
          )}
        </Link>

        <button
          type="button"
          className={`wish-button ${saved ? "is-saved" : ""}`}
          aria-label={
            saved
              ? `Remove ${product.name} from wishlist`
              : `Add ${product.name} to wishlist`
          }
          aria-pressed={saved}
          onClick={() => toggle(product.id)}
        >
          <Heart
            aria-hidden="true"
            fill={saved ? "currentColor" : "none"}
          />
        </button>

        {product.tag && (
          <span className="product-tag">{product.tag}</span>
        )}
      </div>

      <div className="product-card-info">
        <span>{product.category}</span>

        <Link to={`/product/${product.slug}`}>
          <h3>{product.name}</h3>
        </Link>

        <b>${Number(product.price).toFixed(2)} USD</b>
      </div>
    </article>
  );
}

