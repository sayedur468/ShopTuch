
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Minus, Plus, Heart, ShoppingBag, X, ArrowRight } from "lucide-react";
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
        <Link className="button button-dark" to="/shop">
          Continue shopping
        </Link>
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
  const price = Number(product.price);

  const handleAddToCart = () => {
    addToCart(product, "ONE", "ONE", quantity);
    setAdded(true);
  };

  return (
    <>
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
            <p className="product-price">${price.toFixed(2)} USD</p>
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
              Add to bag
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
              Size and colour selections are previews. Live product variants
              will be connected before launch.
            </p>
          </div>
        </div>
      </section>

      {added && (
        <div
          className="bag-popup-backdrop"
          onClick={() => setAdded(false)}
        >
          <div
            className="bag-popup"
            role="dialog"
            aria-modal="true"
            aria-label="Item added to bag"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="bag-popup-header">
              <div>
                <span className="bag-popup-kicker">SHOPTUCH</span>
                <h2>{quantity} {quantity === 1 ? "ITEM" : "ITEMS"} ADDED</h2>
              </div>
              <button
                type="button"
                className="bag-popup-close"
                onClick={() => setAdded(false)}
                aria-label="Close popup"
              >
                <X size={21} />
              </button>
            </div>

            <div className="bag-popup-product">
              {!imageError ? (
                <img
                  src={product.image}
                  alt={product.name}
                  onError={() => setImageError(true)}
                />
              ) : (
                <div className="bag-popup-image-fallback">SHOPTUCH</div>
              )}

              <div className="bag-popup-details">
                <h3>{product.name}</h3>
                <p>{color}{hasSize ? ` | ${size}` : ""}</p>
                <p>Quantity: {quantity}</p>
                <strong>${price.toFixed(2)} USD <small>each</small></strong>
                <p className="bag-popup-total">
                  Subtotal: ${(price * quantity).toFixed(2)} USD
                </p>
              </div>
            </div>

            <div className="bag-popup-actions">
              <Link
                to="/cart"
                className="bag-popup-checkout"
                onClick={() => setAdded(false)}
              >
                Review + Checkout <ArrowRight size={17} />
              </Link>

              <button
                type="button"
                className="bag-popup-continue"
                onClick={() => setAdded(false)}
              >
                Continue Shopping
              </button>
            </div>

            <p className="bag-popup-note">
              Thank you for shopping with ShopTuch.
            </p>
          </div>
        </div>
      )}

      <style>{`
        .bag-popup-backdrop {
          position: fixed;
          inset: 0;
          z-index: 9999;
          background: rgba(0, 0, 0, .58);
          display: flex;
          justify-content: center;
          align-items: center;
          padding: 18px;
          animation: bagFade .2s ease;
        }

        .bag-popup {
          width: 100%;
          max-width: 470px;
          background: #fff;
          color: #191816;
          padding: 30px;
          box-shadow: 0 20px 70px rgba(0,0,0,.22);
          animation: bagSlide .25s ease;
        }

        .bag-popup-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding-bottom: 22px;
          border-bottom: 1px solid #e9e6df;
        }

        .bag-popup-kicker {
          color: #a58a62;
          font-size: 10px;
          letter-spacing: 2px;
        }

        .bag-popup-header h2 {
          font-size: 19px;
          font-weight: 600;
          letter-spacing: 1.5px;
          margin: 8px 0 0;
        }

        .bag-popup-close {
          border: 0;
          background: transparent;
          color: #222;
          cursor: pointer;
          padding: 7px;
        }

        .bag-popup-product {
          display: flex;
          gap: 19px;
          padding: 25px 0;
        }

        .bag-popup-product > img,
        .bag-popup-image-fallback {
          width: 112px;
          height: 140px;
          object-fit: cover;
          background: #f1efe9;
          flex-shrink: 0;
        }

        .bag-popup-image-fallback {
          display: grid;
          place-items: center;
          font-size: 11px;
          letter-spacing: 2px;
        }

        .bag-popup-details h3 {
          font-size: 15px;
          font-weight: 500;
          line-height: 1.5;
          margin: 0 0 9px;
        }

        .bag-popup-details p {
          color: #77736c;
          font-size: 12px;
          margin: 5px 0;
        }

        .bag-popup-details strong {
          display: block;
          font-size: 15px;
          margin-top: 12px;
        }

        .bag-popup-details strong small {
          font-size: 11px;
          font-weight: 400;
          color: #777;
        }

        .bag-popup-details .bag-popup-total {
          color: #282620;
          font-weight: 600;
          margin-top: 9px;
        }

        .bag-popup-actions {
          display: grid;
          gap: 12px;
        }

        .bag-popup-checkout {
          min-height: 50px;
          background: #171715;
          color: white;
          text-decoration: none;
          display: flex;
          justify-content: center;
          align-items: center;
          gap: 12px;
          font-size: 12px;
          letter-spacing: 1px;
          text-transform: uppercase;
        }

        .bag-popup-checkout:hover {
          background: #343127;
        }

        .bag-popup-continue {
          min-height: 48px;
          border: 1px solid #c9c5bc;
          background: white;
          color: #24231f;
          cursor: pointer;
          font-size: 12px;
          letter-spacing: 1px;
          text-transform: uppercase;
        }

        .bag-popup-note {
          color: #99948a;
          text-align: center;
          font-size: 10px;
          margin: 19px 0 0;
        }

        @keyframes bagFade {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        @keyframes bagSlide {
          from { opacity: 0; transform: translateY(14px); }
          to { opacity: 1; transform: translateY(0); }
        }

        @media (max-width: 480px) {
          .bag-popup {
            padding: 23px 19px;
          }

          .bag-popup-product {
            gap: 14px;
          }

          .bag-popup-product > img,
          .bag-popup-image-fallback {
            width: 96px;
            height: 125px;
          }

          .bag-popup-details h3 {
            font-size: 13px;
          }
        }
      `}</style>
    </>
  );
}
