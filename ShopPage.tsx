import { Link, useSearchParams } from "react-router-dom";
import { demoProducts } from "../data/demoProducts";
import ProductCard from "../components/ProductCard";
export default function ShopPage() {
  const [params, setParams] = useSearchParams(); const category = params.get("category") ?? "All";
  const categories = ["Men's Fashion", "Women's Fashion", "Baby Fashion", "Bags", "Shoes", "Accessories"];
  const products = category === "All" ? demoProducts : demoProducts.filter((p) => p.category === category);
  return <section className="section shop-page"><p className="eyebrow">SHOP THE COLLECTION</p><h1>Modern essentials</h1><div className="shop-intro-row"><p className="muted">Explore the ShopTuch edit: considered pieces for every day and every occasion.</p><Link className="text-link" to="/wishlist">View your wishlist ↗</Link></div><div className="filter-row"><label>Category <select value={category} onChange={(e) => setParams(e.target.value === "All" ? {} : { category: e.target.value })}><option>All</option>{categories.map((c) => <option key={c}>{c}</option>)}</select></label><span>{products.length} pieces</span></div>{products.length ? <div className="product-grid">{products.map((p) => <ProductCard key={p.id} product={p}/>)}</div> : <div className="page-state"><h2>No pieces in this category yet.</h2><Link className="button button-dark" to="/shop">View all pieces</Link></div>}</section>;
}
