import { Search, SlidersHorizontal, Star } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { ProductCard } from '../components/product/ProductCard';
import { PageAmbient3D } from '../components/three/PageAmbient3D';
import { useStore } from '../context/StoreContext';

export function ShopPage() {
  const { products, categories, currentPath } = useStore();
  const initialQuery = useMemo(() => {
    const idx = currentPath.indexOf('?');
    if (idx === -1) return '';
    return new URLSearchParams(currentPath.slice(idx)).get('search') || '';
  }, [currentPath]);

  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [search, setSearch] = useState(initialQuery);
  const [sort, setSort] = useState<'featured' | 'price_asc' | 'price_desc' | 'rating' | 'newest'>('featured');
  const [minRating, setMinRating] = useState<number>(0);
  const [visibleCount, setVisibleCount] = useState<number>(6);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    if (initialQuery) setSearch(initialQuery);
  }, [initialQuery]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = products.filter((p) => {
      if (selectedCategory !== 'all' && p.categorySlug !== selectedCategory) return false;
      if (minRating > 0 && p.rating < minRating) return false;
      if (
        q &&
        !p.name.toLowerCase().includes(q) &&
        !p.brand.toLowerCase().includes(q) &&
        !p.shortDescription.toLowerCase().includes(q) &&
        !p.categoryName.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    const sorted = [...list];
    if (sort === 'price_asc') sorted.sort((a, b) => a.price - b.price);
    else if (sort === 'price_desc') sorted.sort((a, b) => b.price - a.price);
    else if (sort === 'rating') sorted.sort((a, b) => b.rating - a.rating);
    else if (sort === 'newest') sorted.sort((a, b) => b.id - a.id);
    return sorted;
  }, [products, selectedCategory, search, minRating, sort]);

  const displayed = filtered.slice(0, visibleCount);

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6">
      {/* Shop 3D Banner */}
      <section className="grid grid-cols-1 items-center gap-6 overflow-hidden rounded-2xl border border-slate-200 dark:border-white/10 bg-[#F3F4F6] dark:bg-[#0D111E] p-6 sm:p-8 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-3">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#7C3AED] dark:text-[#00C8FF]">
            NEXORA 3D Marketplace
          </p>
          <h1 className="font-display text-3xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-4xl">
            Engineered Electronics Catalog
          </h1>
          <p className="max-w-xl text-sm text-slate-600 dark:text-slate-300">
            Filter by device class, minimum customer rating, or keyword. Every product supports interactive 360-degree 3D
            inspection and global insured delivery.
          </p>
        </div>
        <div className="lg:col-span-5 h-44 sm:h-52">
          <PageAmbient3D variant="shop" className="h-full w-full" />
        </div>
      </section>

      {/* Search & Sort Toolbar */}
      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setVisibleCount(6);
            }}
            placeholder="Search smartphones, earbuds, power cores..."
            className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0F1320] py-2.5 pr-4 pl-10 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#7C3AED]"
          />
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen((v) => !v)}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0F1320] px-4 py-2.5 text-xs font-semibold text-slate-800 dark:text-white lg:hidden"
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span>Filters</span>
          </button>

          <label htmlFor="shop-sort" className="sr-only">
            Sort products
          </label>
          <select
            id="shop-sort"
            value={sort}
            onChange={(e) => setSort(e.target.value as typeof sort)}
            className="rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0F1320] px-4 py-2.5 text-sm font-medium text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7C3AED]"
          >
            <option value="featured">Sort: Featured</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="rating">Highest Rated</option>
            <option value="newest">Newest Arrivals</option>
          </select>
        </div>
      </div>

      {/* Main Content Split: Category Sidebar + Grid */}
      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <aside
          className={`lg:col-span-3 space-y-6 ${mobileFiltersOpen ? 'block' : 'hidden lg:block'}`}
          aria-label="Product filters"
        >
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0F1320] p-5">
            <h2 className="font-display text-sm font-semibold text-slate-950 dark:text-white">Categories</h2>
            <div className="mt-3 space-y-1">
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('all');
                  setVisibleCount(6);
                }}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                  selectedCategory === 'all'
                    ? 'bg-[#7C3AED] text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5'
                }`}
              >
                <span>All Hardware</span>
                <span className="tabular-nums">{products.length}</span>
              </button>
              {categories.map((c) => (
                <button
                  key={c.slug}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(c.slug);
                    setVisibleCount(6);
                  }}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                    selectedCategory === c.slug
                      ? 'bg-[#7C3AED] text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5'
                  }`}
                >
                  <span className="truncate">{c.name}</span>
                  <span className="tabular-nums">{c.productCount ?? 0}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0F1320] p-5">
            <h2 className="font-display text-sm font-semibold text-slate-950 dark:text-white">Minimum Rating</h2>
            <div className="mt-3 space-y-1">
              {[
                { label: 'All Ratings', value: 0 },
                { label: '4.8 & Above', value: 4.8 },
                { label: '4.9 & Above', value: 4.9 },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setMinRating(opt.value)}
                  className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                    minRating === opt.value
                      ? 'bg-[#00C8FF]/15 text-[#0284C7] dark:text-[#00C8FF]'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5'
                  }`}
                >
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>
          </div>
        </aside>

        <div className="lg:col-span-9">
          <div className="mb-4 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="tabular-nums">
              Showing {displayed.length} of {filtered.length} products
            </span>
            {(selectedCategory !== 'all' || search || minRating > 0) && (
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('all');
                  setSearch('');
                  setMinRating(0);
                }}
                className="font-semibold text-[#7C3AED] dark:text-[#00C8FF] hover:underline"
              >
                Reset Filters
              </button>
            )}
          </div>

          {displayed.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0F1320] p-12 text-center">
              <p className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                No products match your active filters
              </p>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Try clearing your search query or selecting All Hardware.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {displayed.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}

          {visibleCount < filtered.length && (
            <div className="mt-10 flex justify-center">
              <button
                type="button"
                onClick={() => setVisibleCount((v) => v + 6)}
                className="rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0F1320] px-6 py-3 text-sm font-semibold text-slate-900 dark:text-white hover:border-[#7C3AED] transition-colors"
              >
                Load More Products ({filtered.length - visibleCount} remaining)
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
