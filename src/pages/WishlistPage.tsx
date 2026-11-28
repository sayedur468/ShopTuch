import { Link } from "react-router-dom";
import { demoProducts } from "../data/demoProducts";
import { useShopStore } from "../stores/shopStore";
import ProductCard from "../components/ProductCard";
export default function WishlistPage() {
  const ids = useShopStore((s) => s.wishlist); const products = demoProducts.filter((p) => ids.includes(p.id));
  return <section className="section shop-page wishlist-page"><p className="eyebrow">YOUR PERSONAL EDIT</p><h1>Wishlist <span>({products.length})</span></h1>{products.length ? <div className="product-grid">{products.map((p) => <ProductCard key={p.id} product={p}/>)}</div> : <div className="page-state inline-empty"><h2>Nothing saved just yet.</h2><p className="muted">Tap the heart on a product to keep it here for later.</p><Link className="button button-dark" to="/shop">Explore the collection</Link></div>}</section>;
}
