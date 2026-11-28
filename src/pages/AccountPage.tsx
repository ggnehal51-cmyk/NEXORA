import { Heart, LogOut, Package, Shield, User as UserIcon } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { ProductCard } from '../components/product/ProductCard';
import { PageAmbient3D } from '../components/three/PageAmbient3D';
import { useStore } from '../context/StoreContext';
import { Order, User } from '../types/store';
import { formatPrice } from '../utils/currency';

export function AccountPage() {
  const {
    user,
    authToken,
    setAuthSession,
    wishlist,
    recentlyViewed,
    products,
    currency,
    navigate,
    currentPath,
  } = useStore();

  const initialTab = useMemo(() => {
    const idx = currentPath.indexOf('?');
    if (idx === -1) return 'overview';
    return new URLSearchParams(currentPath.slice(idx)).get('tab') || 'overview';
  }, [currentPath]);

  const [tab, setTab] = useState<string>(initialTab);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [country, setCountry] = useState('United States');
  const [authError, setAuthError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (!authToken) {
      setOrders([]);
      return;
    }
    fetch('/api/account/orders', {
      headers: { Authorization: `Bearer ${authToken}` },
    })
      .then((r) => (r.ok ? r.json() : []))
      .then((data: Order[]) => setOrders(data))
      .catch(() => setOrders([]));
  }, [authToken]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setAuthError(null);
    try {
      const endpoint = authMode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const body = authMode === 'login' ? { email, password } : { name, email, password, country };
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = (await res.json()) as { token?: string; user?: User; error?: string };
      if (!res.ok || !data.token || !data.user) {
        setAuthError(data.error || 'Authentication failed.');
      } else {
        setAuthSession(data.token, data.user);
        setPassword('');
      }
    } catch {
      setAuthError('Network error during authentication.');
    } finally {
      setSubmitting(false);
    }
  };

  const wishlistProducts = products.filter((p) => wishlist.includes(p.id));
  const viewedProducts = recentlyViewed
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6 space-y-10">
      <section className="grid grid-cols-1 items-center gap-6 rounded-2xl border border-slate-200 dark:border-white/10 bg-[#F3F4F6] dark:bg-[#0D111E] p-6 sm:p-8 lg:grid-cols-12">
        <div className="lg:col-span-8 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#7C3AED] dark:text-[#00C8FF]">
            NEXORA 3D Member Hub
          </p>
          <h1 className="font-display text-3xl font-bold text-slate-950 dark:text-white">
            {user ? `Welcome back, ${user.name}` : 'Customer Account & Wishlist'}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Manage your saved hardware wishlist, inspect order receipts, and track international courier dispatches.
          </p>
        </div>
        <div className="lg:col-span-4 h-36">
          <PageAmbient3D variant="account" className="h-full w-full" />
        </div>
      </section>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-white/10 pb-4">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'overview', label: user ? 'Profile & Orders' : 'Sign In / Register', icon: UserIcon },
            { id: 'wishlist', label: `Wishlist (${wishlistProducts.length})`, icon: Heart },
            { id: 'viewed', label: `Recently Viewed (${viewedProducts.length})`, icon: Package },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                  tab === t.id
                    ? 'bg-[#7C3AED] text-white'
                    : 'border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => navigate('/admin')}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-white/15 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#00C8FF]"
        >
          <Shield className="h-3.5 w-3.5 text-[#00C8FF]" />
          <span>Admin Dashboard</span>
        </button>
      </div>

      {tab === 'overview' && (
        <div>
          {!user ? (
            <div className="mx-auto max-w-md rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0F1320] p-6 sm:p-8 space-y-5">
              <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 dark:bg-[#080A12] p-1">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('login');
                    setAuthError(null);
                  }}
                  className={`rounded-lg py-2 text-xs font-semibold transition-colors ${
                    authMode === 'login' ? 'bg-[#7C3AED] text-white' : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('register');
                    setAuthError(null);
                  }}
                  className={`rounded-lg py-2 text-xs font-semibold transition-colors ${
                    authMode === 'register' ? 'bg-[#7C3AED] text-white' : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Create Account
                </button>
              </div>

              <form onSubmit={handleAuthSubmit} className="space-y-4">
                {authMode === 'register' && (
                  <>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Full Name
                      </label>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#080A12] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Country / Region
                      </label>
                      <select
                        value={country}
                        onChange={(e) => setCountry(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#080A12] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                      >
                        <option>United States</option>
                        <option>United Kingdom</option>
                        <option>Canada</option>
                        <option>Australia</option>
                        <option>Germany</option>
                      </select>
                    </div>
                  </>
                )}

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Email</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@domain.com"
                    className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#080A12] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Password (min 8 chars)
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#080A12] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                  />
                </div>

                {authError && <p className="text-xs font-medium text-rose-500">{authError}</p>}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-xl bg-[#7C3AED] px-5 py-3 text-sm font-semibold text-white hover:bg-[#6D28D9] disabled:opacity-50"
                >
                  {submitting ? 'Authenticating...' : authMode === 'login' ? 'Sign In' : 'Create Account'}
                </button>
              </form>
            </div>
          ) : (
            <div className="space-y-8">
              <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0F1320] p-6 sm:flex-row sm:items-center">
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">{user.country}</div>
                  <h2 className="font-display text-xl font-bold text-slate-950 dark:text-white">{user.name}</h2>
                  <p className="text-sm text-slate-600 dark:text-slate-400">{user.email}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setAuthSession(null, null)}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 dark:border-white/15 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-rose-500 self-start"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Sign Out</span>
                </button>
              </div>

              <div className="space-y-4">
                <h3 className="font-display text-xl font-bold text-slate-950 dark:text-white">
                  Order History ({orders.length})
                </h3>
                {orders.length === 0 ? (
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    No orders placed under this account yet.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {orders.map((ord) => (
                      <div
                        key={ord.id}
                        className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0F1320] p-5 sm:flex-row sm:items-center"
                      >
                        <div>
                          <div className="font-mono text-sm font-bold text-slate-950 dark:text-white">
                            {ord.orderNumber}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 capitalize">
                            {ord.paymentStatus.replace('_', ' ')} · {ord.fulfillmentStatus.replace('_', ' ')}
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <span className="font-mono text-sm font-semibold tabular-nums text-slate-950 dark:text-white">
                            {formatPrice(ord.total, currency)}
                          </span>
                          <button
                            type="button"
                            onClick={() => navigate(`/track?order=${ord.orderNumber}`)}
                            className="text-xs font-semibold text-[#7C3AED] dark:text-[#00C8FF] hover:underline"
                          >
                            Track
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'wishlist' && (
        <div>
          {wishlistProducts.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0F1320] p-10 text-center">
              <p className="text-sm text-slate-600 dark:text-slate-400">Your wishlist is empty.</p>
              <button
                type="button"
                onClick={() => navigate('/shop')}
                className="mt-4 rounded-xl bg-[#7C3AED] px-5 py-2.5 text-sm font-semibold text-white"
              >
                Discover Products
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {wishlistProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'viewed' && (
        <div>
          {viewedProducts.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">No recently viewed products yet.</p>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {viewedProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
