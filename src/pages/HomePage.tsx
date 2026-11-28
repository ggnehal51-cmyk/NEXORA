import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight, CheckCircle2, Globe2, ShieldCheck, Star, Truck } from 'lucide-react';
import { motion } from 'motion/react';
import React, { useEffect, useRef, useState } from 'react';
import { ProductCard } from '../components/product/ProductCard';
import { Hero3DCanvas } from '../components/three/Hero3DCanvas';
import { useStore } from '../context/StoreContext';

gsap.registerPlugin(ScrollTrigger);

export function HomePage() {
  const { products, categories, navigate, loadingCatalog } = useStore();
  const [collectionTab, setCollectionTab] = useState<'trending' | 'bestsellers' | 'featured'>('trending');
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterStatus, setNewsletterStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [submittingNews, setSubmittingNews] = useState(false);

  const showcaseRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      if (showcaseRef.current) {
        gsap.fromTo(
          showcaseRef.current.querySelectorAll('.gsap-reveal-card'),
          { y: 24, opacity: 0.85 },
          {
            y: 0,
            opacity: 1,
            duration: 0.65,
            stagger: 0.08,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: showcaseRef.current,
              start: 'top 85%',
              once: true,
            },
          }
        );
      }
    });
    return () => ctx.revert();
  }, [collectionTab, products.length]);

  const activeProducts = products
    .filter((p) => {
      if (collectionTab === 'trending') return p.trending;
      if (collectionTab === 'bestsellers') return p.bestSeller;
      return p.featured;
    })
    .slice(0, 6);

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingNews(true);
    setNewsletterStatus(null);
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: newsletterEmail }),
      });
      const data = (await res.json()) as { subscribed?: boolean; message?: string; error?: string };
      if (!res.ok) {
        setNewsletterStatus({ type: 'err', text: data.error || 'Subscription failed.' });
      } else {
        setNewsletterStatus({ type: 'ok', text: data.message || 'Subscribed.' });
        setNewsletterEmail('');
      }
    } catch {
      setNewsletterStatus({ type: 'err', text: 'Network error. Please try again.' });
    } finally {
      setSubmittingNews(false);
    }
  };

  return (
    <div>
      {/* HERO SECTION */}
      <section className="relative overflow-hidden border-b border-slate-200 dark:border-white/10 bg-white dark:bg-[#080A12]">
        <div className="pointer-events-none absolute -top-24 left-1/4 h-96 w-96 rounded-full bg-[#7C3AED]/15 blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 right-1/4 h-96 w-96 rounded-full bg-[#00C8FF]/15 blur-3xl" />

        <div className="mx-auto grid max-w-[1280px] grid-cols-1 items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:py-20">
          <motion.div
            initial={{ opacity: 0.9, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
            className="lg:col-span-6 space-y-6"
          >
            <p className="text-xs font-semibold tracking-widest uppercase text-[#7C3AED] dark:text-[#00C8FF]">
              NEXORA 3D Flagship Hardware · Global Express
            </p>

            <h1
              className="font-display text-4xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-5xl lg:text-6xl leading-[1.06]"
              style={{ textWrap: 'balance' }}
            >
              DISCOVER THE FUTURE OF TECHNOLOGY
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-slate-600 dark:text-slate-300 sm:text-lg">
              Next-Generation Gadgets. Extraordinary Experiences. Inspect aerospace titanium smartphones, sapphire
              wearables, and planar audio hardware in real-time interactive 3D before express doorstep dispatch.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={() => navigate('/shop')}
                className="inline-flex items-center gap-2 rounded-xl bg-[#7C3AED] px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-[#7C3AED]/25 hover:bg-[#6D28D9] transition-colors whitespace-nowrap"
              >
                <span>Explore Products</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/product/nexora-x1-titanium')}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 dark:border-white/20 bg-white dark:bg-white/5 px-6 py-3.5 text-sm font-semibold text-slate-900 dark:text-white hover:border-[#00C8FF] transition-colors whitespace-nowrap"
              >
                <span>Shop Now</span>
              </button>
            </div>

            <div className="grid grid-cols-3 gap-4 border-t border-slate-200 dark:border-white/10 pt-6 text-xs text-slate-600 dark:text-slate-400">
              <div className="flex items-center gap-2">
                <Globe2 className="h-4 w-4 text-[#00C8FF] shrink-0" />
                <span>USA · UK · CA · AU</span>
              </div>
              <div className="flex items-center gap-2">
                <Truck className="h-4 w-4 text-[#7C3AED] shrink-0" />
                <span>2–4 Day Express</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#00C8FF] shrink-0" />
                <span>2-Year Warranty</span>
              </div>
            </div>
          </motion.div>

          {/* Interactive 3D Floating Smartphone Canvas */}
          <div className="lg:col-span-6 h-[420px] sm:h-[500px] lg:h-[560px] w-full rounded-3xl border border-slate-200/80 dark:border-white/10 bg-slate-100/80 dark:bg-[#0B0E18] overflow-hidden relative">
            <Hero3DCanvas />
            <div className="pointer-events-none absolute bottom-4 left-5 right-5 flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
              <span>NEXORA X1 Titanium · Interactive 3D</span>
              <span className="font-mono">$1,199 USD</span>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURED CATEGORIES */}
      <section className="mx-auto max-w-[1280px] px-4 py-16 sm:px-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-3xl">
              Precision Hardware Categories
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
              Dedicated 3D showrooms across flagship personal computing, acoustics, and smart living.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/categories')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#7C3AED] dark:text-[#00C8FF] hover:underline whitespace-nowrap"
          >
            <span>All Categories</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {categories.slice(0, 6).map((cat) => (
            <button
              key={cat.slug}
              type="button"
              onClick={() => navigate(`/categories/${cat.slug}`)}
              className="group relative flex items-center gap-4 overflow-hidden rounded-2xl border border-slate-200 dark:border-white/10 bg-[#F3F4F6] dark:bg-[#0F1320] p-4 text-left hover:border-[#7C3AED]/60 dark:hover:border-[#00C8FF]/60 transition-all"
            >
              <div className="h-20 w-24 shrink-0 overflow-hidden rounded-xl bg-slate-200 dark:bg-[#161B2E]">
                <img
                  src={cat.heroImage}
                  alt={cat.name}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {cat.productCount ?? 0} Devices
                </div>
                <h3 className="mt-0.5 font-display text-base font-semibold text-slate-900 dark:text-white truncate">
                  {cat.name}
                </h3>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 line-clamp-1">{cat.tagline}</p>
              </div>
              <ArrowRight className="h-4 w-4 text-slate-400 group-hover:translate-x-0.5 group-hover:text-[#7C3AED] dark:group-hover:text-[#00C8FF] transition-all shrink-0" />
            </button>
          ))}
        </div>
      </section>

      {/* TRENDING / BEST SELLERS / FEATURED SHOWCASE */}
      <section ref={showcaseRef} className="border-y border-slate-200 dark:border-white/10 bg-[#F3F4F6]/60 dark:bg-[#0B0E18]">
        <div className="mx-auto max-w-[1280px] px-4 py-16 sm:px-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-3xl">
                Curated Releases
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Hover for 3D tilt or open any device to inspect its exploded architecture.
              </p>
            </div>

            <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#121728] p-1 self-start">
              {(
                [
                  { id: 'trending', label: 'Trending Now' },
                  { id: 'bestsellers', label: 'Best Sellers' },
                  { id: 'featured', label: 'Flagships' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCollectionTab(tab.id)}
                  className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                    collectionTab === tab.id
                      ? 'bg-[#7C3AED] text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {loadingCatalog ? (
            <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-80 rounded-2xl border border-slate-200 dark:border-white/10 bg-white/60 dark:bg-white/5 animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {activeProducts.map((p) => (
                <div key={p.id} className="gsap-reveal-card">
                  <ProductCard product={p} />
                </div>
              ))}
            </div>
          )}

          <div className="mt-10 flex justify-center">
            <button
              type="button"
              onClick={() => navigate('/shop')}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#121728] px-6 py-3 text-sm font-semibold text-slate-900 dark:text-white hover:border-[#7C3AED] dark:hover:border-[#00C8FF] transition-colors"
            >
              <span>View Complete Marketplace ({products.length} Products)</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* VERIFIED CUSTOMER REVIEWS & NEWSLETTER */}
      <section className="mx-auto max-w-[1280px] px-4 py-16 sm:px-6">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-6">
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-3xl">
              Verified Global Customers
            </h2>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              {[
                {
                  name: 'Marcus Vance',
                  location: 'San Francisco, USA · NEXORA X1 Titanium',
                  quote:
                    'Inspecting the camera island in 3D convinced me immediately. Delivered to California in 72 hours with full DHL telemetry.',
                },
                {
                  name: 'Elena Rostova',
                  location: 'London, UK · Sonus Reference One',
                  quote:
                    'Machined aluminum tolerances rival heritage hi-fi brands twice the price. USB-C lossless playback is crystal clear.',
                },
                {
                  name: 'Liam Takahashi',
                  location: 'Toronto, Canada · Chronos Ultra Watch S3',
                  quote:
                    'Sapphire crystal remains flawless after six months of daily wear and alpine cycling.',
                },
                {
                  name: 'Clara Bennett',
                  location: 'Sydney, Australia · Aether Pods Prism',
                  quote:
                    'The translucent charging case and copper coil visibility look extraordinary on my studio desk.',
                },
              ].map((rev) => (
                <div
                  key={rev.name}
                  className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0F1320] p-5"
                >
                  <div className="flex items-center gap-1 text-amber-400">
                    {[0, 1, 2, 3, 4].map((i) => (
                      <Star key={i} className="h-3.5 w-3.5 fill-current" />
                    ))}
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300">"{rev.quote}"</p>
                  <div className="mt-4 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-semibold text-slate-900 dark:text-white">{rev.name}</span>
                    <span aria-hidden="true"> · </span>
                    <span>{rev.location}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Newsletter Card */}
          <div className="lg:col-span-5 flex flex-col justify-center rounded-2xl border border-slate-200 dark:border-white/10 bg-[#F3F4F6] dark:bg-[#0F1320] p-8">
            <h3 className="font-display text-2xl font-bold text-slate-950 dark:text-white">
              Hardware Drop Briefings
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Receive early access to limited titanium batches, firmware releases, and member launch codes (such as
              NEXORA10).
            </p>
            <form onSubmit={handleNewsletter} className="mt-6 space-y-3">
              <label htmlFor="home-newsletter-email" className="sr-only">
                Email address
              </label>
              <input
                id="home-newsletter-email"
                type="email"
                required
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="you@domain.com"
                className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#080A12] px-4 py-3 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#7C3AED]"
              />
              <button
                type="submit"
                disabled={submittingNews}
                className="w-full rounded-xl bg-[#7C3AED] px-5 py-3 text-sm font-semibold text-white hover:bg-[#6D28D9] disabled:opacity-50 transition-colors"
              >
                {submittingNews ? 'Subscribing...' : 'Subscribe to Releases'}
              </button>
            </form>
            {newsletterStatus && (
              <p
                className={`mt-3 flex items-center gap-1.5 text-xs font-medium ${
                  newsletterStatus.type === 'ok' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'
                }`}
              >
                {newsletterStatus.type === 'ok' && <CheckCircle2 className="h-4 w-4 shrink-0" />}
                <span>{newsletterStatus.text}</span>
              </p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
