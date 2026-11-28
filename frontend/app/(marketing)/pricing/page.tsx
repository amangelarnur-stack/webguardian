import type { Metadata } from 'next';
import Link from 'next/link';
import { Check, ChevronDown, Minus } from 'lucide-react';
import { PricingCard } from '../../../components/marketing/pricing-card';

export const metadata: Metadata = {
  title: 'Pricing — WebGuardian',
  description:
    'Simple, transparent pricing for website uptime, SSL, DNS, and performance monitoring.',
};

const PRICING_TIERS = [
  {
    name: 'Free',
    description: 'For personal sites and side projects getting started.',
    price: '$0',
    billingPeriod: '/mo',
    features: [
      '1 website monitored',
      '15-minute check interval',
      'Basic email alerts',
      '24-hour check history',
    ],
    ctaLabel: 'Start for Free',
    ctaHref: '/register',
    popular: false,
  },
  {
    name: 'Pro',
    description: 'For growing apps and production workloads that need fast alerts.',
    price: '$9',
    billingPeriod: '/mo',
    features: [
      '10 websites monitored',
      '1-minute check interval',
      'All alert channels (Slack, Discord, Webhook, Email)',
      '90-day check history',
      'SSL & DNS monitoring',
    ],
    ctaLabel: 'Start Pro Plan',
    ctaHref: '/register?plan=pro',
    popular: true,
  },
  {
    name: 'Business',
    description: 'For teams requiring maximum frequency, APIs, and SLA history.',
    price: '$29',
    billingPeriod: '/mo',
    features: [
      '50 websites monitored',
      '30-second check interval',
      'Priority support',
      '1-year check history',
      'Full API access',
      'Team members & roles',
    ],
    ctaLabel: 'Start Business Plan',
    ctaHref: '/register?plan=business',
    popular: false,
  },
] as const;

type ComparisonValue = string | boolean;

interface ComparisonRow {
  feature: string;
  free: ComparisonValue;
  pro: ComparisonValue;
  business: ComparisonValue;
}

const COMPARISON_ROWS: readonly ComparisonRow[] = [
  { feature: 'Monitored websites', free: '1', pro: '10', business: '50' },
  { feature: 'Check interval', free: '15 minutes', pro: '1 minute', business: '30 seconds' },
  { feature: 'Data retention history', free: '24 hours', pro: '90 days', business: '1 year' },
  { feature: 'Email alerts', free: true, pro: true, business: true },
  { feature: 'Slack, Discord & Webhooks', free: false, pro: true, business: true },
  { feature: 'SSL & DNS monitoring', free: false, pro: true, business: true },
  { feature: 'Content change detection', free: false, pro: true, business: true },
  { feature: 'REST API access', free: false, pro: false, business: true },
  { feature: 'Team members', free: '1 seat', pro: '1 seat', business: 'Up to 10 seats' },
  { feature: 'Support level', free: 'Community', pro: 'Standard', business: 'Priority' },
];

const FAQS = [
  {
    question: 'Can I upgrade or downgrade my plan at any time?',
    answer:
      'Yes. You can switch between Free, Pro, and Business anytime from your billing settings. Upgrades take effect immediately with prorated billing, and downgrades apply at the end of your current cycle.',
  },
  {
    question: 'Do I need a credit card to start on the Free plan?',
    answer:
      'No credit card is required. Sign up with your email and start monitoring your first website in under 60 seconds.',
  },
  {
    question: 'Which alert channels are included in Pro and Business?',
    answer:
      'Pro and Business support Email, Slack, Discord, Microsoft Teams, and custom JSON webhooks so you can connect PagerDuty, Opsgenie, or your own internal workflows.',
  },
  {
    question: 'How does WebGuardian prevent false-positive downtime alerts?',
    answer:
      'Whenever a monitor detects a failure from one region, WebGuardian immediately re-verifies from a second independent region before dispatching an incident alert.',
  },
  {
    question: 'What happens if I need to monitor more than 50 websites?',
    answer:
      'Reach out to our team via the Contact section on our About page and we will tailor a custom plan with higher monitor quotas and dedicated check nodes.',
  },
] as const;

