import { Eye, Heart, ShoppingBag, Star } from 'lucide-react';
import React, { useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { Product } from '../../types/store';
import { formatPrice } from '../../utils/currency';
import { ProductVisualFallback } from './ProductVisualFallback';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { navigate, currency, wishlist, toggleWishlist, addToCart, setQuickViewProduct } = useStore();
  const [imgError, setImgError] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const isWishlisted = wishlist.includes(product.id);
  const primaryImage = product.images[0];
  const showImage = Boolean(primaryImage) && !imgError;

  const onMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -py * 6, ry: px * 6 });
  };

  const onMouseLeave = () => setTilt({ rx: 0, ry: 0 });

  return (
    <article
      onMouseMove={onMouseMove}
      onMouseLeave={onMouseLeave}
      style={{
        transform: `perspective(1000px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
        transition: 'transform 180ms cubic-bezier(0.16, 1, 0.3, 1)',
      }}
      className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0F1320] hover:-translate-y-0.5 hover:shadow-xl hover:shadow-slate-900/5 dark:hover:shadow-[#7C3AED]/10"
    >
      {/* Product Media Area (65%-75% visual focus) */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F3F4F6] dark:bg-[#131829]">
        <a
          href={`/product/${product.slug}`}
          onClick={(e) => {
            e.preventDefault();
            navigate(`/product/${product.slug}`);
          }}
          className="block h-full w-full"
        >
          {showImage ? (
            <img
              src={primaryImage}
              alt={product.name}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <ProductVisualFallback
              modelType={product.modelType}
              name={product.name}
              accentHex={product.colors[0]?.hex}
            />
          )}
        </a>

        {/* Clean Action Icons (Top Right) */}
        <div className="absolute top-3 right-3 z-10 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setQuickViewProduct(product)}
            aria-label={`Quick view ${product.name}`}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200/80 dark:border-white/15 bg-white/90 dark:bg-[#080A12]/85 text-slate-700 dark:text-slate-200 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 hover:text-[#7C3AED] dark:hover:text-[#00C8FF] transition-all"
          >
            <Eye className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => toggleWishlist(product.id)}
            aria-label={isWishlisted ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
            className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors ${
              isWishlisted
                ? 'border-[#7C3AED] bg-[#7C3AED] text-white'
                : 'border-slate-200/80 dark:border-white/15 bg-white/90 dark:bg-[#080A12]/85 text-slate-700 dark:text-slate-200 hover:text-[#7C3AED]'
            }`}
          >
            <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-current' : ''}`} />
          </button>
        </div>
      </div>

      {/* Card Body (Zero-pill clean unboxed metadata) */}
      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>{product.categoryName}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
              {product.rating.toFixed(1)}
            </span>
            <span aria-hidden="true">·</span>
            <span>{product.stock > 0 ? 'In Stock' : 'Backorder'}</span>
          </div>

          <h3 className="mt-2 font-display text-base font-semibold text-slate-900 dark:text-white leading-snug">
            <a
              href={`/product/${product.slug}`}
              onClick={(e) => {
                e.preventDefault();
                navigate(`/product/${product.slug}`);
              }}
              className="hover:text-[#7C3AED] dark:hover:text-[#00C8FF] transition-colors"
            >
              {product.name}
            </a>
          </h3>

          <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400 line-clamp-2">
            {product.shortDescription}
          </p>
        </div>

        <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-100 dark:border-white/10 pt-4">
          <div className="flex items-baseline gap-2 tabular-nums">
            <span className="font-mono text-base font-bold text-slate-950 dark:text-white">
              {formatPrice(product.price, currency)}
            </span>
            {product.compareAtPrice && product.compareAtPrice > product.price && (
              <span className="font-mono text-xs text-slate-400 line-through">
                {formatPrice(product.compareAtPrice, currency)}
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={product.stock <= 0}
            onClick={() => addToCart(product, 1, product.colors[0])}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 dark:bg-[#7C3AED] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#7C3AED] dark:hover:bg-[#6D28D9] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span>Add</span>
          </button>
        </div>
      </div>
    </article>
  );
}
