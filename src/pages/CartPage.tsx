import { ArrowRight, Minus, Plus, ShoppingBag, Tag, Trash2 } from 'lucide-react';
import React, { useState } from 'react';
import { ProductVisualFallback } from '../components/product/ProductVisualFallback';
import { PageAmbient3D } from '../components/three/PageAmbient3D';
import { useStore } from '../context/StoreContext';
import { CouponValidation, ShippingMethodId } from '../types/store';
import { computeShippingCost, formatPrice, SHIPPING_METHODS } from '../utils/currency';

export function CartPage() {
  const { cart, updateCartQuantity, removeFromCart, cartSubtotal, currency, navigate } = useStore();
  const [shippingMethod, setShippingMethod] = useState<ShippingMethodId>('standard');
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<CouponValidation | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [validatingCoupon, setValidatingCoupon] = useState(false);

  const shippingCost = cart.length > 0 ? computeShippingCost(cartSubtotal, shippingMethod) : 0;
  const discountAmount = appliedCoupon?.valid ? Math.round(cartSubtotal * (appliedCoupon.discountPercent / 100) * 100) / 100 : 0;
  const orderTotal = Math.max(0, cartSubtotal + shippingCost - discountAmount);

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidatingCoupon(true);
    setCouponError(null);
    try {
      const res = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: couponCode, subtotal: cartSubtotal }),
      });
      const data = (await res.json()) as CouponValidation;
      if (!res.ok || !data.valid) {
        setAppliedCoupon(null);
        setCouponError(data.message || 'Invalid coupon code.');
      } else {
        setAppliedCoupon(data);
      }
    } catch {
      setCouponError('Unable to verify coupon right now.');
    } finally {
      setValidatingCoupon(false);
    }
  };

  const goCheckout = () => {
    const params = new URLSearchParams();
    params.set('shipping', shippingMethod);
    if (appliedCoupon?.valid) params.set('coupon', appliedCoupon.code);
    navigate(`/checkout?${params.toString()}`);
  };

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6">
      <section className="grid grid-cols-1 items-center gap-6 rounded-2xl border border-slate-200 dark:border-white/10 bg-[#F3F4F6] dark:bg-[#0D111E] p-6 sm:p-8 lg:grid-cols-12">
        <div className="lg:col-span-8 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#7C3AED] dark:text-[#00C8FF]">
            NEXORA 3D Dispatch Bag
          </p>
          <h1 className="font-display text-3xl font-bold text-slate-950 dark:text-white">Shopping Cart</h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Review your hardware selection, apply launch codes, and calculate express global courier rates.
          </p>
        </div>
        <div className="lg:col-span-4 h-36">
          <PageAmbient3D variant="cart" className="h-full w-full" />
        </div>
      </section>

      {cart.length === 0 ? (
        <div className="mt-12 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0F1320] p-12 text-center">
          <ShoppingBag className="mx-auto h-12 w-12 text-slate-300 dark:text-slate-600" />
          <h2 className="mt-4 font-display text-xl font-semibold text-slate-900 dark:text-white">
            Your shopping cart is empty
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Discover flagship titanium devices and spatial audio hardware in our marketplace.
          </p>
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="mt-6 rounded-xl bg-[#7C3AED] px-6 py-3 text-sm font-semibold text-white hover:bg-[#6D28D9]"
          >
            Continue Shopping
          </button>
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Items List */}
          <div className="lg:col-span-8 space-y-4">
            {cart.map((item) => (
              <div
                key={`${item.product.id}-${item.selectedColor.name}`}
                className="flex flex-col gap-4 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0F1320] p-5 sm:flex-row sm:items-center"
              >
                <div className="h-24 w-32 shrink-0 overflow-hidden rounded-xl bg-slate-100 dark:bg-[#131829]">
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

                <div className="flex-1 min-w-0">
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {item.product.brand} · {item.selectedColor.name}
                  </div>
                  <h3 className="mt-0.5 font-display text-lg font-semibold text-slate-950 dark:text-white truncate">
                    {item.product.name}
                  </h3>
                  <div className="mt-1 font-mono text-sm text-slate-600 dark:text-slate-300 tabular-nums">
                    {formatPrice(item.product.price, currency)} each
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  <div className="inline-flex items-center rounded-xl border border-slate-200 dark:border-white/15">
                    <button
                      type="button"
                      onClick={() => updateCartQuantity(item.product.id, item.selectedColor.name, item.quantity - 1)}
                      aria-label="Decrease quantity"
                      className="px-3 py-2 text-slate-600 dark:text-slate-300"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="px-3 text-sm font-semibold tabular-nums text-slate-950 dark:text-white">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateCartQuantity(item.product.id, item.selectedColor.name, item.quantity + 1)}
                      aria-label="Increase quantity"
                      className="px-3 py-2 text-slate-600 dark:text-slate-300"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="w-24 text-right font-mono text-base font-bold tabular-nums text-slate-950 dark:text-white">
                    {formatPrice(item.product.price * item.quantity, currency)}
                  </div>

                  <button
                    type="button"
                    onClick={() => removeFromCart(item.product.id, item.selectedColor.name)}
                    aria-label={`Remove ${item.product.name}`}
                    className="rounded-lg p-2 text-slate-400 hover:text-rose-500"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}

            <button
              type="button"
              onClick={() => navigate('/shop')}
              className="text-sm font-semibold text-[#7C3AED] dark:text-[#00C8FF] hover:underline"
            >
              Continue Shopping
            </button>
          </div>

          {/* Order Summary */}
          <aside className="lg:col-span-4 space-y-5 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0F1320] p-6 h-fit">
            <h2 className="font-display text-xl font-bold text-slate-950 dark:text-white">Order Summary</h2>

            {/* Shipping Tier Preview */}
            <div className="space-y-2">
              <label htmlFor="cart-shipping" className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                Shipping Method
              </label>
              <select
                id="cart-shipping"
                value={shippingMethod}
                onChange={(e) => setShippingMethod(e.target.value as ShippingMethodId)}
                className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#080A12] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
              >
                {SHIPPING_METHODS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.eta})
                  </option>
                ))}
              </select>
            </div>

            {/* Discount Code */}
            <form onSubmit={handleApplyCoupon} className="space-y-2">
              <label htmlFor="cart-coupon" className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                Discount Code (try NEXORA10 or FUTURE20)
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="cart-coupon"
                    type="text"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value)}
                    placeholder="Promo code"
                    className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#080A12] py-2.5 pr-3 pl-9 text-sm uppercase text-slate-900 dark:text-white"
                  />
                </div>
                <button
                  type="submit"
                  disabled={validatingCoupon || !couponCode.trim()}
                  className="rounded-xl border border-slate-300 dark:border-white/15 px-4 py-2.5 text-xs font-semibold text-slate-900 dark:text-white hover:bg-slate-100 dark:hover:bg-white/5 disabled:opacity-40"
                >
                  Apply
                </button>
              </div>
              {couponError && <p className="text-xs text-rose-500">{couponError}</p>}
              {appliedCoupon?.valid && (
                <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">{appliedCoupon.message}</p>
              )}
            </form>

            <div className="space-y-2.5 border-t border-slate-200 dark:border-white/10 pt-4 text-sm">
              <div className="flex justify-between text-slate-600 dark:text-slate-400">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums text-slate-900 dark:text-white">
                  {formatPrice(cartSubtotal, currency)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600 dark:text-slate-400">
                <span>Shipping</span>
                <span className="font-mono tabular-nums text-slate-900 dark:text-white">
                  {shippingCost === 0 ? 'Free' : formatPrice(shippingCost, currency)}
                </span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                  <span>Discount ({appliedCoupon?.code})</span>
                  <span className="font-mono tabular-nums">-{formatPrice(discountAmount, currency)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-slate-200 dark:border-white/10 pt-3 text-base font-bold text-slate-950 dark:text-white">
                <span>Order Total</span>
                <span className="font-mono tabular-nums">{formatPrice(orderTotal, currency)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={goCheckout}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#7C3AED] px-5 py-3.5 text-sm font-semibold text-white hover:bg-[#6D28D9] transition-colors"
            >
              <span>Proceed to Checkout</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </aside>
        </div>
      )}
    </div>
  );
}