function renderCellValue(value: ComparisonValue, highlight = false) {
  if (typeof value === 'boolean') {
    return value ? (
      <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-blue-50 text-blue-600">
        <Check className="h-4 w-4" aria-label="Included" />
      </span>
    ) : (
      <span className="inline-flex h-6 w-6 items-center justify-center text-slate-300">
        <Minus className="h-4 w-4" aria-label="Not included" />
      </span>
    );
  }

  return (
    <span className={highlight ? 'font-semibold text-slate-900' : 'text-slate-600'}>{value}</span>
  );
}

export default function PricingPage() {
  return (
    <div>
      {/* Header */}
      <section className="bg-gradient-to-b from-blue-50/70 via-white to-white pb-14 pt-16 sm:pt-24">
        <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
          <p className="text-sm font-semibold uppercase tracking-wider text-blue-600">Pricing</p>
          <h1 className="mt-2 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
            Simple, transparent pricing
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base text-slate-600 sm:text-lg">
            Start for free and scale your monitoring as your websites and engineering team grow. No
            hidden fees or surprise overages.
          </p>
        </div>
      </section>

      {/* Pricing Cards */}
      <section className="pb-20 pt-4">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-3">
            {PRICING_TIERS.map((tier) => (
              <PricingCard
                key={tier.name}
                name={tier.name}
                description={tier.description}
                price={tier.price}
                billingPeriod={tier.billingPeriod}
                features={tier.features}
                ctaLabel={tier.ctaLabel}
                ctaHref={tier.ctaHref}
                popular={tier.popular}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Feature Comparison Table */}
      <section className="border-t border-slate-100 bg-slate-50/60 py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Compare plans in detail
            </h2>
            <p className="mt-3 text-sm text-slate-600 sm:text-base">
              Every plan includes global HTTP/HTTPS monitoring and clean status reporting.
            </p>
          </div>

          <div className="mt-10 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80">
                    <th scope="col" className="px-6 py-4 font-semibold text-slate-900">
                      Feature
                    </th>
                    <th scope="col" className="px-6 py-4 text-center font-semibold text-slate-900">
                      Free
                    </th>
                    <th
                      scope="col"
                      className="bg-blue-50/60 px-6 py-4 text-center font-semibold text-blue-700"
                    >
                      Pro
                    </th>
                    <th scope="col" className="px-6 py-4 text-center font-semibold text-slate-900">
                      Business
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {COMPARISON_ROWS.map((row) => (
                    <tr key={row.feature} className="transition-colors hover:bg-slate-50/60">
                      <th scope="row" className="px-6 py-4 font-medium text-slate-800">
                        {row.feature}
                      </th>
                      <td className="px-6 py-4 text-center">{renderCellValue(row.free)}</td>
                      <td className="bg-blue-50/30 px-6 py-4 text-center">
                        {renderCellValue(row.pro, true)}
                      </td>
                      <td className="px-6 py-4 text-center">{renderCellValue(row.business)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="border-t border-slate-100 bg-white py-20">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Frequently asked questions
            </h2>
            <p className="mt-3 text-sm text-slate-600 sm:text-base">
              Have another question?{' '}
              <Link href="/about#contact" className="font-medium text-blue-600 hover:text-blue-700">
                Contact our team
              </Link>
              .
            </p>
          </div>

          <div className="mt-10 divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
            {FAQS.map((faq) => (
              <details key={faq.question} className="group px-6 py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-left text-base font-medium text-slate-900">
                  <span>{faq.question}</span>
                  <ChevronDown
                    className="h-5 w-5 shrink-0 text-slate-400 transition-transform duration-200 group-open:rotate-180 group-open:text-blue-600"
                    aria-hidden="true"
                  />
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">{faq.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
