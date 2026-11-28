import { CurrencyCode, ShippingMethodId } from '../types/store';

export const CURRENCY_CONFIG: Record<CurrencyCode, { symbol: string; rate: number; label: string; market: string }> = {
  USD: { symbol: '$', rate: 1, label: 'USD', market: 'United States' },
  GBP: { symbol: '£', rate: 0.79, label: 'GBP', market: 'United Kingdom' },
  CAD: { symbol: 'CA$', rate: 1.38, label: 'CAD', market: 'Canada' },
  AUD: { symbol: 'A$', rate: 1.52, label: 'AUD', market: 'Australia' },
};

export function formatPrice(amountUsd: number, currency: CurrencyCode = 'USD'): string {
  const cfg = CURRENCY_CONFIG[currency];
  const converted = amountUsd * cfg.rate;
  return `${cfg.symbol}${converted.toLocaleString('en-US', {
    minimumFractionDigits: converted % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export const SHIPPING_METHODS: Array<{
  id: ShippingMethodId;
  name: string;
  eta: string;
  baseCostUsd: number;
  freeOverUsd: number | null;
}> = [
  {
    id: 'standard',
    name: 'Global Tracked Air',
    eta: '5–8 business days',
    baseCostUsd: 12,
    freeOverUsd: 150,
  },
  {
    id: 'express',
    name: 'DHL Express Courier',
    eta: '2–4 business days',
    baseCostUsd: 18,
    freeOverUsd: 300,
  },
  {
    id: 'priority',
    name: 'Priority Insured Air Freight',
    eta: '1–2 business days',
    baseCostUsd: 35,
    freeOverUsd: null,
  },
];

export function computeShippingCost(subtotalUsd: number, method: ShippingMethodId): number {
  const found = SHIPPING_METHODS.find((m) => m.id === method) || SHIPPING_METHODS[0];
  if (found.freeOverUsd !== null && subtotalUsd >= found.freeOverUsd) {
    return 0;
  }
  return found.baseCostUsd;
}
