
import { Link } from "react-router-dom";
import { X, ShoppingBag } from "lucide-react";
import { useShopStore, cartKey } from "../stores/shopStore";

type Props = {
  open?: boolean;
  onClose?: () => void;
};

export default function CartDrawer({ open = false, onClose = () => {} }: Props) {
  const cart = useShopStore((s) => s.cart);
  const removeFromCart = useShopStore((s) => s.removeFromCart);

  const total = cart.reduce(
    (sum, line) => sum + line.product.price * line.quantity,
    0
  );

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] bg-black/50"
      onClick={onClose}
    >
      <aside
        className="ml-auto flex h-full w-full max-w-md flex-col bg-white p-5 text-neutral-900"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-center justify-between border-b pb-4">
          <h2 className="font-serif text-2xl">Your Bag</h2>
          <button onClick={onClose} aria-label="Close cart">
            <X />
          </button>
        </header>

        <div className="flex-1 overflow-auto py-4">
          {cart.length === 0 ? (
            <div className="py-12 text-center">
              <ShoppingBag className="mx-auto mb-3" />
              <p>Your bag is empty.</p>
              <Link onClick={onClose} to="/shop" className="mt-4 inline-block underline">
                Explore collection
              </Link>
            </div>
          ) : (
            cart.map((line) => (
              <div key={cartKey(line)} className="flex gap-3 border-b py-3">
                <img
                  src={line.product.image}
                  alt={line.product.name}
                  className="h-20 w-16 rounded object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{line.product.name}</p>
                  <p className="text-sm text-neutral-500">
                    {line.size} / {line.color}
                  </p>
                  <p className="text-sm text-neutral-500">
                    Qty: {line.quantity}
                  </p>
                  <p>${(line.product.price * line.quantity).toFixed(2)}</p>
                </div>
                <button
                  onClick={() => removeFromCart(cartKey(line))}
                  className="text-sm underline"
                >
                  Remove
                </button>
              </div>
            ))
          )}
        </div>

        <div className="border-t pt-4">
          <div className="mb-4 flex justify-between">
            <span>Subtotal</span>
            <strong>${total.toFixed(2)}</strong>
          </div>
          <Link
            onClick={onClose}
            to="/cart"
            className="block rounded bg-black p-3 text-center text-white"
          >
            View bag
          </Link>
        </div>
      </aside>
    </div>
  );
}

