import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  Building2,
  Home,
  LayoutDashboard,
  MapPin,
  User,
  Users,
} from 'lucide-react';
import { useAuth } from '../hooks/useContexts';
import ThemeToggle from '../components/ui/ThemeToggle';
import BrandLogo from '../components/ui/BrandLogo';

const FIELD_TABS = [
  { to: '/field', label: 'Home', icon: Home, end: true },
  { to: '/field/leads', label: 'Leads', icon: Users },
  { to: '/field/properties', label: 'Properties', icon: Building2 },
  { to: '/field/visits', label: 'Visits', icon: MapPin },
  { to: '/field/profile', label: 'Profile', icon: User },
];

export default function FieldLayout() {
  const { user, hasPermission } = useAuth();

  return (
    <div className="min-h-screen bg-[var(--hv-bg)] text-[var(--hv-text)] pb-20">
      <header className="sticky top-0 z-30 h-14 border-b border-[var(--hv-border)] bg-[var(--hv-sidebar)]/95 backdrop-blur px-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5 min-w-0">
          <Link to="/field" className="shrink-0">
            <BrandLogo size="sm" subtitle="Field" />
          </Link>
          <p className="text-[11px] text-[var(--hv-text-muted)] truncate hidden xs:block">
            {user?.name}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {hasPermission('dashboard:view') && (
            <Link
              to="/admin"
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--hv-border)] bg-[var(--hv-card)] px-2.5 py-1.5 text-xs text-[var(--hv-text-muted)] hover:text-[var(--hv-text)]"
            >
              <LayoutDashboard className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Web CRM</span>
            </Link>
          )}
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 py-4">
        <Outlet />
      </main>

      <nav
        aria-label="Field navigation"
        className="fixed bottom-0 inset-x-0 z-30 border-t border-[var(--hv-border)] bg-[var(--hv-sidebar)]/95 backdrop-blur"
      >
        <div className="mx-auto max-w-2xl grid grid-cols-5 h-16">
          {FIELD_TABS.map((tab) => {
            const Icon = tab.icon;
            return (
              <NavLink
                key={tab.to}
                to={tab.to}
                end={tab.end}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
                    isActive
                      ? 'text-[var(--hv-accent)]'
                      : 'text-[var(--hv-text-muted)] hover:text-[var(--hv-text)]'
                  }`
                }
              >
                <Icon className="h-5 w-5" />
                <span>{tab.label}</span>
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
