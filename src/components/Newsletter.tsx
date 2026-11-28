import { useState } from "react";
export default function Newsletter() {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  return <section className="bg-neutral-950 px-5 py-12 text-center text-white">
    <p className="text-xs uppercase tracking-[.25em] text-neutral-400">The ShopTuch Edit</p>
    <h2 className="mt-2 font-serif text-3xl">A little more style in your inbox.</h2>
    <p className="mx-auto mt-2 max-w-lg text-sm text-neutral-300">Sign up for collection updates and thoughtful offers.</p>
    <form onSubmit={(e) => { e.preventDefault(); if (email.trim()) setSubmitted(true); }} className="mx-auto mt-6 flex max-w-md gap-2">
      <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Your email address" className="min-w-0 flex-1 border border-white/30 bg-transparent px-4 py-3 text-sm outline-none" />
      <button className="bg-white px-5 text-sm font-medium text-black">Join</button>
    </form>
    {submitted && <p role="status" className="mt-3 text-sm">Thank you for subscribing.</p>}
  </section>;
}
