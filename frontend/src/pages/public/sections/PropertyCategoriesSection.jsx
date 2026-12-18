import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Briefcase,
  Building,
  Building2,
  Crown,
  Home,
  KeyRound,
} from 'lucide-react';

const CATEGORIES = [
  {
    id: 'residential-apartments',
    title: 'Residential Apartments',
    subtitle: 'Modern 2 & 3 BHK urban residences',
    icon: Building2,
    filters: { propertyType: 'APARTMENT', listingType: 'SALE', label: 'Residential Apartments' },
    href: '/properties?propertyType=APARTMENT&listingType=SALE',
  },
  {
    id: 'luxury-apartments',
    title: 'Luxury Apartments',
    subtitle: 'Sky residences & boutique penthouses',
    icon: Crown,
    filters: { propertyType: 'PENTHOUSE', listingType: '', minPrice: '30000000', label: 'Luxury Apartments & Penthouses' },
    href: '/properties?propertyType=PENTHOUSE',
  },
  {
    id: 'villas-bungalows',
    title: 'Villas and Bungalows',
    subtitle: 'Private decks, landscaped estates & gardens',
    icon: Home,
    filters: { propertyType: 'VILLA', listingType: '', label: 'Villas & Bungalows' },
    href: '/properties?propertyType=VILLA',
  },
  {
    id: 'commercial-properties',
    title: 'Commercial Properties',
    subtitle: 'Retail showrooms & mixed-use assets',
    icon: Building,
    filters: { propertyType: 'COMMERCIAL', listingType: '', label: 'Commercial Properties' },
    href: '/properties?propertyType=COMMERCIAL',
  },
  {
    id: 'office-spaces',
    title: 'Office Spaces',
    subtitle: 'Grade-A workspaces & executive suites',
    icon: Briefcase,
    filters: { propertyType: 'COMMERCIAL', search: 'Office', label: 'Office Spaces' },
    href: '/properties?propertyType=COMMERCIAL&search=Office',
  },
  {
    id: 'rental-properties',
    title: 'Rental Properties',
    subtitle: 'Managed family & corporate leases',
    icon: KeyRound,
    filters: { listingType: 'RENT', propertyType: '', label: 'Rental Properties' },
    href: '/properties?listingType=RENT',
  },
];

export default function PropertyCategoriesSection({ onSelectCategory }) {
  return (
    <section
      id="property-categories"
      className="py-14 sm:py-16 border-t border-[var(--hv-border)] bg-[var(--hv-sidebar)]"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl mb-8">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--hv-accent)]">
            Asset Classes
          </p>
          <h2 className="mt-1.5 text-2xl sm:text-3xl font-semibold tracking-tight">
            Browse Properties by Category
          </h2>
          <p className="mt-1.5 text-xs sm:text-sm text-[var(--hv-text-muted)]">
            Select a property class to filter live verified inventory or open the full catalog view.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            return (
              <div
                key={cat.id}
                className="group rounded-2xl border border-[var(--hv-border)] bg-[var(--hv-card)] p-5 shadow-[var(--hv-shadow)] hover:border-[var(--hv-accent)]/60 transition-all flex flex-col justify-between gap-4"
              >
                <button
                  type="button"
                  onClick={() => onSelectCategory(cat.filters)}
                  className="text-left space-y-3 w-full"
                >
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--hv-accent-soft)] text-[var(--hv-accent)]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-semibold group-hover:text-[var(--hv-accent)] transition-colors">
                      {cat.title}
                    </h3>
                    <p className="text-xs text-[var(--hv-text-muted)] mt-1">{cat.subtitle}</p>
                  </div>
                </button>

                <div className="pt-3 border-t border-[var(--hv-border)] flex items-center justify-between text-xs">
                  <button
                    type="button"
                    onClick={() => onSelectCategory(cat.filters)}
                    className="font-semibold text-[var(--hv-accent)] hover:underline"
                  >
                    Filter Below
                  </button>
                  <Link
                    to={cat.href}
                    className="inline-flex items-center gap-1 text-[var(--hv-text-muted)] hover:text-[var(--hv-text)]"
                  >
                    Catalog
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
