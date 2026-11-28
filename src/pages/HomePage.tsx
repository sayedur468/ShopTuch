
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { demoProducts } from "../data/demoProducts";
import ProductCard from "../components/ProductCard";

const banners = [
  { image: "/assets/images/banners/hero-men.png", alt: "Premium Men's Fashion" },
  { image: "/assets/images/banners/hero-women.png", alt: "Premium Women's Fashion" },
  { image: "/assets/images/banners/hero-kids.png", alt: "Kids Fashion" },
];

const categories = [
  { name: "Men's Fashion", label: "Modern menswear", image: "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=900&q=85" },
  { name: "Women's Fashion", label: "A softer statement", image: "https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=900&q=85" },
  { name: "Baby Fashion", label: "Little everyday essentials", image: "https://images.unsplash.com/photo-1519689680058-324335c77eba?auto=format&fit=crop&w=900&q=85" },
  { name: "Bags & Accessories", label: "The finishing touch", image: "https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=900&q=85" },
];

export default function HomePage() {
  const [active, setActive] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActive((current) => (current + 1) % banners.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const featured = demoProducts.filter((p) => ["p01", "p06", "p10", "p14"].includes(p.id));
  const newArrivals = demoProducts.filter((p) => ["p08", "p12", "p16", "p20"].includes(p.id));

  return <>
    <section className="shoptuch-banner">
      <Link to="/shop" className="banner-link">
        <img
          src={banners[active].image}
          alt={banners[active].alt}
          className="banner-image"
        />
      </Link>

      <button className="banner-arrow banner-prev" onClick={() => setActive((active - 1 + banners.length) % banners.length)} aria-label="Previous banner">
        <ChevronLeft />
      </button>

      <button className="banner-arrow banner-next" onClick={() => setActive((active + 1) % banners.length)} aria-label="Next banner">
        <ChevronRight />
      </button>

      <div className="banner-dots">
        {banners.map((banner, index) => (
          <button
            key={banner.image}
            className={active === index ? "banner-dot active" : "banner-dot"}
            onClick={() => setActive(index)}
            aria-label={`Show banner ${index + 1}`}
          />
        ))}
      </div>
    </section>

    <section className="section intro">
      <p className="eyebrow">A MORE CONSIDERED WARDROBE</p>
      <h2>Pieces to keep.<br/><em>Styles to make your own.</em></h2>
      <p className="intro-copy">A curated destination for modern fashion, everyday essentials and considered details.</p>
      <Link className="text-link" to="/shop">Discover ShopTuch ↗</Link>
    </section>

    <section className="section category-section">
      <div className="section-heading">
        <div><p className="eyebrow">FIND YOUR POINT OF VIEW</p><h2>Shop by category</h2></div>
        <Link className="text-link" to="/shop">All categories ↗</Link>
      </div>
      <div className="category-grid">
        {categories.map((c) => (
          <Link className="category-tile" to={`/shop?category=${encodeURIComponent(c.name === "Bags & Accessories" ? "Bags" : c.name)}`} key={c.name}>
            <img src={c.image} alt={c.name} loading="lazy"/>
            <div><span>{c.label}</span><h3>{c.name}</h3><b>Explore ↗</b></div>
          </Link>
        ))}
      </div>
    </section>

    <section className="section">
      <div className="section-heading">
        <div><p className="eyebrow">THE SHOPTUCH SELECTION</p><h2>Featured pieces</h2></div>
        <Link className="text-link" to="/shop">View all ↗</Link>
      </div>
      <div className="product-grid">{featured.map((p) => <ProductCard key={p.id} product={p}/>)}</div>
    </section>

    <section className="editorial-strip">
      <div>
        <p className="eyebrow">THE EVERYDAY, ELEVATED</p>
        <h2>Less, but<br/><em>exceptional.</em></h2>
        <p>Build a wardrobe around pieces that feel as good as they look.</p>
        <Link className="button button-light" to="/shop">Find your essentials</Link>
      </div>
      <div className="editorial-image" role="img" aria-label="Minimal fashion editorial"/>
    </section>

    <section className="section">
      <div className="section-heading">
        <div><p className="eyebrow">JUST ARRIVED</p><h2>New arrivals</h2></div>
        <Link className="text-link" to="/shop">Discover more ↗</Link>
      </div>
      <div className="product-grid">{newArrivals.map((p) => <ProductCard key={p.id} product={p}/>)}</div>
    </section>

    <section className="service-band">
      <div><b>Considered selection</b><span>Pieces chosen with intention</span></div>
      <div><b>Secure shopping</b><span>A considered checkout experience</span></div>
      <div><b>Here to help</b><span>Support when you need it</span></div>
    </section>

    <style>{`
      .shoptuch-banner {
        position: relative;
        width: 100%;
        overflow: hidden;
        background: #171717;
      }
      .banner-link { display: block; line-height: 0; }
      .banner-image {
        display: block;
        width: 100%;
        height: auto;
        aspect-ratio: 2 / 1;
        object-fit: cover;
      }
      .banner-arrow {
        position: absolute;
        top: 50%;
        transform: translateY(-50%);
        border: 1px solid rgba(255,255,255,.65);
        background: rgba(0,0,0,.4);
        color: white;
        border-radius: 50%;
        width: 42px;
        height: 42px;
        display: grid;
        place-items: center;
        cursor: pointer;
      }
      .banner-prev { left: 18px; }
      .banner-next { right: 18px; }
      .banner-dots {
        position: absolute;
        bottom: 16px;
        left: 50%;
        transform: translateX(-50%);
        display: flex;
        gap: 9px;
      }
      .banner-dot {
        width: 9px;
        height: 9px;
        padding: 0;
        border: 0;
        border-radius: 50%;
        background: rgba(255,255,255,.55);
        cursor: pointer;
      }
      .banner-dot.active { background: #d7b46a; }
      @media(max-width: 600px) {
        .banner-image { aspect-ratio: 1.5 / 1; }
        .banner-arrow { width: 32px; height: 32px; }
        .banner-prev { left: 8px; }
        .banner-next { right: 8px; }
        .banner-dots { bottom: 9px; }
      }
    `}</style>
  </>;
}

