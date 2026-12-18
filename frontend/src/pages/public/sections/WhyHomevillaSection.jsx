import { Building2, CheckCircle2, FileCheck2, ShieldCheck } from 'lucide-react';

const PILLARS = [
  {
    icon: ShieldCheck,
    title: 'Field-Verified & Admin-Approved',
    description:
      'Every listing undergoes on-site inspection by a Homevilla field specialist, owner mandate confirmation, and operations review before going live.',
  },
  {
    icon: FileCheck2,
    title: 'RERA-Registered Transparency',
    description:
      'We publish verified RERA registration details, clear carpet vs. built-up area measurements, and curated property documentation.',
  },
  {
    icon: Building2,
    title: 'Primary Projects, Resale & Leases',
    description:
      'Whether acquiring a flagship developer unit, bespoke Bandra villa, or corporate lease in Pune, every transaction stays under unified oversight.',
  },
  {
    icon: CheckCircle2,
    title: 'Single Source of Truth Advisory',
    description:
      'Website enquiries connect directly into our centralized CRM—matching you with an advisor, visit schedule, and transparent milestone tracking.',
  },
];

export default function WhyHomevillaSection() {
  return (
    <section
      id="why-homevilla"
      className="py-14 sm:py-16 border-t border-[var(--hv-border)] bg-[var(--hv-bg)]"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 grid lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 space-y-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--hv-accent)]">
            Why Homevilla Realty
          </p>
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight leading-tight">
            Built on Verified Inventory and Disciplined Advisory.
          </h2>
          <p className="text-sm text-[var(--hv-text-muted)] leading-relaxed">
            Homevilla Realty Pvt. Ltd. combines local market advisory across Mumbai and Pune with a disciplined verification pipeline—so buyers, tenants, and property owners work from accurate, approved property data.
          </p>
          <div className="grid grid-cols-2 gap-3 pt-2">
            <div className="rounded-xl border border-[var(--hv-border)] bg-[var(--hv-card)] p-4">
              <p className="text-lg font-semibold text-[var(--hv-accent)]">100%</p>
              <p className="text-xs text-[var(--hv-text-muted)] mt-0.5">
                Admin-approved public listings
              </p>
            </div>
            <div className="rounded-xl border border-[var(--hv-border)] bg-[var(--hv-card)] p-4">
              <p className="text-lg font-semibold text-[var(--hv-accent)]">Direct CRM</p>
              <p className="text-xs text-[var(--hv-text-muted)] mt-0.5">
                Instant advisor assignment &amp; visits
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 grid sm:grid-cols-2 gap-4">
          {PILLARS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-2xl border border-[var(--hv-border)] bg-[var(--hv-card)] p-5 shadow-[var(--hv-shadow)] space-y-2.5"
              >
                <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--hv-accent-soft)] text-[var(--hv-accent)]">
                  <Icon className="h-4.5 w-4.5" />
                </div>
                <h3 className="text-sm font-semibold">{item.title}</h3>
                <p className="text-xs text-[var(--hv-text-muted)] leading-relaxed">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
