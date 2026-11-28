import { ArrowRight, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { formatPrice } from '../../utils/currency';

export function SearchModal() {
  const { searchModalOpen, setSearchModalOpen, products, navigate, currency } = useStore();
  const [query, setQuery] = useState('');

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products.slice(0, 5);
    return products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.categoryName.toLowerCase().includes(q) ||
          p.shortDescription.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [query, products]);

  if (!searchModalOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Search NEXORA 3D hardware"
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 px-4 pt-20"
      onClick={() => setSearchModalOpen(false)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#0D101B] shadow-2xl"
      >
        <div className="flex items-center gap-3 border-b border-slate-200 dark:border-white/10 px-4 py-3.5">
          <Search className="h-5 w-5 text-[#7C3AED] dark:text-[#00C8FF]" />
          <input
            type="search"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search smartphones, smart watches, headphones, gaming gear..."
            className="flex-1 bg-transparent text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setSearchModalOpen(false)}
            aria-label="Close search"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-white/5 max-h-96 overflow-y-auto">
          {matches.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              No matching hardware found for "{query}".
            </div>
          ) : (
            matches.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setSearchModalOpen(false);
                  navigate(`/product/${p.slug}`);
                }}
                className="flex w-full items-center justify-between gap-4 px-5 py-3.5 text-left hover:bg-slate-50 dark:hover:bg-white/5 transition-colors"
              >
                <div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-white">{p.name}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {p.categoryName} · {p.brand}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-white">
                    {formatPrice(p.price, currency)}
                  </span>
                  <ArrowRight className="h-4 w-4 text-slate-400" />
                </div>
              </button>
            ))
          )}
        </div>

        <div className="border-t border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#080A12] px-5 py-3 flex justify-between items-center">
          <span className="text-xs text-slate-500 dark:text-slate-400">{matches.length} results shown</span>
          <button
            type="button"
            onClick={() => {
              setSearchModalOpen(false);
              navigate(`/shop?search=${encodeURIComponent(query)}`);
            }}
            className="text-xs font-semibold text-[#7C3AED] dark:text-[#00C8FF] hover:underline"
          >
            View all in Shop
          </button>
        </div>
      </div>
    </div>
  );
}
