import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import BrandLogo from '../../../components/ui/BrandLogo';
import ThemeToggle from '../../../components/ui/ThemeToggle';

export default function SiteNavbar({
  onScrollToSection,
  onFilterAndScroll,
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const goSection = (e, id) => {
    if (onScrollToSection) {
      e.preventDefault();
      onScrollToSection(id);
    }
    setMobileOpen(false);
  };

  const goFilter = (e, patch) => {
    if (onFilterAndScroll) {
      e.preventDefault();
      onFilterAndScroll(patch);
    }
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--hv-border)] bg-[var(--hv-sidebar)]/95 backdrop-blur-md">
      <div className="mx-auto max-w-6xl h-16 px-4 sm:px-6 flex items-center justify-between gap-4">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="flex items-center shrink-0"
        >
          <BrandLogo size="md" subtitle="Realty" />
        </a>

        <nav className="hidden lg:flex items-center gap-6 text-sm font-medium" aria-label="Website sections">
          <a
            href="#featured-properties"
            onClick={(e) => goSection(e, 'featured-properties')}
            className="text-[var(--hv-text-muted)] hover:text-[var(--hv-accent)] transition-colors"
          >
            Properties
          </a>
          <a
            href="#featured-properties"
            onClick={(e) => goFilter(e, { listingType: 'SALE' })}
            className="text-[var(--hv-text-muted)] hover:text-[var(--hv-accent)] transition-colors"
          >
            Buy
          </a>
          <a
            href="#featured-properties"
            onClick={(e) => goFilter(e, { listingType: 'RENT' })}
            className="text-[var(--hv-text-muted)] hover:text-[var(--hv-accent)] transition-colors"
          >
            Rent
          </a>
          <a
            href="#our-locations"
            onClick={(e) => goSection(e, 'our-locations')}
            className="text-[var(--hv-text-muted)] hover:text-[var(--hv-accent)] transition-colors"
          >
            Locations
          </a>
          <a
            href="#why-homevilla"
            onClick={(e) => goSection(e, 'why-homevilla')}
            className="text-[var(--hv-text-muted)] hover:text-[var(--hv-accent)] transition-colors"
          >
            About
          </a>
          <a
            href="#contact-advisory"
            onClick={(e) => goSection(e, 'contact-advisory')}
            className="text-[var(--hv-text-muted)] hover:text-[var(--hv-accent)] transition-colors"
          >
            Contact
          </a>
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />

          <a
            href="#contact-advisory"
            onClick={(e) => goSection(e, 'contact-advisory')}
            className="hidden sm:inline-flex h-8 items-center rounded-lg bg-[var(--hv-accent)] px-3.5 text-xs font-semibold text-white hover:bg-[var(--hv-accent-hover)] transition-colors"
          >
            Book a Viewing
          </a>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="lg:hidden inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--hv-border)] text-[var(--hv-text-muted)] hover:text-[var(--hv-text)]"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="lg:hidden border-t border-[var(--hv-border)] bg-[var(--hv-card)] px-4 py-4 space-y-3 text-sm">
          <div className="grid grid-cols-2 gap-2">
            <a href="#featured-properties" onClick={(e) => goSection(e, 'featured-properties')} className="py-1.5 font-medium">
              Properties
            </a>
            <a href="#featured-properties" onClick={(e) => goFilter(e, { listingType: 'SALE' })} className="py-1.5 font-medium">
              Buy Homes
            </a>
            <a href="#featured-properties" onClick={(e) => goFilter(e, { listingType: 'RENT' })} className="py-1.5 font-medium">
              Rentals
            </a>
            <a href="#our-locations" onClick={(e) => goSection(e, 'our-locations')} className="py-1.5 font-medium">
              Locations
            </a>
            <a href="#why-homevilla" onClick={(e) => goSection(e, 'why-homevilla')} className="py-1.5 font-medium">
              About
            </a>
            <a href="#contact-advisory" onClick={(e) => goSection(e, 'contact-advisory')} className="py-1.5 font-medium">
              Contact
            </a>
          </div>
          <div className="pt-2 border-t border-[var(--hv-border)] flex items-center gap-2">
            <Link
              to="/properties"
              onClick={() => setMobileOpen(false)}
              className="flex-1 rounded-lg border border-[var(--hv-border)] py-2 text-center text-xs font-medium"
            >
              Full Catalog
            </Link>
            <a
              href="#contact-advisory"
              onClick={(e) => goSection(e, 'contact-advisory')}
              className="flex-1 rounded-lg bg-[var(--hv-accent)] py-2 text-center text-xs font-semibold text-white"
            >
              Book a Viewing
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
