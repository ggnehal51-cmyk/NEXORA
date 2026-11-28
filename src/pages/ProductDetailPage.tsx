import { ArrowLeft, Check, Heart, Minus, Plus, ShieldCheck, ShoppingBag, Star, Truck } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { ProductCard } from '../components/product/ProductCard';
import { ProductVisualFallback } from '../components/product/ProductVisualFallback';
import { Product3DViewer } from '../components/three/Product3DViewer';
import { useStore } from '../context/StoreContext';
import { Product, ProductColorOption, Review } from '../types/store';
import { formatPrice } from '../utils/currency';

interface ProductDetailPageProps {
  slug: string;
}

export function ProductDetailPage({ slug }: ProductDetailPageProps) {
  const { products, navigate, currency, addToCart, wishlist, toggleWishlist, recentlyViewed, markViewed } = useStore();

  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'3d' | 'gallery'>('3d');
  const [selectedColor, setSelectedColor] = useState<ProductColorOption | null>(null);
  const [quantity, setQuantity] = useState(1);

  // Review submission state
  const [revName, setRevName] = useState('');
  const [revLocation, setRevLocation] = useState('');
  const [revRating, setRevRating] = useState(5);
  const [revTitle, setRevTitle] = useState('');
  const [revComment, setRevComment] = useState('');
  const [revSubmitting, setRevSubmitting] = useState(false);
  const [revMessage, setRevMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch(`/api/products/${encodeURIComponent(slug)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { product: Product; reviews: Review[]; related: Product[] } | null) => {
        if (!active) return;
        if (data?.product) {
          setProduct(data.product);
          setReviews(data.reviews || []);
          setRelated(data.related || []);
          setSelectedColor(data.product.colors[0] || { name: 'Standard', hex: '#8E9299' });
          setQuantity(1);
          setViewMode('3d');
          markViewed(data.product.id);
        } else {
          setProduct(null);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug, markViewed]);

  const recentProducts = useMemo(() => {
    if (!product) return [];
    return recentlyViewed
      .filter((id) => id !== product.id)
      .map((id) => products.find((p) => p.id === id))
      .filter((p): p is Product => Boolean(p))
      .slice(0, 3);
  }, [recentlyViewed, products, product]);

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product) return;
    setRevSubmitting(true);
    setRevMessage(null);
    try {
      const res = await fetch(`/api/products/${product.id}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          authorName: revName,
          authorLocation: revLocation || 'Global Customer',
          rating: revRating,
          title: revTitle,
          comment: revComment,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setRevMessage(data.error || 'Could not submit review.');
      } else {
        setReviews((prev) => [data as Review, ...prev]);
        setRevName('');
        setRevLocation('');
        setRevTitle('');
        setRevComment('');
        setRevMessage('Thank you. Your verified review has been published.');
      }
    } catch {
      setRevMessage('Network error submitting review.');
    } finally {
      setRevSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-[1280px] px-4 py-16 sm:px-6">
        <div className="h-[520px] rounded-2xl bg-slate-200 dark:bg-white/5 animate-pulse" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-[1280px] px-4 py-20 text-center sm:px-6">
        <h1 className="font-display text-2xl font-bold text-slate-950 dark:text-white">Product Not Found</h1>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="mt-6 rounded-xl bg-[#7C3AED] px-5 py-2.5 text-sm font-semibold text-white"
        >
          Return to Shop
        </button>
      </div>
    );
  }

  const activeColor = selectedColor || product.colors[0] || { name: 'Standard', hex: '#8E9299' };
  const isWishlisted = wishlist.includes(product.id);
  const savings =
    product.compareAtPrice && product.compareAtPrice > product.price
      ? Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100)
      : 0;

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6">
      <button
        type="button"
        onClick={() => navigate('/shop')}
        className="mb-6 inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Back to Shop</span>
      </button>

      {/* Main 3D Showroom + Contiguous Purchase Module */}
      <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <div className="inline-flex rounded-lg border border-slate-200 dark:border-white/10 bg-[#F3F4F6] dark:bg-[#101423] p-1">
              <button
                type="button"
                onClick={() => setViewMode('3d')}
                className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  viewMode === '3d'
                    ? 'bg-[#7C3AED] text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                Interactive 3D Viewer
              </button>
              <button
                type="button"
                onClick={() => setViewMode('gallery')}
                className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  viewMode === 'gallery'
                    ? 'bg-[#7C3AED] text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                Studio Photography
              </button>
            </div>
            <span className="font-mono text-xs text-slate-500 dark:text-slate-400">SKU: {product.sku}</span>
          </div>

          {viewMode === '3d' ? (
            <Product3DViewer
              modelType={product.modelType}
              colorHex={activeColor.hex}
              productName={product.name}
              fallbackImage={product.images[0]}
            />
          ) : (
            <div className="h-[480px] lg:h-[580px] w-full overflow-hidden rounded-2xl border border-slate-200 dark:border-white/10 bg-[#F3F4F6] dark:bg-[#0B0E18]">
              {product.images[0] ? (
                <img
                  src={product.images[0]}
                  alt={product.name}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : (
                <ProductVisualFallback modelType={product.modelType} name={product.name} accentHex={activeColor.hex} />
              )}
            </div>
          )}
        </div>

        {/* Purchase Module */}
        <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-6 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0F1320] p-6 sm:p-8">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>{product.brand}</span>
              <span aria-hidden="true">·</span>
              <span>{product.categoryName}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 tabular-nums text-amber-500">
                <Star className="h-3.5 w-3.5 fill-current" />
                {product.rating.toFixed(1)} ({reviews.length})
              </span>
            </div>

            <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-950 dark:text-white">
              {product.name}
            </h1>

            <div className="mt-4 flex items-baseline gap-3 tabular-nums">
              <span className="font-mono text-3xl font-bold text-slate-950 dark:text-white">
                {formatPrice(product.price, currency)}
              </span>
              {product.compareAtPrice && product.compareAtPrice > product.price && (
                <>
                  <span className="font-mono text-base text-slate-400 line-through">
                    {formatPrice(product.compareAtPrice, currency)}
                  </span>
                  <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    Save {savings}%
                  </span>
                </>
              )}
            </div>

            <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{product.description}</p>
          </div>

          {/* Color Finish Picker */}
          <div className="border-t border-slate-100 dark:border-white/10 pt-5">
            <div className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Hardware Finish: <span className="font-semibold text-slate-900 dark:text-white">{activeColor.name}</span>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              {product.colors.map((c) => (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => setSelectedColor(c)}
                  aria-label={`Select ${c.name}`}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
                    activeColor.name === c.name
                      ? 'border-[#7C3AED] dark:border-[#00C8FF] bg-slate-50 dark:bg-white/5 text-slate-950 dark:text-white'
                      : 'border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <span className="h-3.5 w-3.5 rounded-full border border-white/30" style={{ backgroundColor: c.hex }} />
                  <span>{c.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Stock & Quantity */}
          <div className="flex items-center justify-between border-t border-slate-100 dark:border-white/10 pt-5">
            <div className="text-xs font-medium">
              {product.stock > 0 ? (
                <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                  <Check className="h-4 w-4" />
                  <span>In Stock ({product.stock} units ready to ship)</span>
                </span>
              ) : (
                <span className="text-amber-500">Temporarily Out of Stock</span>
              )}
            </div>

            <div className="inline-flex items-center rounded-xl border border-slate-200 dark:border-white/15">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="px-3 py-2 text-slate-600 dark:text-slate-300"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="px-3 text-sm font-semibold tabular-nums text-slate-950 dark:text-white">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(product.stock || 10, q + 1))}
                aria-label="Increase quantity"
                className="px-3 py-2 text-slate-600 dark:text-slate-300"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Primary Actions */}
          <div className="space-y-3">
            <div className="flex gap-3">
              <button
                type="button"
                disabled={product.stock <= 0}
                onClick={() => addToCart(product, quantity, activeColor)}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#7C3AED] px-5 py-3.5 text-sm font-semibold text-white hover:bg-[#6D28D9] disabled:opacity-40 transition-colors"
              >
                <ShoppingBag className="h-4 w-4" />
                <span>Add to Cart</span>
              </button>
              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                aria-label="Toggle wishlist"
                className={`inline-flex h-12 w-12 items-center justify-center rounded-xl border transition-colors ${
                  isWishlisted
                    ? 'border-[#7C3AED] bg-[#7C3AED]/15 text-[#7C3AED]'
                    : 'border-slate-300 dark:border-white/15 text-slate-600 dark:text-slate-300'
                }`}
              >
                <Heart className={`h-5 w-5 ${isWishlisted ? 'fill-current' : ''}`} />
              </button>
            </div>

            <button
              type="button"
              disabled={product.stock <= 0}
              onClick={() => {
                addToCart(product, quantity, activeColor);
                navigate('/checkout');
              }}
              className="w-full rounded-xl bg-slate-900 dark:bg-white px-5 py-3.5 text-sm font-semibold text-white dark:text-[#080A12] hover:opacity-90 disabled:opacity-40 transition-opacity"
            >
              Buy Now
            </button>
          </div>

          <div className="space-y-2 border-t border-slate-100 dark:border-white/10 pt-4 text-xs text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-2">
              <Truck className="h-4 w-4 text-[#00C8FF]" />
              <span>Tracked courier dispatch within 24 hours · USA, UK, CA, AU & Global</span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#7C3AED]" />
              <span>2-year international hardware replacement warranty</span>
            </div>
          </div>
        </div>
      </div>

      {/* Technical Specifications */}
      <section className="mt-16 border-t border-slate-200 dark:border-white/10 pt-12">
        <h2 className="font-display text-2xl font-bold text-slate-950 dark:text-white">Technical Specifications</h2>
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {product.specs.map((spec) => (
            <div
              key={spec.label}
              className="rounded-xl border border-slate-200 dark:border-white/10 bg-[#F3F4F6]/60 dark:bg-[#0F1320] p-4"
            >
              <div className="text-xs text-slate-500 dark:text-slate-400">{spec.label}</div>
              <div className="mt-1 font-mono text-sm font-semibold text-slate-950 dark:text-white">{spec.value}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Customer Reviews + Write Review */}
      <section className="mt-16 border-t border-slate-200 dark:border-white/10 pt-12">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-5">
            <h2 className="font-display text-2xl font-bold text-slate-950 dark:text-white">
              Customer Reviews ({reviews.length})
            </h2>
            {reviews.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">No reviews yet. Be the first to review this device.</p>
            ) : (
              <div className="space-y-4">
                {reviews.map((r) => (
                  <div
                    key={r.id}
                    className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0F1320] p-5"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1 text-amber-400">
                        {Array.from({ length: r.rating }).map((_, idx) => (
                          <Star key={idx} className="h-3.5 w-3.5 fill-current" />
                        ))}
                      </div>
                      <span className="text-xs text-slate-500 dark:text-slate-400">Verified Buyer</span>
                    </div>
                    <h3 className="mt-2 font-display text-base font-semibold text-slate-950 dark:text-white">{r.title}</h3>
                    <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">{r.comment}</p>
                    <div className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                      {r.authorName} · {r.authorLocation}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-5">
            <form
              onSubmit={submitReview}
              className="rounded-2xl border border-slate-200 dark:border-white/10 bg-[#F3F4F6] dark:bg-[#0F1320] p-6 space-y-4"
            >
              <h3 className="font-display text-lg font-bold text-slate-950 dark:text-white">Write a Review</h3>
              <input
                type="text"
                required
                placeholder="Your name"
                value={revName}
                onChange={(e) => setRevName(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#080A12] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="City, Country"
                  value={revLocation}
                  onChange={(e) => setRevLocation(e.target.value)}
                  className="rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#080A12] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                />
                <select
                  value={revRating}
                  onChange={(e) => setRevRating(Number(e.target.value))}
                  aria-label="Rating"
                  className="rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#080A12] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>
                      {n} Stars
                    </option>
                  ))}
                </select>
              </div>
              <input
                type="text"
                required
                placeholder="Review headline"
                value={revTitle}
                onChange={(e) => setRevTitle(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#080A12] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
              />
              <textarea
                required
                rows={3}
                placeholder="Share your experience with build quality and performance..."
                value={revComment}
                onChange={(e) => setRevComment(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#080A12] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
              />
              <button
                type="submit"
                disabled={revSubmitting}
                className="w-full rounded-xl bg-[#7C3AED] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#6D28D9] disabled:opacity-50"
              >
                {revSubmitting ? 'Publishing...' : 'Submit Review'}
              </button>
              {revMessage && <p className="text-xs font-medium text-[#0284C7] dark:text-[#00C8FF]">{revMessage}</p>}
            </form>
          </div>
        </div>
      </section>

      {/* Related & Recently Viewed */}
      {related.length > 0 && (
        <section className="mt-16 border-t border-slate-200 dark:border-white/10 pt-12">
          <h2 className="font-display text-2xl font-bold text-slate-950 dark:text-white">Related Hardware</h2>
          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {recentProducts.length > 0 && (
        <section className="mt-16 border-t border-slate-200 dark:border-white/10 pt-12">
          <h2 className="font-display text-2xl font-bold text-slate-950 dark:text-white">Recently Viewed</h2>
          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-3">
            {recentProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
