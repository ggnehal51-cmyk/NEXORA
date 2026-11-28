import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { formatPrice } from '../../utils/currency';
import { ProductVisualFallback } from '../product/ProductVisualFallback';

export function CartDrawer() {
  const {
    cart,
    cartDrawerOpen,
    setCartDrawerOpen,
    updateCartQuantity,
    removeFromCart,
    cartSubtotal,
    currency,
    navigate,
  } = useStore();

  if (!cartDrawerOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60" onClick={() => setCartDrawerOpen(false)}>
      <aside
        aria-label="Shopping cart drawer"
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-md flex-col border-l border-slate-200 dark:border-white/10 bg-white dark:bg-[#0B0E18] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-[#7C3AED] dark:text-[#00C8FF]" />
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">Your Bag</h2>
          </div>
          <button
            type="button"
            onClick={() => setCartDrawerOpen(false)}
            aria-label="Close bag"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {cart.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <ShoppingBag className="h-10 w-10 text-slate-300 dark:text-slate-600" />
              <p className="mt-3 font-display text-base font-medium text-slate-900 dark:text-white">
                Your shopping bag is empty
              </p>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Explore flagship electronics in interactive 3D.
              </p>
              <button
                type="button"
                onClick={() => {
                  setCartDrawerOpen(false);
                  navigate('/shop');
                }}
                className="mt-6 rounded-xl bg-[#7C3AED] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#6D28D9]"
              >
                Browse Hardware
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-slate-200 dark:divide-white/10">
              {cart.map((item) => (
                <li key={`${item.product.id}-${item.selectedColor.name}`} className="flex gap-4 py-4">
                  <div className="h-20 w-24 shrink-0 overflow-hidden rounded-xl bg-slate-100 dark:bg-[#131829]">
                    {item.product.images[0] ? (
                      <img
                        src={item.product.images[0]}
                        alt={item.product.name}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <ProductVisualFallback modelType={item.product.modelType} name={item.product.name} />
                    )}
                  </div>
                  <div className="flex flex-1 flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{item.product.name}</h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{item.selectedColor.name}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.product.id, item.selectedColor.name)}
                        aria-label={`Remove ${item.product.name}`}
                        className="text-slate-400 hover:text-rose-500"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="mt-2 flex items-center justify-between">
                      <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-white/15">
                        <button
                          type="button"
                          onClick={() =>
                            updateCartQuantity(item.product.id, item.selectedColor.name, item.quantity - 1)
                          }
                          aria-label="Decrease quantity"
                          className="px-2 py-1 text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="px-2.5 text-xs font-semibold tabular-nums text-slate-900 dark:text-white">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateCartQuantity(item.product.id, item.selectedColor.name, item.quantity + 1)
                          }
                          aria-label="Increase quantity"
                          className="px-2 py-1 text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <span className="font-mono text-sm font-semibold tabular-nums text-slate-950 dark:text-white">
                        {formatPrice(item.product.price * item.quantity, currency)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {cart.length > 0 && (
          <div className="border-t border-slate-200 dark:border-white/10 p-6 space-y-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-600 dark:text-slate-400">Subtotal</span>
              <span className="font-mono text-lg font-bold tabular-nums text-slate-950 dark:text-white">
                {formatPrice(cartSubtotal, currency)}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Free global tracked air shipping on orders over {formatPrice(150, currency)}.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setCartDrawerOpen(false);
                  navigate('/cart');
                }}
                className="rounded-xl border border-slate-300 dark:border-white/15 px-4 py-3 text-sm font-semibold text-slate-800 dark:text-white hover:bg-slate-100 dark:hover:bg-white/5"
              >
                View Cart
              </button>
              <button
                type="button"
                onClick={() => {
                  setCartDrawerOpen(false);
                  navigate('/checkout');
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#7C3AED] px-4 py-3 text-sm font-semibold text-white hover:bg-[#6D28D9]"
              >
                <span>Checkout</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
