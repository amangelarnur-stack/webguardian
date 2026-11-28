import type { Metadata } from 'next';
import Link from 'next/link';
import {
  Activity,
  ArrowRight,
  Bell,
  CheckCircle2,
  FileSearch,
  Gauge,
  Globe,
  Lock,
  PlusCircle,
  SlidersHorizontal,
  Zap,
} from 'lucide-react';
import { FeatureCard } from '../../components/marketing/feature-card';

export const metadata: Metadata = {
  title: 'WebGuardian — Monitor Your Websites with Confidence',
  description:
    'Real-time uptime, SSL, DNS, content change, and response time monitoring with instant alerts.',
};

const FEATURES = [
  {
    icon: Activity,
    title: 'Uptime Monitoring',
    description:
      'Continuous HTTP/HTTPS checks from distributed global locations verify your sites stay online 24/7 with zero blind spots.',
  },
  {
    icon: Lock,
    title: 'SSL Monitoring',
    description:
      'Automatic certificate inspection tracks expiration dates, chain validity, and TLS configuration before visitors ever see a warning.',
  },
  {
    icon: Globe,
    title: 'DNS Tracking',
    description:
      'Monitor A, AAAA, CNAME, MX, and TXT records in real time and catch unexpected propagation or hijacking issues immediately.',
  },
  {
    icon: FileSearch,
    title: 'Content Changes',
    description:
      'Detect unauthorized defacements, missing keywords, or broken deployments by hashing and diffing critical page content.',
  },
  {
    icon: Gauge,
    title: 'Response Time',
    description:
      'Measure DNS lookup, TLS handshake, and time-to-first-byte latencies over time so you can spot performance regressions early.',
  },
  {
    icon: Bell,
    title: 'Instant Alerts',
    description:
      'Get notified within seconds via Email, Slack, Discord, Microsoft Teams, or custom webhooks whenever an incident occurs.',
  },
] as const;

const STEPS = [
  {
    step: '01',
    icon: PlusCircle,
    title: 'Add Website',
    description:
      'Enter your domain or API endpoint URL. No agents, SDKs, or code changes required to get started.',
  },
  {
    step: '02',
    icon: SlidersHorizontal,
    title: 'Configure Monitors',
    description:
      'Choose check intervals, global regions, SSL and DNS rules, and connect your preferred notification channels.',
  },
  {
    step: '03',
    icon: Zap,
    title: 'Get Alerts',
    description:
      'Receive verified incident alerts in seconds with diagnostic snapshots, latency breakdowns, and recovery notices.',
  },
] as const;

const STATS = [
  { value: '99.99%', label: 'Alerting accuracy' },
  { value: '12,000+', label: 'Websites monitored' },
  { value: '< 15s', label: 'Incident detection' },
  { value: '24', label: 'Global check regions' },
] as const;

const MONITOR_PREVIEW = [
  { name: 'app.acme.dev', region: 'US-East', latency: '42 ms', uptime: '100%' },
  { name: 'api.acme.dev', region: 'EU-West', latency: '58 ms', uptime: '99.99%' },
  { name: 'docs.acme.dev', region: 'AP-South', latency: '74 ms', uptime: '100%' },
] as const;

