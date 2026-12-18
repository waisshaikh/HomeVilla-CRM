const STEPS = [
  {
    num: '01',
    title: 'Explore Verified Properties',
    description: 'Search approved homes, penthouses, and commercial listings by location, type, budget, and configuration.',
  },
  {
    num: '02',
    title: 'Shortlist Suitable Options',
    description: 'Compare carpet area, RERA compliance, amenities, and pricing across Mumbai and Pune properties.',
  },
  {
    num: '03',
    title: 'Connect with a Homevilla Advisor',
    description: 'Submit an enquiry and get routed straight to a dedicated relationship advisor in our central CRM.',
  },
  {
    num: '04',
    title: 'Schedule a Property Visit',
    description: 'Coordinate guided site visits across one or more shortlisted properties with live follow-up tracking.',
  },
  {
    num: '05',
    title: 'Close with Full Assistance',
    description: 'Receive end-to-end documentation, negotiation, booking milestone, or lease agreement assistance.',
  },
];

export default function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      className="py-14 sm:py-16 border-t border-[var(--hv-border)] bg-[var(--hv-bg)]"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl mb-8">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--hv-accent)]">
            Client Journey
          </p>
          <h2 className="mt-1.5 text-2xl sm:text-3xl font-semibold tracking-tight">
            How Homevilla Works
          </h2>
          <p className="mt-1.5 text-xs sm:text-sm text-[var(--hv-text-muted)]">
            A streamlined, accountable path from your first property search to possession or lease handover.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {STEPS.map((step) => (
            <div
              key={step.num}
              className="rounded-2xl border border-[var(--hv-border)] bg-[var(--hv-card)] p-5 shadow-[var(--hv-shadow)] flex flex-col gap-3"
            >
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--hv-accent-soft)] text-xs font-bold text-[var(--hv-accent)]">
                {step.num}
              </span>
              <h3 className="text-sm font-semibold leading-snug">{step.title}</h3>
              <p className="text-xs text-[var(--hv-text-muted)] leading-relaxed">{step.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
