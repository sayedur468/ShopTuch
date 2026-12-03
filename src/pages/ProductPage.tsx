
import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  Minus,
  Plus,
  Heart,
  ShoppingBag,
  X,
  ArrowRight,
} from "lucide-react";
import { demoProducts } from "../data/demoProducts";
import type { DemoProduct } from "../data/demoProducts";
import type { Product } from "../types";
import { useProductStore } from "../stores/productStore";
import { useShopStore } from "../stores/shopStore";
import { supabase } from "../lib/supabase";

interface ProductVariant {
  id: string;
  product_id: string;
  sku: string;
  size: string | null;
  color: string | null;
  price_override: number | null;
  is_active: boolean;
  quantity: number;
}

interface ProductImage {
  id: string;
  url: string;
  alt: string | null;
  sort_order: number;
}

export default function ProductPage() {
  const { slug } = useParams();

  const products = useProductStore((state) => state.products);
  const loading = useProductStore((state) => state.loading);
  const fetchProducts = useProductStore((state) => state.fetchProducts);

  const addToCart = useShopStore((state) => state.addToCart);
  const wishlist = useShopStore((state) => state.wishlist);
  const toggleWishlist = useShopStore((state) => state.toggleWishlist);

  const [variants, setVariants] = useState<ProductVariant[]>([]);
  const [images, setImages] = useState<ProductImage[]>([]);
  const [selectedSize, setSelectedSize] = useState("");
  const [selectedColor, setSelectedColor] = useState("");
  const [selectedImage, setSelectedImage] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [variantLoading, setVariantLoading] = useState(false);
  const [variantError, setVariantError] = useState<string | null>(null);

  useEffect(() => {
    if (products.length === 0) {
      void fetchProducts();
    }
  }, [products.length, fetchProducts]);

  const databaseProduct = products.find(
    (item) => item.slug === slug
  );

  const demoProduct = demoProducts.find(
    (item) => item.slug === slug
  );

  const product = databaseProduct ?? demoProduct;

  useEffect(() => {
    setVariants([]);
    setImages([]);
    setSelectedSize("");
    setSelectedColor("");
    setSelectedImage("");
    setQuantity(1);
    setImageError(false);
    setVariantError(null);

    if (!databaseProduct || !supabase) return;

    let cancelled = false;

    const loadProductDetails = async () => {
      setVariantLoading(true);

      try {
        const [variantResult, imageResult] = await Promise.all([
          supabase
            .from("product_variants")
            .select(
              "id, product_id, sku, size, color, price_override, is_active, inventory(quantity)"
            )
            .eq("product_id", databaseProduct.id)
            .eq("is_active", true),

          supabase
            .from("product_images")
            .select("id, url, alt, sort_order")
            .eq("product_id", databaseProduct.id)
            .order("sort_order", { ascending: true }),
        ]);

        if (variantResult.error) throw variantResult.error;
        if (imageResult.error) throw imageResult.error;

        if (cancelled) return;

        const loadedVariants: ProductVariant[] = (
          variantResult.data ?? []
        ).map((item) => {
          const inventory = item.inventory;
          const stock = Array.isArray(inventory)
            ? inventory[0]?.quantity
            : inventory?.quantity;

          return {
            id: item.id,
            product_id: item.product_id,
            sku: item.sku,
            size: item.size,
            color: item.color,
            price_override: item.price_override,
            is_active: item.is_active,
            quantity: Number(stock ?? 0),
          };
        });

        const loadedImages = (imageResult.data ?? []) as ProductImage[];

        setVariants(loadedVariants);
        setImages(loadedImages);

        if (loadedVariants.length > 0) {
          setSelectedSize(loadedVariants[0].size ?? "One Size");
          setSelectedColor(loadedVariants[0].color ?? "Default");
        }

        if (loadedImages.length > 0) {
          setSelectedImage(loadedImages[0].url);
        } else {
          setSelectedImage(databaseProduct.image_url ?? "");
        }
      } catch (error) {
        if (!cancelled) {
          setVariantError(
            error instanceof Error
              ? error.message
              : "Unable to load product options."
          );
        }
      } finally {
        if (!cancelled) {
          setVariantLoading(false);
        }
      }
    };

    void loadProductDetails();

    return () => {
      cancelled = true;
    };
  }, [databaseProduct]);

  const sizes = useMemo(
    () =>
      Array.from(
        new Set(
          variants.map((variant) => variant.size ?? "One Size")
        )
      ),
    [variants]
  );

  const colors = useMemo(
    () =>
      Array.from(
        new Set(
          variants.map((variant) => variant.color ?? "Default")
        )
      ),
    [variants]
  );

  const selectedVariant = variants.find(
    (variant) =>
      (variant.size ?? "One Size") === selectedSize &&
      (variant.color ?? "Default") === selectedColor
  );

  if (!product && loading) {
    return (
      <section className="page-state">
        <p>Loading product...</p>
      </section>
    );
  }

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

  const isDatabaseProduct = "regular_price" in product;

  const category = isDatabaseProduct
    ? product.category?.name ?? "ShopTuch"
    : product.category;

  const name = product.name;
  const description = product.description ?? "";

  const price = isDatabaseProduct
    ? Number(
        selectedVariant?.price_override ??
          product.sale_price ??
          product.regular_price
      )
    : Number(product.price);

  const image = selectedImage ||
    (isDatabaseProduct ? product.image_url ?? "" : product.image);

  const isWishlisted = wishlist.includes(product.id);

  const hasVariants = isDatabaseProduct && variants.length > 0;
  const stock = selectedVariant?.quantity ?? 0;

  const canAddToCart = isDatabaseProduct
    ? hasVariants && Boolean(selectedVariant) && stock >= quantity
    : true;

  const handleAddToCart = () => {
    if (isDatabaseProduct) {
      if (!selectedVariant || stock < quantity) return;

      addToCart(
        product as Product,
        selectedSize,
        selectedColor,
        quantity,
        selectedVariant.id
      );
    } else {
      addToCart(
        product as DemoProduct,
        "ONE",
        "ONE",
        quantity
      );
    }

    setAdded(true);
  };

  return (
    <>
      <section className="section product-page">
        <div className="product-detail">
          <div className="product-gallery">
            {!imageError && image ? (
              <img
                src={image}
                alt={name}
                onError={() => setImageError(true)}
              />
            ) : (
              <div className="image-fallback">ShopTuch</div>
            )}

            {images.length > 1 && (
              <div className="product-thumbnails">
                {images.map((item) => (
                  <button
                    type="button"
                    key={item.id}
                    className={
                      selectedImage === item.url ? "selected" : ""
                    }
                    onClick={() => {
                      setSelectedImage(item.url);
                      setImageError(false);
                    }}
                    aria-label={`View ${item.alt || name}`}
                  >
                    <img
                      src={item.url}
                      alt={item.alt || name}
                      loading="lazy"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="product-info">
            <p className="eyebrow">{category}</p>
            <h1>{name}</h1>

            <p className="product-price">
              ${price.toFixed(2)} USD
            </p>

            {!isDatabaseProduct && product.tag && (
              <span className="product-tag">{product.tag}</span>
            )}

            <p className="product-description">{description}</p>

            {variantLoading && (
              <p className="muted">Loading product options...</p>
            )}

            {variantError && (
              <p className="muted" role="alert">
                {variantError}
              </p>
            )}

            {hasVariants && (
              <>
                {sizes.length > 1 || sizes[0] !== "One Size" ? (
                  <div className="product-option">
                    <label>Size: {selectedSize}</label>
                    <div className="option-list">
                      {sizes.map((item) => (
                        <button
                          type="button"
                          key={item}
                          className={
                            selectedSize === item ? "selected" : ""
                          }
                          onClick={() => {
                            setSelectedSize(item);
                            setQuantity(1);
                          }}
                        >
                          {item}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}

                {colors.length > 1 || colors[0] !== "Default" ? (
                  <div className="product-option">
                    <label>Colour: {selectedColor}</label>
                    <div className="option-list">
                      {colors.map((item) => (
                        <button
                          type="button"
                          key={item}
                          className={
                            selectedColor === item ? "selected" : ""
                          }
                          onClick={() => {
                            setSelectedColor(item);
                            setQuantity(1);
                          }}
                        >
                          {item}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}

                <p className="muted">
                  {selectedVariant
                    ? stock > 0
                      ? `${stock} in stock`
                      : "Out of stock"
                    : "This size and colour combination is unavailable."}
                </p>
              </>
            )}

            {isDatabaseProduct && !variantLoading && !hasVariants && (
              <p className="muted">
                No active product variants are available.
              </p>
            )}

            {!isDatabaseProduct && (
              <>
                <div className="product-option">
                  <label>Size: M</label>
                  <p className="muted">
                    Demo product options are not connected to live stock.
                  </p>
                </div>
              </>
            )}

            <div className="product-option">
              <label>Quantity</label>
              <div className="quantity-control">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  onClick={() =>
                    setQuantity((current) => Math.max(1, current - 1))
                  }
                >
                  <Minus size={14} />
                </button>

                <span>{quantity}</span>

                <button
                  type="button"
                  aria-label="Increase quantity"
                  disabled={
                    isDatabaseProduct && quantity >= stock
                  }
                  onClick={() =>
                    setQuantity((current) =>
                      Math.min(
                        isDatabaseProduct ? stock : 10,
                        current + 1
                      )
                    )
                  }
                >
                  <Plus size={14} />
                </button>
              </div>
            </div>

            <button
              type="button"
              className="button button-dark"
              onClick={handleAddToCart}
              disabled={!canAddToCart || variantLoading}
            >
              <ShoppingBag size={17} />
              {selectedVariant && stock === 0
                ? "Out of stock"
                : "Add to bag"}
            </button>

            <button
              type="button"
              className="wishlist-button"
              onClick={() => toggleWishlist(product.id)}
              aria-pressed={isWishlisted}
            >
              <Heart
                size={17}
                fill={isWishlisted ? "currentColor" : "none"}
              />
              {isWishlisted
                ? "Remove from wishlist"
                : "Add to wishlist"}
            </button>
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
              {!imageError && image ? (
                <img src={image} alt={name} />
              ) : (
                <div className="bag-popup-image-fallback">
                  SHOPTUCH
                </div>
              )}

              <div className="bag-popup-details">
                <h3>{name}</h3>

                <p>
                  {isDatabaseProduct
                    ? `${selectedColor} | ${selectedSize}`
                    : "Demo product"}
                </p>

                <p>Quantity: {quantity}</p>

                <strong>
                  ${price.toFixed(2)} USD <small>each</small>
                </strong>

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
