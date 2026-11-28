import { CheckCircle2, ChevronDown, Mail, MapPin, MessageSquare } from 'lucide-react';
import React, { useState } from 'react';
import { PageAmbient3D } from '../components/three/PageAmbient3D';

const FAQS = [
  {
    q: 'How fast do orders ship to the USA, UK, Canada, and Australia?',
    a: 'Global Tracked Air arrives in 5–8 business days (free over $150), while DHL Express Courier delivers in 2–4 business days (free over $300).',
  },
  {
    q: 'Are NEXORA 3D devices unlocked for international carriers?',
    a: 'Yes. All NEXORA smartphones and cellular wearables ship factory-unlocked with global 5G sub-6GHz and dual-eSIM compatibility.',
  },
  {
    q: 'How do warranty claims and returns work?',
    a: 'Every product includes a 30-day open-box return window and a 24-month hardware replacement warranty managed through our Support Portal.',
  },
  {
    q: 'Do you support Shopify B2B or wholesale dropshipping partners?',
    a: 'Yes. Our platform natively synchronizes catalogs, live inventory counts, and order forwarding via Shopify Admin API.',
  },
];

export function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setStatus(null);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, subject, message }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        setStatus({ type: 'err', text: data.error || 'Could not send message.' });
      } else {
        setStatus({ type: 'ok', text: data.message || 'Message received.' });
        setName('');
        setEmail('');
        setSubject('');
        setMessage('');
      }
    } catch {
      setStatus({ type: 'err', text: 'Network error. Please try again.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 space-y-14">
      <section className="grid grid-cols-1 items-center gap-6 rounded-3xl border border-slate-200 dark:border-white/10 bg-[#F3F4F6] dark:bg-[#0D111E] p-6 sm:p-10 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-3">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#7C3AED] dark:text-[#00C8FF]">
            Global Concierge & Engineering Support
          </p>
          <h1 className="font-display text-3xl font-bold text-slate-950 dark:text-white sm:text-5xl">
            Contact NEXORA 3D
          </h1>
          <p className="max-w-xl text-sm text-slate-600 dark:text-slate-300">
            Questions about hardware specifications, international customs clearance, or enterprise orders? Reach our
            specialists directly.
          </p>
        </div>
        <div className="lg:col-span-5 h-52">
          <PageAmbient3D variant="contact" className="h-full w-full" />
        </div>
      </section>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        {/* Contact Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 space-y-4 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0F1320] p-6 sm:p-8"
        >
          <h2 className="font-display text-2xl font-bold text-slate-950 dark:text-white">Send a Message</h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your full name"
                className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#080A12] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@domain.com"
                className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#080A12] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">Subject</label>
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Order inquiry, technical specs, or partnership"
              className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#080A12] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">Message</label>
            <textarea
              required
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="How can our hardware specialists help?"
              className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#080A12] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="rounded-xl bg-[#7C3AED] px-6 py-3 text-sm font-semibold text-white hover:bg-[#6D28D9] disabled:opacity-50"
          >
            {submitting ? 'Sending...' : 'Submit Inquiry'}
          </button>

          {status && (
            <p
              className={`flex items-center gap-2 text-xs font-medium ${
                status.type === 'ok' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'
              }`}
            >
              {status.type === 'ok' && <CheckCircle2 className="h-4 w-4" />}
              <span>{status.text}</span>
            </p>
          )}
        </form>

        {/* Direct Info + FAQ */}
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0F1320] p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white">Direct Support Channels</h2>
            <div className="space-y-3 text-sm text-slate-600 dark:text-slate-300">
              <div className="flex items-center gap-3">
                <Mail className="h-4 w-4 text-[#00C8FF] shrink-0" />
                <span>support@nexora3d.store</span>
              </div>
              <div className="flex items-center gap-3">
                <MessageSquare className="h-4 w-4 text-[#7C3AED] shrink-0" />
                <span>Average response under 4 business hours</span>
              </div>
              <div className="flex items-center gap-3">
                <MapPin className="h-4 w-4 text-[#00C8FF] shrink-0" />
                <span>Fulfillment Hubs: San Francisco · London · Toronto · Sydney</span>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0F1320] p-6 space-y-3">
            <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white">
              Frequently Asked Questions
            </h2>
            <div className="divide-y divide-slate-200 dark:divide-white/10">
              {FAQS.map((item, idx) => (
                <div key={item.q} className="py-3">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                    className="flex w-full items-center justify-between gap-2 text-left text-sm font-semibold text-slate-900 dark:text-white"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 transition-transform ${openFaq === idx ? 'rotate-180' : ''}`}
                    />
                  </button>
                  {openFaq === idx && (
                    <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">{item.a}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
