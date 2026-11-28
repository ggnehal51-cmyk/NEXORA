import { AlertTriangle, CheckCircle2, CreditCard, Lock, ShieldCheck } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { PageAmbient3D } from '../components/three/PageAmbient3D';
import { useStore } from '../context/StoreContext';
import { Order, ShippingMethodId } from '../types/store';
import { computeShippingCost, formatPrice, SHIPPING_METHODS } from '../utils/currency';

export function CheckoutPage() {
  const { cart, cartSubtotal, clearCart, currency, navigate, user, authToken, currentPath } = useStore();

  const urlParams = useMemo(() => {
    const idx = currentPath.indexOf('?');
    return idx === -1 ? new URLSearchParams() : new URLSearchParams(currentPath.slice(idx));
  }, [currentPath]);

  const [customerName, setCustomerName] = useState(user?.name || '');
  const [customerEmail, setCustomerEmail] = useState(user?.email || '');
  const [customerPhone, setCustomerPhone] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [shippingCity, setShippingCity] = useState('');
  const [shippingPostal, setShippingPostal] = useState('');
  const [shippingCountry, setShippingCountry] = useState(user?.country || 'United States');
  const [shippingMethod, setShippingMethod] = useState<ShippingMethodId>(
    (urlParams.get('shipping') as ShippingMethodId) || 'standard'
  );
  const [couponCode, setCouponCode] = useState(urlParams.get('coupon') || '');
  const [discountPercent, setDiscountPercent] = useState(0);

  const [stripeConfigured, setStripeConfigured] = useState<boolean | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [gatewayNotice, setGatewayNotice] = useState<{ type: 'error' | 'info'; message: string; orderNumber?: string } | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  useEffect(() => {
    fetch('/api/payments/status')
      .then((r) => r.json())
      .then((d: { stripeConfigured: boolean }) => setStripeConfigured(d.stripeConfigured))
      .catch(() => setStripeConfigured(false));
  }, []);

  // Verify returning Stripe Checkout session_id if present
  useEffect(() => {
    const sessionId = urlParams.get('session_id');
    if (!sessionId) return;

    fetch(`/api/payments/verify-session?session_id=${encodeURIComponent(sessionId)}`)
      .then((r) => r.json())
      .then((data: { verified?: boolean; order?: Order; error?: string }) => {
        if (data.verified && data.order) {
          setConfirmedOrder(data.order);
          clearCart();
        } else if (data.error) {
          setGatewayNotice({ type: 'error', message: data.error });
        }
      })
      .catch(() => {
        setGatewayNotice({ type: 'error', message: 'Unable to verify Stripe payment session.' });
      });
  }, [urlParams, clearCart]);

  useEffect(() => {
    if (!couponCode.trim() || cartSubtotal <= 0) {
      setDiscountPercent(0);
      return;
    }
    fetch('/api/coupons/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: couponCode.trim(), subtotal: cartSubtotal }),
    })
      .then((r) => r.json())
      .then((d: { valid?: boolean; discountPercent?: number }) => {
        setDiscountPercent(d.valid ? Number(d.discountPercent || 0) : 0);
      })
      .catch(() => setDiscountPercent(0));
  }, [couponCode, cartSubtotal]);

  const shippingCost = cart.length > 0 ? computeShippingCost(cartSubtotal, shippingMethod) : 0;
  const discountAmount = Math.round(cartSubtotal * (discountPercent / 100) * 100) / 100;
  const total = Math.max(0, cartSubtotal + shippingCost - discountAmount);

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;
    setSubmitting(true);
    setGatewayNotice(null);

    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (authToken) headers.Authorization = `Bearer ${authToken}`;

      const res = await fetch('/api/payments/create-checkout-session', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          customerName,
          customerEmail,
          customerPhone,
          shippingAddress,
          shippingCity,
          shippingPostal,
          shippingCountry,
          shippingMethod,
          couponCode: discountPercent > 0 ? couponCode : undefined,
          currency,
          items: cart.map((it) => ({
            productId: it.product.id,
            colorName: it.selectedColor.name,
            quantity: it.quantity,
          })),
        }),
      });

      const data = (await res.json()) as {
        configured?: boolean;
        checkoutUrl?: string;
        orderNumber?: string;
        error?: string;
      };

      if (res.ok && data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
        return;
      }

      setGatewayNotice({
        type: data.configured === false ? 'info' : 'error',
        message: data.error || 'Payment gateway could not initiate a session.',
        orderNumber: data.orderNumber,
      });
    } catch {
      setGatewayNotice({ type: 'error', message: 'Network error connecting to payment gateway.' });
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
        <div className="rounded-3xl border border-emerald-500/30 bg-white dark:bg-[#0F1320] p-8 sm:p-10 space-y-6">
          <div className="flex items-center gap-3 text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="h-8 w-8" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest">Payment Verified via Stripe</p>
              <h1 className="font-display text-2xl font-bold text-slate-950 dark:text-white">
                Order {confirmedOrder.orderNumber} Confirmed — Preparing Shipment
              </h1>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#080A12] p-5 text-sm sm:grid-cols-2">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Recipient</div>
              <div className="font-semibold text-slate-950 dark:text-white">{confirmedOrder.customerName}</div>
              <div className="text-slate-600 dark:text-slate-300">{confirmedOrder.customerEmail}</div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Destination</div>
              <div className="text-slate-800 dark:text-slate-200">
                {confirmedOrder.shippingAddress}, {confirmedOrder.shippingCity} {confirmedOrder.shippingPostal}
              </div>
              <div className="text-slate-600 dark:text-slate-300">{confirmedOrder.shippingCountry}</div>
            </div>
          </div>

          <div className="space-y-2 border-t border-slate-200 dark:border-white/10 pt-4 text-sm">
            {confirmedOrder.items.map((item, idx) => (
              <div key={idx} className="flex justify-between">
                <span className="text-slate-700 dark:text-slate-300">
                  {item.productName} ({item.colorName}) × {item.quantity}
                </span>
                <span className="font-mono font-semibold tabular-nums text-slate-950 dark:text-white">
                  {formatPrice(item.unitPrice * item.quantity, currency)}
                </span>
              </div>
            ))}
            <div className="flex justify-between border-t border-slate-200 dark:border-white/10 pt-3 font-bold text-slate-950 dark:text-white">
              <span>Total Paid</span>
              <span className="font-mono tabular-nums">{formatPrice(confirmedOrder.total, currency)}</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate(`/track?order=${confirmedOrder.orderNumber}`)}
              className="rounded-xl bg-[#7C3AED] px-5 py-3 text-sm font-semibold text-white hover:bg-[#6D28D9]"
            >
              Track Shipment
            </button>
            <button
              type="button"
              onClick={() => navigate('/shop')}
              className="rounded-xl border border-slate-300 dark:border-white/15 px-5 py-3 text-sm font-semibold text-slate-900 dark:text-white"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6">
      <section className="grid grid-cols-1 items-center gap-6 rounded-2xl border border-slate-200 dark:border-white/10 bg-[#F3F4F6] dark:bg-[#0D111E] p-6 sm:p-8 lg:grid-cols-12">
        <div className="lg:col-span-8 space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#7C3AED] dark:text-[#00C8FF]">
            <Lock className="h-3.5 w-3.5" />
            <span>Encrypted Gateway Checkout</span>
          </div>
          <h1 className="font-display text-3xl font-bold text-slate-950 dark:text-white">Secure Checkout</h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Orders are verified directly through Stripe Checkout before dispatch. No payment is ever simulated.
          </p>
        </div>
        <div className="lg:col-span-4 h-36">
          <PageAmbient3D variant="checkout" className="h-full w-full" />
        </div>
      </section>

      {stripeConfigured === false && (
        <div className="mt-6 flex items-start gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-800 dark:text-amber-200">
          <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Stripe Payment Gateway Pending Configuration</p>
            <p className="mt-0.5 text-xs opacity-90">
              Set <code className="font-mono">STRIPE_SECRET_KEY</code> in AI Studio Secrets to enable live Stripe
              Checkout redirection and payment verification. Submitting below will record a pending order awaiting
              gateway setup without faking payment confirmation.
            </p>
          </div>
        </div>
      )}

      {cart.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0F1320] p-10 text-center">
          <p className="font-display text-lg font-semibold text-slate-900 dark:text-white">Your cart is empty</p>
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="mt-4 rounded-xl bg-[#7C3AED] px-5 py-2.5 text-sm font-semibold text-white"
          >
            Browse Products
          </button>
        </div>
      ) : (
        <form onSubmit={handleCheckoutSubmit} className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-6 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0F1320] p-6 sm:p-8">
            <h2 className="font-display text-xl font-bold text-slate-950 dark:text-white">
              Customer & Shipping Details
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">Full Name</label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Alex Mercer"
                  className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#080A12] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">Email</label>
                <input
                  type="email"
                  required
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="alex@domain.com"
                  className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#080A12] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                  Phone Number (for courier alerts)
                </label>
                <input
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+1 415 555 0199"
                  className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#080A12] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                  Destination Country
                </label>
                <select
                  value={shippingCountry}
                  onChange={(e) => setShippingCountry(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#080A12] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                >
                  <option>United States</option>
                  <option>United Kingdom</option>
                  <option>Canada</option>
                  <option>Australia</option>
                  <option>Germany</option>
                  <option>Japan</option>
                  <option>Singapore</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                Street Address
              </label>
              <input
                type="text"
                required
                value={shippingAddress}
                onChange={(e) => setShippingAddress(e.target.value)}
                placeholder="420 Mission Street, Apt 8B"
                className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#080A12] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">City</label>
                <input
                  type="text"
                  required
                  value={shippingCity}
                  onChange={(e) => setShippingCity(e.target.value)}
                  placeholder="San Francisco"
                  className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#080A12] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                  Postal / ZIP Code
                </label>
                <input
                  type="text"
                  required
                  value={shippingPostal}
                  onChange={(e) => setShippingPostal(e.target.value)}
                  placeholder="94105"
                  className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#080A12] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="border-t border-slate-200 dark:border-white/10 pt-5">
              <h3 className="font-display text-base font-semibold text-slate-950 dark:text-white mb-3">
                Shipping Method
              </h3>
              <div className="space-y-2.5">
                {SHIPPING_METHODS.map((m) => {
                  const cost = computeShippingCost(cartSubtotal, m.id);
                  return (
                    <label
                      key={m.id}
                      className={`flex cursor-pointer items-center justify-between rounded-xl border p-3.5 text-sm transition-colors ${
                        shippingMethod === m.id
                          ? 'border-[#7C3AED] dark:border-[#00C8FF] bg-[#7C3AED]/5'
                          : 'border-slate-200 dark:border-white/10'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <input
                          type="radio"
                          name="shippingMethod"
                          checked={shippingMethod === m.id}
                          onChange={() => setShippingMethod(m.id)}
                          className="accent-[#7C3AED]"
                        />
                        <div>
                          <div className="font-semibold text-slate-900 dark:text-white">{m.name}</div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">{m.eta}</div>
                        </div>
                      </div>
                      <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                        {cost === 0 ? 'Free' : formatPrice(cost, currency)}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Checkout Order Summary & Gateway Trigger */}
          <aside className="lg:col-span-5 space-y-5 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0F1320] p-6 sm:p-8 h-fit">
            <h2 className="font-display text-xl font-bold text-slate-950 dark:text-white">Order Summary</h2>

            <ul className="divide-y divide-slate-100 dark:divide-white/10 text-sm">
              {cart.map((it) => (
                <li key={`${it.product.id}-${it.selectedColor.name}`} className="flex justify-between py-3 gap-3">
                  <div>
                    <div className="font-medium text-slate-900 dark:text-white">{it.product.name}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {it.selectedColor.name} · Qty {it.quantity}
                    </div>
                  </div>
                  <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                    {formatPrice(it.product.price * it.quantity, currency)}
                  </span>
                </li>
              ))}
            </ul>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                Discount Code
              </label>
              <input
                type="text"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value)}
                placeholder="NEXORA10"
                className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#080A12] px-3.5 py-2 text-sm uppercase text-slate-900 dark:text-white"
              />
            </div>

            <div className="space-y-2 border-t border-slate-200 dark:border-white/10 pt-4 text-sm">
              <div className="flex justify-between text-slate-600 dark:text-slate-400">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums">{formatPrice(cartSubtotal, currency)}</span>
              </div>
              <div className="flex justify-between text-slate-600 dark:text-slate-400">
                <span>Shipping</span>
                <span className="font-mono tabular-nums">
                  {shippingCost === 0 ? 'Free' : formatPrice(shippingCost, currency)}
                </span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                  <span>Discount ({discountPercent}%)</span>
                  <span className="font-mono tabular-nums">-{formatPrice(discountAmount, currency)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-slate-200 dark:border-white/10 pt-3 text-lg font-bold text-slate-950 dark:text-white">
                <span>Total Due</span>
                <span className="font-mono tabular-nums">{formatPrice(total, currency)}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#7C3AED] px-5 py-3.5 text-sm font-semibold text-white hover:bg-[#6D28D9] disabled:opacity-50 transition-colors"
            >
              <CreditCard className="h-4 w-4" />
              <span>{submitting ? 'Connecting to Stripe Gateway...' : 'Proceed to Stripe Payment'}</span>
            </button>

            {gatewayNotice && (
              <div
                className={`rounded-xl border p-3.5 text-xs ${
                  gatewayNotice.type === 'info'
                    ? 'border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-200'
                    : 'border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300'
                }`}
              >
                <p>{gatewayNotice.message}</p>
                {gatewayNotice.orderNumber && (
                  <p className="mt-1.5 font-mono font-semibold">
                    Draft Reference: {gatewayNotice.orderNumber} (Awaiting Gateway Confirmation)
                  </p>
                )}
              </div>
            )}

            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <ShieldCheck className="h-4 w-4 text-[#00C8FF] shrink-0" />
              <span>256-bit TLS checkout · Verified Stripe payment intent required prior to fulfillment.</span>
            </div>
          </aside>
        </form>
      )}
    </div>
  );
}
