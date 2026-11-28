import { ArrowRight, ShoppingBag, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { ProductColorOption } from '../../types/store';
import { formatPrice } from '../../utils/currency';
import { Product3DViewer } from '../three/Product3DViewer';

export function QuickViewModal() {
  const { quickViewProduct, setQuickViewProduct, currency, addToCart, navigate } = useStore();
  const [selectedColor, setSelectedColor] = useState<ProductColorOption | null>(null);

  useEffect(() => {
    if (quickViewProduct) {
      setSelectedColor(quickViewProduct.colors[0] || { name: 'Standard', hex: '#8E9299' });
    }
  }, [quickViewProduct]);

  if (!quickViewProduct) return null;

  const activeColor = selectedColor || quickViewProduct.colors[0] || { name: 'Standard', hex: '#8E9299' };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Quick view ${quickViewProduct.name}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      onClick={() => setQuickViewProduct(null)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative grid w-full max-w-4xl grid-cols-1 overflow-hidden rounded-2xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#0D101B] shadow-2xl md:grid-cols-2"
      >
        <button
          type="button"
          onClick={() => setQuickViewProduct(null)}
          aria-label="Close quick view"
          className="absolute top-4 right-4 z-30 inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#131829] text-slate-700 dark:text-slate-200 hover:text-[#7C3AED]"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="p-4 bg-slate-50 dark:bg-[#080A12]">
          <Product3DViewer
            modelType={quickViewProduct.modelType}
            colorHex={activeColor.hex}
            productName={quickViewProduct.name}
            fallbackImage={quickViewProduct.images[0]}
            compact
          />
        </div>

        <div className="flex flex-col justify-between p-6 sm:p-8">
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {quickViewProduct.brand} · {quickViewProduct.categoryName}
            </div>
            <h2 className="mt-2 font-display text-2xl font-bold text-slate-900 dark:text-white">
              {quickViewProduct.name}
            </h2>
            <div className="mt-3 flex items-baseline gap-3 tabular-nums">
              <span className="font-mono text-2xl font-bold text-slate-950 dark:text-white">
                {formatPrice(quickViewProduct.price, currency)}
              </span>
              {quickViewProduct.compareAtPrice && (
                <span className="font-mono text-sm text-slate-400 line-through">
                  {formatPrice(quickViewProduct.compareAtPrice, currency)}
                </span>
              )}
            </div>
            <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {quickViewProduct.description}
            </p>

            {/* Color Finish Selector */}
            <div className="mt-5">
              <div className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Finish: <span className="text-slate-950 dark:text-white">{activeColor.name}</span>
              </div>
              <div className="mt-2 flex items-center gap-2.5">
                {quickViewProduct.colors.map((c) => (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => setSelectedColor(c)}
                    aria-label={c.name}
                    style={{ backgroundColor: c.hex }}
                    className={`h-7 w-7 rounded-full border-2 transition-transform ${
                      activeColor.name === c.name
                        ? 'scale-110 border-[#00C8FF] ring-2 ring-[#7C3AED]/40'
                        : 'border-slate-300 dark:border-white/25'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => {
                addToCart(quickViewProduct, 1, activeColor);
                setQuickViewProduct(null);
              }}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#7C3AED] px-5 py-3 text-sm font-semibold text-white hover:bg-[#6D28D9] transition-colors"
            >
              <ShoppingBag className="h-4 w-4" />
              <span>Add to Cart</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const slug = quickViewProduct.slug;
                setQuickViewProduct(null);
                navigate(`/product/${slug}`);
              }}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 dark:border-white/15 px-5 py-3 text-sm font-semibold text-slate-800 dark:text-white hover:bg-slate-100 dark:hover:bg-white/5 transition-colors"
            >
              <span>Full 3D Specs</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
