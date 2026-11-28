import gsap from 'gsap';
import { Globe, Layers, Shield, Sparkles } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { PageAmbient3D } from '../components/three/PageAmbient3D';
import { useStore } from '../context/StoreContext';

export function AboutPage() {
  const { navigate } = useStore();
  const statsRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      if (statsRef.current) {
        gsap.fromTo(
          statsRef.current.querySelectorAll('.stat-item'),
          { y: 20, opacity: 0.8 },
          { y: 0, opacity: 1, duration: 0.6, stagger: 0.1, ease: 'power3.out' }
        );
      }
    });
    return () => ctx.revert();
  }, []);

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 space-y-16">
      {/* 3D Hero */}
      <section className="grid grid-cols-1 items-center gap-8 rounded-3xl border border-slate-200 dark:border-white/10 bg-[#F3F4F6] dark:bg-[#0D111E] p-6 sm:p-10 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-4">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#7C3AED] dark:text-[#00C8FF]">
            About NEXORA 3D
          </p>
          <h1 className="font-display text-3xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-5xl">
            Precision Hardware Built for Transparent Inspection
          </h1>
          <p className="max-w-xl text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:text-base">
            Founded with a singular conviction: buying flagship consumer technology online should never rely on
            compressed flat photos. NEXORA 3D combines aerospace materials, vetted global partner manufacturing, and
            real-time 3D engineering visualization.
          </p>
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="rounded-xl bg-[#7C3AED] px-6 py-3 text-sm font-semibold text-white hover:bg-[#6D28D9]"
          >
            Explore Hardware
          </button>
        </div>
        <div className="lg:col-span-5 h-64 sm:h-72">
          <PageAmbient3D variant="about" className="h-full w-full" />
        </div>
      </section>

      {/* Animated Statistics */}
      <section ref={statsRef} className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          { value: '45+', label: 'Countries Served', sub: 'USA, UK, CA, AU & EU' },
          { value: '99.4%', label: 'On-Time Dispatch', sub: '24-hour hub handoff' },
          { value: '360°', label: '3D Inspection', sub: 'Exploded PBR showrooms' },
          { value: '24 mo', label: 'Hardware Warranty', sub: 'Global courier replacement' },
        ].map((stat) => (
          <div
            key={stat.label}
            className="stat-item rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0F1320] p-6"
          >
            <div className="font-display text-3xl font-bold tabular-nums text-[#7C3AED] dark:text-[#00C8FF]">
              {stat.value}
            </div>
            <div className="mt-1 text-sm font-semibold text-slate-950 dark:text-white">{stat.label}</div>
            <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{stat.sub}</div>
          </div>
        ))}
      </section>

      {/* Brand Story & Mission */}
      <section className="grid grid-cols-1 gap-8 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0F1320] p-8 space-y-3">
          <h2 className="font-display text-2xl font-bold text-slate-950 dark:text-white">Our Brand Story</h2>
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            NEXORA 3D emerged from industrial designers and logistics engineers tired of opaque dropshipping storefronts
            and unverified electronics. By uniting direct-from-foundry inventory synchronization with real-time WebGL
            product inspection, customers examine chassis tolerances, port layouts, and internal architecture before
            placing an order.
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0F1320] p-8 space-y-3">
          <h2 className="font-display text-2xl font-bold text-slate-950 dark:text-white">Company Mission</h2>
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            To elevate global consumer electronics retail into an interactive engineering showroom—delivering flagship
            smartphones, wearables, spatial acoustics, and smart home hardware to North America, Europe, and Oceania
            with zero friction and complete supply-chain transparency.
          </p>
        </div>
      </section>

      {/* Why Choose Us */}
      <section className="space-y-6">
        <h2 className="font-display text-2xl font-bold text-slate-950 dark:text-white">Why Choose NEXORA 3D</h2>
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {[
            {
              icon: Layers,
              title: 'Exploded 3D Verification',
              desc: 'Rotate every flagship chassis 360° and separate internal induction coils, acoustic drivers, and OLED assemblies.',
            },
            {
              icon: Globe,
              title: 'Synchronized Global Hubs',
              desc: 'Automated Shopify & courier API synchronization keeps inventory accurate across regional distribution nodes.',
            },
            {
              icon: Shield,
              title: 'Stripe-Verified Security',
              desc: 'Every transaction is confirmed directly via encrypted payment gateway sessions with live carrier tracking.',
            },
          ].map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.title}
                className="rounded-2xl border border-slate-200 dark:border-white/10 bg-[#F3F4F6]/70 dark:bg-[#0F1320] p-6"
              >
                <Icon className="h-6 w-6 text-[#7C3AED] dark:text-[#00C8FF]" />
                <h3 className="mt-4 font-display text-lg font-semibold text-slate-950 dark:text-white">
                  {pillar.title}
                </h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{pillar.desc}</p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
