import Link from 'next/link';
import { Check } from 'lucide-react';

export interface PricingCardProps {
  name: string;
  description: string;
  price: string;
  billingPeriod?: string;
  features: readonly string[];
  ctaLabel: string;
  ctaHref: string;
  popular?: boolean;
}

export function PricingCard({
  name,
  description,
  price,
  billingPeriod = '/mo',
  features,
  ctaLabel,
  ctaHref,
  popular = false,
}: PricingCardProps) {
  return (
    <div
      className={`relative flex flex-col rounded-2xl border bg-white p-8 transition-all duration-200 hover:-translate-y-1 hover:shadow-xl ${
        popular
          ? 'border-blue-600 shadow-lg shadow-blue-600/10 ring-1 ring-blue-600'
          : 'border-slate-200 shadow-sm hover:border-slate-300'
      }`}
    >
      {popular && (
        <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
          <span className="inline-flex items-center rounded-full bg-blue-600 px-3.5 py-1 text-xs font-semibold tracking-wide text-white shadow-sm">
            Most Popular
          </span>
        </div>
      )}

      <div>
        <h3 className="text-lg font-semibold text-slate-900">{name}</h3>
        <p className="mt-1.5 text-sm text-slate-600">{description}</p>

        <div className="mt-6 flex items-baseline gap-1">
          <span className="text-4xl font-bold tracking-tight text-slate-900">{price}</span>
          {billingPeriod && (
            <span className="text-sm font-medium text-slate-500">{billingPeriod}</span>
          )}
        </div>
      </div>

      <ul className="mt-8 flex-1 space-y-3.5 border-t border-slate-100 pt-6">
        {features.map((feature) => (
          <li key={feature} className="flex items-start gap-3 text-sm text-slate-700">
            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-600">
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <span>{feature}</span>
          </li>
        ))}
      </ul>

      <Link
        href={ctaHref}
        className={`mt-8 inline-flex w-full items-center justify-center rounded-xl px-4 py-3 text-sm font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 ${
          popular
            ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/25 hover:bg-blue-700'
            : 'border border-slate-200 bg-slate-50 text-slate-900 hover:border-slate-300 hover:bg-slate-100'
        }`}
      >
        {ctaLabel}
      </Link>
    </div>
  );
}
