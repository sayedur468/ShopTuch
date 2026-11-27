
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Minus, Plus, Heart, ShoppingBag } from "lucide-react";
import { demoProducts } from "../data/demoProducts";
import { useShopStore } from "../stores/shopStore";

export default function ProductPage() {
  const { slug } = useParams();
  const product = demoProducts.find((item) => item.slug === slug);
  const addToCart = useShopStore((s) => s.addToCart);
  const wishlist = useShopStore((s) => s.wishlist);
  const toggleWishlist = useShopStore((s) => s.toggleWishlist);

  const [size, setSize] = useState("M");
  const [color, setColor] = useState("Black");
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [imageError, setImageError] = useState(false);

  if (!product) {
    return (
      <section className="page-state">
        <h1>Product not found</h1>
        <Link className="button button-dark" to="/shop">Continue shopping</Link>
      </section>
    );
  }

  const category = product.category.toLowerCase();
  const isBaby = category.includes("baby");
  const isShoes = category.includes("shoes");
  const hasSize = isBaby || isShoes || category.includes("fashion");

  const sizes = isBaby
    ? ["0-3M", "3-6M", "6-12M", "12-18M"]
    : isShoes
      ? ["36", "37", "38", "39", "40", "41", "42", "43", "44"]
      : ["XS", "S", "M", "L", "XL", "XXL"];

  const colors = ["Black", "Ivory", "Stone"];
  const isWishlisted = wishlist.includes(product.id);

  const handleAddToCart = () => {
    // Database currently has only one variant per product: SKU-ONE.
    // Size and color are temporary display selections, not real variants.
    addToCart(product, "ONE", "ONE", quantity);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1800);
  };

  return (
    <section className="section product-page">
      <div className="product-detail">
        <div className="product-gallery">
          {!imageError ? (
            <img
              src={product.image}
              alt={product.name}
              onError={() => setImageError(true)}
            />
          ) : (
            <div className="image-fallback">ShopTuch</div>
          )}
        </div>

        <div className="product-info">
          <p className="eyebrow">{product.category}</p>
          <h1>{product.name}</h1>
          <p className="product-price">${product.price.toFixed(2)} USD</p>
          {product.tag && <span className="product-tag">{product.tag}</span>}

          <p className="product-description">{product.description}</p>

          {hasSize && (
            <div className="product-option">
              <label>Size: {size}</label>
              <div className="option-list">
                {sizes.map((item) => (
                  <button
                    type="button"
                    key={item}
                    className={size === item ? "selected" : ""}
                    onClick={() => setSize(item)}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="product-option">
            <label>Colour: {color}</label>
            <div className="option-list">
              {colors.map((item) => (
                <button
                  type="button"
                  key={item}
                  className={color === item ? "selected" : ""}
                  onClick={() => setColor(item)}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <div className="product-option">
            <label>Quantity</label>
            <div className="quantity-control">
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              >
                <Minus size={14} />
              </button>
              <span>{quantity}</span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() => setQuantity((q) => Math.min(10, q + 1))}
              >
                <Plus size={14} />
              </button>
            </div>
          </div>

          <button
            type="button"
            className="button button-dark"
            onClick={handleAddToCart}
          >
            <ShoppingBag size={17} />
            {added ? "Added to bag" : "Add to bag"}
          </button>

          <button
            type="button"
            className="wishlist-button"
            onClick={() => toggleWishlist(product.id)}
            aria-pressed={isWishlisted}
          >
            <Heart size={17} fill={isWishlisted ? "currentColor" : "none"} />
            {isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
          </button>

          <p className="muted">
            Size and colour selections are previews. Live product variants will
            be connected before launch.
          </p>
        </div>
      </div>
    </section>
  );
}

