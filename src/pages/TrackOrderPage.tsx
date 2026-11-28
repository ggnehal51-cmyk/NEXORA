import { CheckCircle2, Package, Search, Truck } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { PageAmbient3D } from '../components/three/PageAmbient3D';
import { useStore } from '../context/StoreContext';
import { Order } from '../types/store';
import { formatPrice } from '../utils/currency';

const TIMELINE_STEPS = [
  { key: 'pending', label: 'Order Recorded' },
  { key: 'processing', label: 'QA & Dispatch Prep' },
  { key: 'shipped', label: 'Handed to Carrier' },
  { key: 'in_transit', label: 'International Transit' },
  { key: 'delivered', label: 'Delivered' },
];

export function TrackOrderPage() {
  const { currentPath, currency } = useStore();
  const initialOrder = useMemo(() => {
    const idx = currentPath.indexOf('?');
    if (idx === -1) return '';
    return new URLSearchParams(currentPath.slice(idx)).get('order') || '';
  }, [currentPath]);

  const [orderNumber, setOrderNumber] = useState(initialOrder || 'NX-2026-8412');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<Order | null>(null);

  const lookupOrder = async (num: string, mail?: string) => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({ orderNumber: num.trim() });
      if (mail?.trim()) qs.set('email', mail.trim());
      const res = await fetch(`/api/orders/track?${qs.toString()}`);
      const data = await res.json();
      if (!res.ok) {
        setOrder(null);
        setError(data.error || 'Order not found.');
      } else {
        setOrder(data as Order);
      }
    } catch {
      setError('Unable to reach order tracking service.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    lookupOrder(initialOrder || 'NX-2026-8412');
  }, [initialOrder]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    lookupOrder(orderNumber, email);
  };

  const activeStepIdx = order
    ? Math.max(
        0,
        TIMELINE_STEPS.findIndex((s) => s.key === order.fulfillmentStatus)
      )
    : -1;

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 space-y-10">
      <section className="grid grid-cols-1 items-center gap-6 rounded-3xl border border-slate-200 dark:border-white/10 bg-[#F3F4F6] dark:bg-[#0D111E] p-6 sm:p-10 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-3">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#7C3AED] dark:text-[#00C8FF]">
            Global Logistics Telemetry
          </p>
          <h1 className="font-display text-3xl font-bold text-slate-950 dark:text-white sm:text-5xl">
            Track Your Order
          </h1>
          <p className="max-w-xl text-sm text-slate-600 dark:text-slate-300">
            Enter your NEXORA 3D order number to view live fulfillment milestones, international carrier numbers, and
            itemized dispatch status.
          </p>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>Sample orders:</span>
            {['NX-2026-8412', 'NX-2026-9034'].map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => {
                  setOrderNumber(sample);
                  setEmail('');
                  lookupOrder(sample);
                }}
                className="font-mono font-semibold text-[#7C3AED] dark:text-[#00C8FF] hover:underline"
              >
                {sample}
              </button>
            ))}
          </div>
        </div>
        <div className="lg:col-span-5 h-56">
          <PageAmbient3D variant="track" className="h-full w-full" />
        </div>
      </section>

      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0F1320] p-5 sm:grid-cols-12"
      >
        <div className="sm:col-span-5">
          <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Order Number</label>
          <input
            type="text"
            required
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            placeholder="NX-2026-8412"
            className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#080A12] px-3.5 py-2.5 font-mono text-sm uppercase text-slate-900 dark:text-white"
          />
        </div>
        <div className="sm:col-span-5">
          <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
            Billing Email (optional verification)
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@domain.com"
            className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#080A12] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
          />
        </div>
        <div className="sm:col-span-2 flex items-end">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#7C3AED] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#6D28D9]"
          >
            <Search className="h-4 w-4" />
            <span>{loading ? 'Searching' : 'Track'}</span>
          </button>
        </div>
      </form>

      {error && (
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-600 dark:text-rose-300">
          {error}
        </div>
      )}

      {order && (
        <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0F1320] p-6 sm:p-8 space-y-8">
          <div className="flex flex-col justify-between gap-4 border-b border-slate-200 dark:border-white/10 pb-6 sm:flex-row sm:items-center">
            <div>
              <div className="font-mono text-xs text-slate-500 dark:text-slate-400">
                Order {order.orderNumber} · Placed {new Date(order.createdAt).toLocaleDateString()}
              </div>
              <h2 className="mt-1 font-display text-2xl font-bold text-slate-950 dark:text-white capitalize">
                Status: {order.fulfillmentStatus.replace('_', ' ')}
              </h2>
            </div>

            <div className="flex flex-wrap gap-4 text-xs">
              <div className="rounded-xl border border-slate-200 dark:border-white/10 px-4 py-2.5">
                <div className="text-slate-500 dark:text-slate-400">Carrier</div>
                <div className="font-semibold text-slate-900 dark:text-white">
                  {order.carrier || 'Pending Carrier Assignment'}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-white/10 px-4 py-2.5">
                <div className="text-slate-500 dark:text-slate-400">Tracking Number</div>
                <div className="font-mono font-semibold text-[#7C3AED] dark:text-[#00C8FF]">
                  {order.trackingNumber || 'Awaiting Dispatch'}
                </div>
              </div>
            </div>
          </div>

          {/* Progress Timeline */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-5">
            {TIMELINE_STEPS.map((step, idx) => {
              const completed = idx <= activeStepIdx;
              return (
                <div
                  key={step.key}
                  className={`rounded-xl border p-4 ${
                    completed
                      ? 'border-[#00C8FF]/50 bg-[#00C8FF]/5'
                      : 'border-slate-200 dark:border-white/10 opacity-55'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {completed ? (
                      <CheckCircle2 className="h-4 w-4 text-[#00C8FF]" />
                    ) : idx === 2 ? (
                      <Truck className="h-4 w-4 text-slate-400" />
                    ) : (
                      <Package className="h-4 w-4 text-slate-400" />
                    )}
                    <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                      0{idx + 1}
                    </span>
                  </div>
                  <div className="mt-2 text-sm font-semibold text-slate-900 dark:text-white">{step.label}</div>
                </div>
              );
            })}
          </div>

          {/* Destination & Items */}
          <div className="grid grid-cols-1 gap-6 border-t border-slate-200 dark:border-white/10 pt-6 md:grid-cols-2">
            <div className="text-sm space-y-1">
              <h3 className="font-display font-semibold text-slate-950 dark:text-white">Delivery Destination</h3>
              <p className="text-slate-600 dark:text-slate-300">{order.customerName}</p>
              <p className="text-slate-600 dark:text-slate-400">
                {order.shippingAddress}, {order.shippingCity} {order.shippingPostal}
              </p>
              <p className="text-slate-600 dark:text-slate-400">{order.shippingCountry}</p>
            </div>
            <div className="text-sm space-y-2">
              <h3 className="font-display font-semibold text-slate-950 dark:text-white">Shipment Manifest</h3>
              {order.items.map((it, i) => (
                <div key={i} className="flex justify-between text-slate-600 dark:text-slate-300">
                  <span>
                    {it.productName} ({it.colorName}) × {it.quantity}
                  </span>
                  <span className="font-mono tabular-nums">{formatPrice(it.unitPrice * it.quantity, currency)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
