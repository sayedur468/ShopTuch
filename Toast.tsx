import { useEffect } from "react";
type Props = { message?: string; open?: boolean; onClose?: () => void; type?: "success" | "error" | "info" };
export default function Toast({ message = "", open = false, onClose = () => {}, type = "info" }: Props) {
  useEffect(() => { if (!open) return; const timer = window.setTimeout(onClose, 3000); return () => window.clearTimeout(timer); }, [open, onClose]);
  if (!open || !message) return null;
  const tone = type === "success" ? "bg-emerald-700" : type === "error" ? "bg-red-700" : "bg-neutral-900";
  return <div role="status" className={`fixed right-4 top-4 z-[120] max-w-sm rounded-lg px-5 py-3 text-sm text-white shadow-xl ${tone}`}>{message}<button onClick={onClose} aria-label="Dismiss notification" className="ml-4 font-bold">×</button></div>;
}
