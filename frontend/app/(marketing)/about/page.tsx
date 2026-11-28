import type { Metadata } from 'next';
import Link from 'next/link';
import { Eye, Lock, Mail, MapPin, MessageSquare, ShieldCheck } from 'lucide-react';

export const metadata: Metadata = {
  title: 'About — WebGuardian',
  description:
    'Learn about WebGuardian’s mission, core values, team, and how to get in touch with us.',
};

const VALUES = [
  {
    icon: ShieldCheck,
    title: 'Reliability',
    description:
      'Monitoring tools must be the most dependable part of your stack. Our multi-region checks and redundant alerting pipelines are engineered for zero blind spots.',
  },
  {
    icon: Eye,
    title: 'Transparency',
    description:
      'Clear pricing, honest incident diagnostics, and straightforward metrics—without noisy dashboards or hidden limitations.',
  },
  {
    icon: Lock,
    title: 'Security',
    description:
      'We inspect only what you authorize, encrypt credentials and webhook secrets at rest, and treat your operational metadata with strict least-privilege controls.',
  },
] as const;

const TEAM_MEMBERS = [
  {
    initials: 'ER',
    name: 'Elena Rostova',
    role: 'Co-Founder & CEO',
    bio: 'Former infrastructure lead focused on distributed observability and developer tooling.',
  },
  {
    initials: 'MK',
    name: 'Marcus Kim',
    role: 'Co-Founder & CTO',
    bio: 'Systems engineer specializing in global edge probing, TLS diagnostics, and high-throughput alerting.',
  },
  {
    initials: 'SP',
    name: 'Sofia Patel',
    role: 'Head of Product Design',
    bio: 'Designs calm, high-signal operational interfaces that help teams resolve incidents faster.',
  },
  {
    initials: 'DL',
    name: 'David Lindqvist',
    role: 'Staff Reliability Engineer',
    bio: 'Maintains WebGuardian’s 24-region check network and sub-second alert dispatch pipeline.',
  },
] as const;

export default function AboutPage() {
  return (
    <div>
      {/* Header & Mission */}
      <section
        id="mission"
        className="bg-gradient-to-b from-blue-50/70 via-white to-white pb-16 pt-16 sm:pb-24 sm:pt-24"
      >
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
          <p className="text-sm font-semibold uppercase tracking-wider text-blue-600">
            About WebGuardian
          </p>
          <h1 className="mt-3 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
            Built to keep the web dependable
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
            Our mission is to make enterprise-grade website, SSL, and DNS monitoring effortless and
            accessible for every developer and business—so you spend less time worrying about
            outages and more time shipping great products.
          </p>
        </div>
      </section>

      {/* Key Values */}
      <section id="values" className="scroll-mt-20 border-t border-slate-100 bg-white py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Our core values
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Every architectural and product decision at WebGuardian is guided by three principles.
            </p>
          </div>

          <div className="mt-14 grid grid-cols-1 gap-8 md:grid-cols-3">
            {VALUES.map((value) => {
              const Icon = value.icon;
              return (
                <div
                  key={value.title}
                  className="rounded-2xl border border-slate-200/90 bg-white p-8 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-lg hover:shadow-blue-600/5"
                >
                  <div className="mb-5 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600 ring-1 ring-blue-100">
                    <Icon className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <h3 className="text-xl font-semibold text-slate-900">{value.title}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-slate-600">{value.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Team Section */}
      <section className="border-t border-slate-100 bg-slate-50/60 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Meet the team
            </h2>
            <p className="mt-3 text-base text-slate-600">
              A focused group of engineers and designers obsessed with uptime and clarity.
            </p>
          </div>

          <div className="mt-14 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {TEAM_MEMBERS.map((member) => (
              <div
                key={member.name}
                className="rounded-2xl border border-slate-200/90 bg-white p-6 text-center shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 text-lg font-semibold text-white shadow-sm">
                  {member.initials}
                </div>
                <h3 className="mt-4 text-base font-semibold text-slate-900">{member.name}</h3>
                <p className="text-xs font-medium text-blue-600">{member.role}</p>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">{member.bio}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Contact Info */}
      <section id="contact" className="scroll-mt-20 border-t border-slate-100 bg-white py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl border border-slate-200 bg-gradient-to-br from-slate-50 via-white to-blue-50/50 p-8 shadow-sm sm:p-12">
            <div className="grid grid-cols-1 gap-10 md:grid-cols-2 md:items-center">
              <div>
                <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  Get in touch
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                  Questions about custom check frequencies, enterprise SLAs, or security reviews?
                  Our engineering-led support team responds within one business day.
                </p>
                <div className="mt-6">
                  <Link
                    href="/register"
                    className="inline-flex items-center justify-center rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 transition-colors hover:bg-blue-700"
                  >
                    Create Free Account
                  </Link>
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-start gap-3.5 rounded-xl border border-slate-200/80 bg-white p-4">
                  <Mail className="mt-0.5 h-5 w-5 shrink-0 text-blue-600" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-semibold text-slate-900">Email Support</p>
                    <a
                      href="mailto:support@webguardian.io"
                      className="text-sm text-blue-600 hover:underline"
                    >
                      support@webguardian.io
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3.5 rounded-xl border border-slate-200/80 bg-white p-4">
                  <MessageSquare
                    className="mt-0.5 h-5 w-5 shrink-0 text-blue-600"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-sm font-semibold text-slate-900">Sales & Custom Plans</p>
                    <a
                      href="mailto:sales@webguardian.io"
                      className="text-sm text-blue-600 hover:underline"
                    >
                      sales@webguardian.io
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3.5 rounded-xl border border-slate-200/80 bg-white p-4">
                  <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-blue-600" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-semibold text-slate-900">Headquarters</p>
                    <p className="text-sm text-slate-600">San Francisco, CA &middot; Remote-first</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
