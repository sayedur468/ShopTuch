import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { X, Search } from "lucide-react";

type SearchOverlayProps = { open?: boolean; onClose?: () => void };

export default function SearchOverlay({ open = false, onClose = () => {} }: SearchOverlayProps) {
  const [query, setQuery] = useState("");
  useEffect(() => {
    if (!open) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[100] bg-black/70 p-4" role="dialog" aria-modal="true" aria-label="Search">
      <div className="mx-auto mt-16 max-w-2xl rounded-xl bg-white p-5 text-neutral-900 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-serif text-2xl">Search ShopTuch</h2>
          <button onClick={onClose} aria-label="Close search" className="rounded-full p-2 hover:bg-neutral-100"><X /></button>
        </div>
        <form action="/shop" className="flex gap-2">
          <label className="flex flex-1 items-center gap-2 rounded-lg border px-3">
            <Search size={18} />
            <input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} name="q" placeholder="Search products..." className="w-full py-3 outline-none" />
          </label>
          <button className="rounded-lg bg-black px-5 text-white">Search</button>
        </form>
        {query && <Link onClick={onClose} to={`/shop?q=${encodeURIComponent(query)}`} className="mt-4 inline-block text-sm underline">View search results</Link>}
      </div>
    </div>
  );
}
