import {
  BarChart3,
  Box,
  CheckCircle2,
  FolderKanban,
  Globe2,
  Lock,
  Plus,
  RefreshCw,
  Send,
  Trash2,
  Truck,
  Users,
} from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import { PageAmbient3D } from '../components/three/PageAmbient3D';
import { useStore } from '../context/StoreContext';
import { Model3DType, Order, Product, SupplierSyncLog, User } from '../types/store';
import { formatPrice } from '../utils/currency';

interface AdminAnalytics {
  productCount: number;
  lowStockCount: number;
  totalOrders: number;
  paidRevenue: number;
  grossPipeline: number;
  customerCount: number;
  subscriberCount: number;
  categoryBreakdown: Array<{ name: string; products: number; units: number }>;
}

interface DropshippingStatus {
  shopifyConfigured: boolean;
  shopifyDomain: string | null;
  cjConfigured: boolean;
  logs: SupplierSyncLog[];
}

export function AdminDashboardPage() {
  const { adminToken, setAdminToken, products, categories, refreshCatalog, currency } = useStore();

  const [authStatus, setAuthStatus] = useState<{ envConfigured: boolean; claimed: boolean } | null>(null);
  const [passcode, setPasscode] = useState('');
  const [claimEmail, setClaimEmail] = useState('ggnehal51@gmail.com');
  const [authError, setAuthError] = useState<string | null>(null);

  const [tab, setTab] = useState<'analytics' | 'products' | 'categories' | 'orders' | 'customers' | 'dropshipping'>(
    'analytics'
  );
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<User[]>([]);
  const [dropshipping, setDropshipping] = useState<DropshippingStatus | null>(null);
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  // Add Product Form State
  const [newName, setNewName] = useState('');
  const [newBrand, setNewBrand] = useState('NEXORA Labs');
  const [newCategory, setNewCategory] = useState('smartphones');
  const [newPrice, setNewPrice] = useState('299');
  const [newStock, setNewStock] = useState('30');
  const [newModelType, setNewModelType] = useState<Model3DType>('powerbank');
  const [newDesc, setNewDesc] = useState('');

  // Add Category Form State
  const [catName, setCatName] = useState('');
  const [catTagline, setCatTagline] = useState('');

  // Dropshipping JSON Import State
  const [importUrl, setImportUrl] = useState('');
  const [importCategory, setImportCategory] = useState('accessories');

  // Inline product edit
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editPrice, setEditPrice] = useState('');
  const [editStock, setEditStock] = useState('');

  useEffect(() => {
    fetch('/api/admin/auth-status')
      .then((r) => r.json())
      .then((d) => setAuthStatus(d))
      .catch(() => setAuthStatus({ envConfigured: false, claimed: false }));
  }, []);

  const loadAdminData = useCallback(async () => {
    if (!adminToken) return;
    const headers = { Authorization: `Bearer ${adminToken}` };
    try {
      const [anRes, ordRes, custRes, dropRes] = await Promise.all([
        fetch('/api/admin/analytics', { headers }),
        fetch('/api/admin/orders', { headers }),
        fetch('/api/admin/customers', { headers }),
        fetch('/api/dropshipping/status', { headers }),
      ]);
      if (anRes.ok) setAnalytics(await anRes.json());
      if (ordRes.ok) setOrders(await ordRes.json());
      if (custRes.ok) setCustomers(await custRes.json());
      if (dropRes.ok) setDropshipping(await dropRes.json());
    } catch (err) {
      console.error('Admin load error', err);
    }
  }, [adminToken]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const handleClaimOrLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const isClaim = authStatus && !authStatus.envConfigured && !authStatus.claimed;
    const endpoint = isClaim ? '/api/admin/claim' : '/api/admin/login';

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(isClaim ? { passcode, email: claimEmail } : { passcode }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Authentication failed.');
      } else {
        setAdminToken(data.token);
        setPasscode('');
      }
    } catch {
      setAuthError('Network error authenticating.');
    }
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    setActionMsg(null);
    const res = await fetch('/api/admin/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        name: newName,
        brand: newBrand,
        categorySlug: newCategory,
        price: Number(newPrice),
        stock: Number(newStock),
        modelType: newModelType,
        shortDescription: newDesc,
        description: newDesc,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setActionMsg(data.error || 'Failed to add product.');
      return;
    }
    setNewName('');
    setNewDesc('');
    setActionMsg(`Added "${data.name}" to live catalog.`);
    await refreshCatalog();
    await loadAdminData();
  };

  const handleSaveInlineEdit = async (product: Product) => {
    if (!adminToken) return;
    const res = await fetch(`/api/admin/products/${product.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        price: Number(editPrice),
        stock: Number(editStock),
      }),
    });
    if (res.ok) {
      setEditingId(null);
      setActionMsg(`Updated ${product.name} pricing & inventory.`);
      await refreshCatalog();
      await loadAdminData();
    }
  };

  const handleDeleteProduct = async (id: number) => {
    if (!adminToken) return;
    const res = await fetch(`/api/admin/products/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (res.ok) {
      setActionMsg('Product removed from catalog.');
      await refreshCatalog();
      await loadAdminData();
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    const res = await fetch('/api/admin/categories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ name: catName, tagline: catTagline }),
    });
    if (res.ok) {
      setCatName('');
      setCatTagline('');
      setActionMsg('Category created.');
      await refreshCatalog();
      await loadAdminData();
    }
  };

  const handleUpdateOrderStatus = async (orderId: number, fulfillmentStatus: string, trackingNumber?: string) => {
    if (!adminToken) return;
    const res = await fetch(`/api/admin/orders/${orderId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        fulfillmentStatus,
        trackingNumber: trackingNumber || undefined,
        carrier: trackingNumber ? 'DHL Express Global' : undefined,
      }),
    });
    if (res.ok) {
      setActionMsg('Order fulfillment status updated.');
      await loadAdminData();
    }
  };

  const handleShopifySync = async () => {
    if (!adminToken) return;
    setActionMsg(null);
    const res = await fetch('/api/dropshipping/shopify/sync', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const data = await res.json();
    if (!res.ok) {
      setActionMsg(data.error || 'Shopify sync failed.');
    } else {
      setActionMsg(`Synchronized ${data.synced} products from Shopify.`);
      await refreshCatalog();
    }
    await loadAdminData();
  };

  const handleForwardOrder = async (orderId: number) => {
    if (!adminToken) return;
    const res = await fetch('/api/dropshipping/shopify/forward-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ orderId }),
    });
    const data = await res.json();
    if (!res.ok) {
      setActionMsg(data.error || 'Order forwarding failed.');
    } else {
      setActionMsg(`Order forwarded to Shopify (${data.supplierOrderId}).`);
      await loadAdminData();
    }
  };

  const handleImportJson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    setActionMsg(null);
    const res = await fetch('/api/dropshipping/import-shopify-json', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ url: importUrl, categorySlug: importCategory }),
    });
    const data = await res.json();
    if (!res.ok) {
      setActionMsg(data.error || 'Import failed.');
    } else {
      setImportUrl('');
      setActionMsg(`Imported "${data.name}" from supplier JSON feed.`);
      await refreshCatalog();
      await loadAdminData();
    }
  };

  if (!adminToken) {
    const isClaimMode = Boolean(authStatus && !authStatus.envConfigured && !authStatus.claimed);
    return (
      <div className="mx-auto max-w-lg px-4 py-16 sm:px-6">
        <div className="rounded-3xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0F1320] p-8 space-y-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#7C3AED]/15 text-[#7C3AED] dark:text-[#00C8FF]">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold text-slate-950 dark:text-white">
                {isClaimMode ? 'Claim Admin Workspace' : 'Admin Portal Sign In'}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isClaimMode
                  ? 'First-run setup: set your server-hashed administrator passcode.'
                  : 'Enter your administrator passcode or ADMIN_PASSCODE secret.'}
              </p>
            </div>
          </div>

          <form onSubmit={handleClaimOrLogin} className="space-y-4">
            {isClaimMode && (
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Administrator Email
                </label>
                <input
                  type="email"
                  required
                  value={claimEmail}
                  onChange={(e) => setClaimEmail(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#080A12] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                {isClaimMode ? 'Choose Passcode (min 8 characters)' : 'Admin Passcode'}
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="••••••••••••"
                className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#080A12] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
              />
            </div>

            {authError && <p className="text-xs font-medium text-rose-500">{authError}</p>}

            <button
              type="submit"
              className="w-full rounded-xl bg-[#7C3AED] px-5 py-3 text-sm font-semibold text-white hover:bg-[#6D28D9]"
            >
              {isClaimMode ? 'Initialize & Enter Admin Console' : 'Unlock Admin Dashboard'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6 space-y-8">
      <section className="grid grid-cols-1 items-center gap-6 rounded-2xl border border-slate-200 dark:border-white/10 bg-[#F3F4F6] dark:bg-[#0D111E] p-6 sm:p-8 lg:grid-cols-12">
        <div className="lg:col-span-8 space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#7C3AED] dark:text-[#00C8FF]">
              NEXORA 3D Operations Console
            </p>
            <button
              type="button"
              onClick={() => setAdminToken(null)}
              className="text-xs font-semibold text-slate-500 hover:text-rose-500"
            >
              Lock Session
            </button>
          </div>
          <h1 className="font-display text-3xl font-bold text-slate-950 dark:text-white">
            Store & Dropshipping Administration
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Manage catalog inventory, pricing, order fulfillment, sales analytics, and live Shopify supplier sync.
          </p>
        </div>
        <div className="lg:col-span-4 h-36">
          <PageAmbient3D variant="admin" className="h-full w-full" />
        </div>
      </section>

      {/* Admin Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-white/10 pb-4">
        {[
          { id: 'analytics', label: 'Analytics', icon: BarChart3 },
          { id: 'products', label: 'Products & Inventory', icon: Box },
          { id: 'categories', label: 'Categories', icon: FolderKanban },
          { id: 'orders', label: 'Orders', icon: Truck },
          { id: 'customers', label: 'Customers', icon: Users },
          { id: 'dropshipping', label: 'Dropshipping API', icon: Globe2 },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as typeof tab)}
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

      {actionMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-[#00C8FF]/40 bg-[#00C8FF]/10 px-4 py-3 text-xs font-medium text-slate-900 dark:text-white">
          <CheckCircle2 className="h-4 w-4 text-[#00C8FF] shrink-0" />
          <span>{actionMsg}</span>
        </div>
      )}

      {/* TAB 1: ANALYTICS */}
      {tab === 'analytics' && analytics && (
        <div className="space-y-8">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0F1320] p-5">
              <div className="text-xs text-slate-500 dark:text-slate-400">Verified Paid Revenue</div>
              <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-950 dark:text-white">
                {formatPrice(analytics.paidRevenue, currency)}
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0F1320] p-5">
              <div className="text-xs text-slate-500 dark:text-slate-400">Total Orders</div>
              <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-950 dark:text-white">
                {analytics.totalOrders}
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0F1320] p-5">
              <div className="text-xs text-slate-500 dark:text-slate-400">Active SKUs (Low Stock)</div>
              <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-950 dark:text-white">
                {analytics.productCount} ({analytics.lowStockCount})
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0F1320] p-5">
              <div className="text-xs text-slate-500 dark:text-slate-400">Registered Customers</div>
              <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-950 dark:text-white">
                {analytics.customerCount}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0F1320] p-6">
            <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white mb-4">
              Inventory Distribution by Division
            </h2>
            <div className="space-y-3">
              {analytics.categoryBreakdown.map((row) => {
                const maxUnits = Math.max(...analytics.categoryBreakdown.map((r) => r.units), 1);
                const pct = Math.round((row.units / maxUnits) * 100);
                return (
                  <div key={row.name} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-slate-800 dark:text-slate-200">{row.name}</span>
                      <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        {row.products} SKUs · {row.units} units
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-white/5 overflow-hidden">
                      <div className="h-full rounded-full bg-[#7C3AED]" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PRODUCTS & INVENTORY */}
      {tab === 'products' && (
        <div className="space-y-8">
          <form
            onSubmit={handleAddProduct}
            className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0F1320] p-6 space-y-4"
          >
            <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white">Add New Product</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <input
                type="text"
                required
                placeholder="Product Name"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#080A12] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
              />
              <input
                type="text"
                required
                placeholder="Brand"
                value={newBrand}
                onChange={(e) => setNewBrand(e.target.value)}
                className="rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#080A12] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
              />
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                className="rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#080A12] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
              >
                {categories.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
              <input
                type="number"
                required
                min={1}
                placeholder="Price (USD)"
                value={newPrice}
                onChange={(e) => setNewPrice(e.target.value)}
                className="rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#080A12] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
              />
              <input
                type="number"
                required
                min={0}
                placeholder="Stock Units"
                value={newStock}
                onChange={(e) => setNewStock(e.target.value)}
                className="rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#080A12] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
              />
              <select
                value={newModelType}
                onChange={(e) => setNewModelType(e.target.value as Model3DType)}
                className="rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#080A12] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
              >
                <option value="smartphone">3D Model: Smartphone</option>
                <option value="smartwatch">3D Model: Smartwatch</option>
                <option value="earbuds">3D Model: Earbuds</option>
                <option value="headphones">3D Model: Headphones</option>
                <option value="controller">3D Model: Controller</option>
                <option value="smarthome">3D Model: Smart Home Hub</option>
                <option value="powerbank">3D Model: GaN Power Core</option>
                <option value="keyboard">3D Model: Mechanical Deck</option>
              </select>
            </div>
            <input
              type="text"
              placeholder="Short hardware specification summary"
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#080A12] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl bg-[#7C3AED] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#6D28D9]"
            >
              <Plus className="h-4 w-4" />
              <span>Create Product</span>
            </button>
          </form>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0F1320]">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 dark:border-white/10 text-xs text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3.5">SKU / Product</th>
                  <th className="px-5 py-3.5">Category</th>
                  <th className="px-5 py-3.5">Price (USD)</th>
                  <th className="px-5 py-3.5">Stock</th>
                  <th className="px-5 py-3.5">Source</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                {products.map((p) => {
                  const isEditing = editingId === p.id;
                  return (
                    <tr key={p.id}>
                      <td className="px-5 py-3.5">
                        <div className="font-semibold text-slate-900 dark:text-white">{p.name}</div>
                        <div className="font-mono text-xs text-slate-500">{p.sku}</div>
                      </td>
                      <td className="px-5 py-3.5 text-slate-600 dark:text-slate-300">{p.categoryName}</td>
                      <td className="px-5 py-3.5 font-mono tabular-nums">
                        {isEditing ? (
                          <input
                            type="number"
                            value={editPrice}
                            onChange={(e) => setEditPrice(e.target.value)}
                            className="w-24 rounded-lg border border-slate-300 dark:border-white/20 bg-slate-50 dark:bg-[#080A12] px-2 py-1 text-xs"
                          />
                        ) : (
                          `$${p.price}`
                        )}
                      </td>
                      <td className="px-5 py-3.5 font-mono tabular-nums">
                        {isEditing ? (
                          <input
                            type="number"
                            value={editStock}
                            onChange={(e) => setEditStock(e.target.value)}
                            className="w-20 rounded-lg border border-slate-300 dark:border-white/20 bg-slate-50 dark:bg-[#080A12] px-2 py-1 text-xs"
                          />
                        ) : (
                          p.stock
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-500 dark:text-slate-400">{p.supplierSource}</td>
                      <td className="px-5 py-3.5 text-right space-x-2">
                        {isEditing ? (
                          <button
                            type="button"
                            onClick={() => handleSaveInlineEdit(p)}
                            className="text-xs font-semibold text-emerald-500 hover:underline"
                          >
                            Save
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(p.id);
                              setEditPrice(String(p.price));
                              setEditStock(String(p.stock));
                            }}
                            className="text-xs font-semibold text-[#7C3AED] dark:text-[#00C8FF] hover:underline"
                          >
                            Edit
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(p.id)}
                          aria-label={`Delete ${p.name}`}
                          className="inline-flex text-slate-400 hover:text-rose-500"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: CATEGORIES */}
      {tab === 'categories' && (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <form
            onSubmit={handleAddCategory}
            className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0F1320] p-6 space-y-4 h-fit"
          >
            <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white">Create Category</h2>
            <input
              type="text"
              required
              placeholder="Category Name"
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#080A12] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
            />
            <input
              type="text"
              required
              placeholder="Short Tagline"
              value={catTagline}
              onChange={(e) => setCatTagline(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#080A12] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-[#7C3AED] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#6D28D9]"
            >
              Add Category
            </button>
          </form>

          <div className="lg:col-span-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {categories.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0F1320] p-5"
              >
                <div>
                  <div className="font-display text-base font-bold text-slate-900 dark:text-white">{c.name}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {c.tagline} · {c.productCount ?? 0} SKUs
                  </div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await fetch(`/api/admin/categories/${c.id}`, {
                      method: 'DELETE',
                      headers: { Authorization: `Bearer ${adminToken}` },
                    });
                    await refreshCatalog();
                  }}
                  aria-label={`Delete ${c.name}`}
                  className="text-slate-400 hover:text-rose-500"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: ORDERS */}
      {tab === 'orders' && (
        <div className="space-y-4">
          {orders.map((ord) => (
            <div
              key={ord.id}
              className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0F1320] p-5 space-y-4"
            >
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <div className="font-mono text-sm font-bold text-slate-950 dark:text-white">
                    {ord.orderNumber} · ${ord.total}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {ord.customerName} ({ord.customerEmail}) · {ord.shippingCity}, {ord.shippingCountry}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={ord.fulfillmentStatus}
                    onChange={(e) => handleUpdateOrderStatus(ord.id, e.target.value, ord.trackingNumber || undefined)}
                    aria-label={`Fulfillment status for ${ord.orderNumber}`}
                    className="rounded-lg border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#080A12] px-3 py-1.5 text-xs font-medium text-slate-900 dark:text-white"
                  >
                    <option value="pending">Pending</option>
                    <option value="processing">Processing</option>
                    <option value="shipped">Shipped</option>
                    <option value="in_transit">In Transit</option>
                    <option value="delivered">Delivered</option>
                    <option value="cancelled">Cancelled</option>
                  </select>

                  <button
                    type="button"
                    onClick={() => handleForwardOrder(ord.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#00C8FF]/40 bg-[#00C8FF]/10 px-3 py-1.5 text-xs font-semibold text-[#0284C7] dark:text-[#00C8FF]"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>Forward to Shopify</span>
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-4 text-xs text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-white/5 pt-3">
                <span>Payment: {ord.paymentStatus}</span>
                <span>Tracking: {ord.trackingNumber || 'Not assigned'}</span>
                <span>Supplier Ref: {ord.supplierOrderId || 'Local'}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 5: CUSTOMERS */}
      {tab === 'customers' && (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0F1320]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 dark:border-white/10 text-xs text-slate-500 dark:text-slate-400">
              <tr>
                <th className="px-5 py-3.5">Customer</th>
                <th className="px-5 py-3.5">Email</th>
                <th className="px-5 py-3.5">Country</th>
                <th className="px-5 py-3.5">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/5">
              {customers.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-5 py-8 text-center text-slate-500">
                    No registered customer accounts yet.
                  </td>
                </tr>
              ) : (
                customers.map((c) => (
                  <tr key={c.id}>
                    <td className="px-5 py-3.5 font-semibold text-slate-900 dark:text-white">{c.name}</td>
                    <td className="px-5 py-3.5 text-slate-600 dark:text-slate-300">{c.email}</td>
                    <td className="px-5 py-3.5 text-slate-600 dark:text-slate-300">{c.country}</td>
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-500">
                      {new Date(c.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 6: REAL DROPSHIPPING & SHOPIFY API HUB */}
      {tab === 'dropshipping' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0F1320] p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white">
                  Shopify Admin API Sync
                </h2>
                <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                  {dropshipping?.shopifyConfigured ? `Connected (${dropshipping.shopifyDomain})` : 'Credentials Unset'}
                </span>
              </div>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                Configure <code className="font-mono">SHOPIFY_STORE_DOMAIN</code> and{' '}
                <code className="font-mono">SHOPIFY_ADMIN_ACCESS_TOKEN</code> in environment secrets to pull real
                inventory counts and forward paid customer orders directly to your Shopify fulfillment pipeline.
              </p>
              <button
                type="button"
                onClick={handleShopifySync}
                className="inline-flex items-center gap-2 rounded-xl bg-[#7C3AED] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#6D28D9]"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Sync Shopify Products & Inventory</span>
              </button>
            </div>

            <form
              onSubmit={handleImportJson}
              className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0F1320] p-6 space-y-4"
            >
              <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white">
                Import via Shopify Product JSON Endpoint
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Import real product data from any documented Shopify store product endpoint (e.g.{' '}
                <code className="font-mono">https://store.example.com/products/item.json</code>).
              </p>
              <input
                type="url"
                required
                value={importUrl}
                onChange={(e) => setImportUrl(e.target.value)}
                placeholder="https://example-store.com/products/gadget.json"
                className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#080A12] px-3.5 py-2 text-sm text-slate-900 dark:text-white"
              />
              <div className="flex gap-3">
                <select
                  value={importCategory}
                  onChange={(e) => setImportCategory(e.target.value)}
                  className="flex-1 rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#080A12] px-3 py-2 text-xs text-slate-900 dark:text-white"
                >
                  {categories.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  className="rounded-xl bg-slate-900 dark:bg-[#00C8FF] px-4 py-2 text-xs font-semibold text-white dark:text-[#080A12]"
                >
                  Import JSON
                </button>
              </div>
            </form>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0F1320] p-6">
            <h3 className="font-display text-base font-bold text-slate-950 dark:text-white mb-4">
              Supplier Integration Audit Log
            </h3>
            {!dropshipping?.logs.length ? (
              <p className="text-xs text-slate-500">No supplier API actions logged yet.</p>
            ) : (
              <div className="space-y-2 text-xs">
                {dropshipping.logs.map((log) => (
                  <div
                    key={log.id}
                    className="flex flex-col justify-between gap-1 rounded-xl border border-slate-100 dark:border-white/5 p-3 sm:flex-row sm:items-center"
                  >
                    <div>
                      <span className="font-semibold text-slate-900 dark:text-white">{log.provider}</span>
                      <span className="mx-2 text-slate-400">·</span>
                      <span className="text-slate-600 dark:text-slate-300">{log.action}</span>
                      <p className="mt-0.5 text-slate-500">{log.details}</p>
                    </div>
                    <span className="font-mono uppercase text-[11px] text-[#7C3AED] dark:text-[#00C8FF]">
                      {log.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
