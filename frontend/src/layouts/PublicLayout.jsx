import { Link, NavLink, Outlet } from 'react-router-dom';
import { LogIn } from 'lucide-react';
import { useAuth } from '../hooks/useContexts';
import ThemeToggle from '../components/ui/ThemeToggle';
import BrandLogo from '../components/ui/BrandLogo';

export default function PublicLayout() {
  const { isAuthenticated, user } = useAuth();

  return (
    <div className="min-h-screen flex flex-col bg-[var(--hv-bg)] text-[var(--hv-text)]">
      <header className="sticky top-0 z-30 h-16 border-b border-[var(--hv-border)] bg-[var(--hv-sidebar)]/95 backdrop-blur">
        <div className="mx-auto max-w-6xl h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center">
            <BrandLogo size="md" subtitle="Realty" />
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm">
            {[
              { to: '/', label: 'Home', end: true },
              { to: '/properties', label: 'Properties' },
              { to: '/about', label: 'About' },
              { to: '/contact', label: 'Contact' },
            ].map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `font-medium transition-colors ${
                    isActive
                      ? 'text-[var(--hv-accent)]'
                      : 'text-[var(--hv-text-muted)] hover:text-[var(--hv-text)]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            {isAuthenticated ? (
              <Link
                to={user?.role === 'FIELD_AGENT' ? '/field' : '/admin'}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[var(--hv-accent)] px-3 text-xs font-medium text-white hover:bg-[var(--hv-accent-hover)]"
              >
                Open Workspace
              </Link>
            ) : (
              <Link
                to="/login"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--hv-border)] bg-[var(--hv-card)] px-3 text-xs font-medium text-[var(--hv-text)] hover:bg-[var(--hv-surface-subtle)]"
              >
                <LogIn className="h-3.5 w-3.5" />
                CRM Login
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-[var(--hv-border)] bg-[var(--hv-sidebar)] py-8 mt-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[var(--hv-text-muted)]">
          <div className="space-y-2">
            <BrandLogo size="sm" />
            <p>
              Verified Property Portal & Centralized Advisory • Mumbai & Pune
            </p>
          </div>
          <div className="flex items-center gap-4">
            <Link to="/properties" className="hover:text-[var(--hv-text)]">
              Browse Properties
            </Link>
            <Link to="/about" className="hover:text-[var(--hv-text)]">
              About
            </Link>
            <Link to="/contact" className="hover:text-[var(--hv-text)]">
              Contact
            </Link>
            <Link to="/login" className="hover:text-[var(--hv-text)]">
              Employee Portal
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
