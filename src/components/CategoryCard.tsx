import { Link } from "react-router-dom";
type Props = { name: string; image?: string; href?: string; description?: string };
export default function CategoryCard({ name, image, href = "/shop", description }: Props) {
  return <Link to={href} className="group relative block overflow-hidden bg-neutral-100">
    {image ? <img src={image} alt={name} loading="lazy" className="aspect-[4/5] w-full object-cover transition duration-700 group-hover:scale-105" /> : <div className="aspect-[4/5] w-full bg-gradient-to-br from-neutral-200 to-neutral-400" />}
    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-5 text-white"><h3 className="font-serif text-2xl">{name}</h3>{description && <p className="mt-1 text-sm text-white/80">{description}</p>}<span className="mt-3 inline-block text-xs uppercase tracking-widest">Explore</span></div>
  </Link>;
}
