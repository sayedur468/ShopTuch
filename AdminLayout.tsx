import { Link, Outlet } from "react-router-dom";
export default function AdminLayout() {
  return <div className="min-h-screen bg-neutral-100 text-neutral-900">
    <header className="flex items-center justify-between bg-neutral-950 px-5 py-4 text-white"><Link to="/" className="font-serif text-xl">ShopTuch</Link><Link to="/" className="text-sm underline">View store</Link></header>
    <div className="mx-auto max-w-7xl p-4 md:p-8"><div className="mb-6"><p className="text-xs uppercase tracking-widest text-neutral-500">ShopTuch</p><h1 className="font-serif text-3xl">Store administration</h1></div><Outlet /></div>
  </div>;
}
