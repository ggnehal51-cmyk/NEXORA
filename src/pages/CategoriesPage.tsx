import { ArrowRight } from 'lucide-react';
import { ProductCard } from '../components/product/ProductCard';
import { PageAmbient3D } from '../components/three/PageAmbient3D';
import { useStore } from '../context/StoreContext';

interface CategoriesPageProps {
  activeSlug?: string;
}

export function CategoriesPage({ activeSlug }: CategoriesPageProps) {
  const { categories, products, navigate } = useStore();

  const currentCategory = activeSlug ? categories.find((c) => c.slug === activeSlug) : undefined;
  const filteredProducts = currentCategory
    ? products.filter((p) => p.categorySlug === currentCategory.slug)
    : products;

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6">
      {/* Category Identity Hero with Unique 3D Model Showcase */}
      <section className="grid grid-cols-1 items-center gap-8 overflow-hidden rounded-3xl border border-slate-200 dark:border-white/10 bg-[#F3F4F6] dark:bg-[#0D111E] p-6 sm:p-10 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-4">
          <p
            className="text-xs font-semibold uppercase tracking-widest"
            style={{ color: currentCategory?.accentHex || '#00C8FF' }}
          >
            {currentCategory ? `${currentCategory.name} Division` : 'NEXORA 3D Hardware Divisions'}
          </p>
          <h1 className="font-display text-3xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-5xl">
            {currentCategory ? currentCategory.name : 'Explore All Categories'}
          </h1>
          <p className="max-w-xl text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:text-base">
            {currentCategory
              ? currentCategory.description
              : 'Every NEXORA 3D product line is engineered with bespoke materials—titanium, zirconia ceramic, anodized aluminum, and smoked polycarbonate.'}
          </p>

          {/* Category Switcher Tabs */}
          <div className="flex flex-wrap gap-2 pt-2">
            <button
              type="button"
              onClick={() => navigate('/categories')}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                !currentCategory
                  ? 'bg-[#7C3AED] text-white'
                  : 'border border-slate-300 dark:border-white/15 bg-white dark:bg-white/5 text-slate-700 dark:text-slate-300'
              }`}
            >
              All Divisions
            </button>
            {categories.map((cat) => (
              <button
                key={cat.slug}
                type="button"
                onClick={() => navigate(`/categories/${cat.slug}`)}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                  currentCategory?.slug === cat.slug
                    ? 'bg-[#7C3AED] text-white'
                    : 'border border-slate-300 dark:border-white/15 bg-white dark:bg-white/5 text-slate-700 dark:text-slate-300 hover:border-[#00C8FF]'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 h-64 sm:h-72">
          <PageAmbient3D
            variant="category"
            modelType={currentCategory?.modelType || 'headphones'}
            accentHex={currentCategory?.accentHex || '#7C3AED'}
            className="h-full w-full"
          />
        </div>
      </section>

      {/* Division Cards when viewing All */}
      {!currentCategory && (
        <section className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => (
            <div
              key={cat.slug}
              className="group overflow-hidden rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0F1320] flex flex-col"
            >
              <div className="aspect-[16/10] w-full overflow-hidden bg-slate-100 dark:bg-[#131829]">
                <img
                  src={cat.heroImage}
                  alt={cat.name}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div className="flex flex-1 flex-col justify-between p-6">
                <div>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {cat.productCount ?? 0} Products · {cat.tagline}
                  </span>
                  <h2 className="mt-1.5 font-display text-xl font-bold text-slate-950 dark:text-white">
                    {cat.name}
                  </h2>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{cat.description}</p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate(`/categories/${cat.slug}`)}
                  className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#7C3AED] dark:text-[#00C8FF] hover:underline self-start"
                >
                  <span>Enter {cat.name}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </section>
      )}

      {/* Filtered Category Showcase */}
      <section className="mt-12">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold text-slate-950 dark:text-white">
            {currentCategory ? `${currentCategory.name} Lineup` : 'Featured Hardware Across Divisions'}
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {filteredProducts.length} Devices
          </span>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredProducts.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>
    </div>
  );
}