export default function HomePage() {
  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-blue-50/70 via-white to-white pb-20 pt-16 sm:pb-28 sm:pt-24">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-0 -z-10 h-[520px] w-[960px] -translate-x-1/2 rounded-full bg-gradient-to-tr from-blue-100/70 via-sky-50/60 to-indigo-100/50 blur-3xl"
        />

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-blue-200/80 bg-white/90 px-3.5 py-1.5 text-xs font-medium text-blue-700 shadow-sm backdrop-blur-sm">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
              </span>
              Real-time infrastructure monitoring from 24 global nodes
            </div>

            <h1 className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
              Monitor Your Websites{' '}
              <span className="bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                with Confidence
              </span>
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
              Catch downtime, expiring SSL certificates, DNS drift, and slow response times in real
              time—before your customers notice. Built for developers and teams who demand clarity.
            </p>

            <div className="mt-9 flex flex-col items-center justify-center gap-3.5 sm:flex-row">
              <Link
                href="/register"
                className="group inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3.5 text-sm font-semibold text-white shadow-md shadow-blue-600/25 transition-all duration-200 hover:-translate-y-0.5 hover:bg-blue-700 hover:shadow-lg hover:shadow-blue-600/30 sm:w-auto"
              >
                Start Monitoring Free
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
              <Link
                href="/pricing"
                className="inline-flex w-full items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-3.5 text-sm font-semibold text-slate-700 shadow-sm transition-all duration-200 hover:border-slate-300 hover:bg-slate-50 sm:w-auto"
              >
                View Pricing
              </Link>
            </div>

            <p className="mt-4 text-xs text-slate-500">
              Free plan forever &middot; No credit card required &middot; 60-second setup
            </p>
          </div>

          {/* Live Status Preview Card */}
          <div className="mx-auto mt-14 max-w-4xl">
            <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white/95 shadow-xl shadow-slate-200/60 transition-shadow duration-300 hover:shadow-2xl hover:shadow-blue-600/10">
              <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-5 py-3.5">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                  <span className="ml-2 text-xs font-medium text-slate-500">
                    WebGuardian Live Dashboard
                  </span>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  All systems operational
                </span>
              </div>

              <div className="divide-y divide-slate-100">
                {MONITOR_PREVIEW.map((item) => (
                  <div
                    key={item.name}
                    className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 transition-colors duration-150 hover:bg-slate-50/70"
                  >
                    <div className="flex items-center gap-3">
                      <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" aria-hidden="true" />
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{item.name}</p>
                        <p className="text-xs text-slate-500">{item.region} &middot; HTTPS 200 OK</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-6">
                      <div className="hidden items-center gap-1 sm:flex" aria-hidden="true">
                        {Array.from({ length: 14 }).map((_, idx) => (
                          <span
                            key={idx}
                            className="h-5 w-1.5 rounded-full bg-emerald-400/90 transition-transform duration-200 hover:scale-y-110"
                          />
                        ))}
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold text-slate-900">{item.latency}</p>
                        <p className="text-xs text-emerald-600">{item.uptime} uptime</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="scroll-mt-20 border-t border-slate-100 bg-white py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold uppercase tracking-wider text-blue-600">
              Complete Visibility
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Everything you need to stay online
            </h2>
            <p className="mt-4 text-base text-slate-600">
              From availability checks to TLS certificates and DNS integrity, WebGuardian watches
              every layer of your web stack.
            </p>
          </div>

          <div className="mt-14 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature) => (
              <FeatureCard
                key={feature.title}
                icon={feature.icon}
                title={feature.title}
                description={feature.description}
              />
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section
        id="how-it-works"
        className="scroll-mt-20 border-t border-slate-100 bg-gradient-to-b from-slate-50/80 to-white py-20 sm:py-24"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold uppercase tracking-wider text-blue-600">
              How It Works
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Up and running in under a minute
            </h2>
            <p className="mt-4 text-base text-slate-600">
              Three simple steps to go from blind spots to full operational peace of mind.
            </p>
          </div>

          <div className="relative mt-16 grid grid-cols-1 gap-8 md:grid-cols-3">
            <div
              aria-hidden="true"
              className="absolute left-1/6 right-1/6 top-10 hidden h-px bg-gradient-to-r from-blue-100 via-blue-300 to-blue-100 md:block"
            />
            {STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="group relative flex flex-col items-center rounded-2xl border border-slate-200/80 bg-white p-8 text-center shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md"
                >
                  <div className="relative mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-md shadow-blue-600/20 transition-transform duration-200 group-hover:scale-105">
                    <Icon className="h-6 w-6" aria-hidden="true" />
                    <span className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-slate-900 text-[11px] font-bold text-white">
                      {item.step}
                    </span>
                  </div>
                  <h3 className="text-lg font-semibold text-slate-900">{item.title}</h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="border-t border-slate-100 bg-white py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Trusted by developers worldwide
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Engineering teams rely on WebGuardian every day to protect revenue and customer trust.
            </p>
          </div>

          <dl className="mt-12 grid grid-cols-2 gap-6 lg:grid-cols-4">
            {STATS.map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-6 text-center transition-colors duration-200 hover:border-blue-200 hover:bg-blue-50/30"
              >
                <dt className="text-sm font-medium text-slate-600">{stat.label}</dt>
                <dd className="mt-2 text-3xl font-bold tracking-tight text-blue-600 sm:text-4xl">
                  {stat.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Final CTA Section */}
      <section className="pb-20 pt-6 sm:pb-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-600 via-blue-600 to-indigo-700 px-6 py-14 text-center shadow-xl shadow-blue-600/20 sm:px-12 sm:py-20">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-white/10 blur-2xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-indigo-400/20 blur-2xl"
            />

            <div className="relative mx-auto max-w-2xl">
              <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Start monitoring today
              </h2>
              <p className="mt-4 text-base leading-relaxed text-blue-100 sm:text-lg">
                Create your free WebGuardian account in seconds and know the moment anything goes
                wrong with your websites, APIs, or SSL certificates.
              </p>
              <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Link
                  href="/register"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-semibold text-blue-600 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-blue-50 sm:w-auto"
                >
                  Get Started for Free
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/about#contact"
                  className="inline-flex w-full items-center justify-center rounded-xl border border-blue-400/50 bg-blue-500/20 px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-blue-500/30 sm:w-auto"
                >
                  Talk to Us
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
