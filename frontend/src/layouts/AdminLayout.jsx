import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  ChevronRight,
  Globe,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Smartphone,
  X,
} from 'lucide-react';
import { useAuth } from '../hooks/useContexts';
import api from '../services/api';
import ThemeToggle from '../components/ui/ThemeToggle';
import BrandLogo from '../components/ui/BrandLogo';
import { ADMIN_NAV_ITEMS, ADMIN_NAV_SECTIONS, BREADCRUMB_MAP } from '../utils/navigation';
import { formatDate, humanizeEnum } from '../utils/formatters';

function SidebarContent({ collapsed, visibleNav, canUseFieldApp, onToggleCollapse, onCloseMobile }) {
  const groupedSections = ADMIN_NAV_SECTIONS.map((section) => ({
    section,
    items: visibleNav.filter((item) => item.section === section),
  })).filter((g) => g.items.length > 0);

  return (
    <div className="flex h-full flex-col bg-[var(--hv-sidebar)] border-r border-[var(--hv-border)]">
      <div className="flex h-14 items-center justify-between px-3 border-b border-[var(--hv-border)]">
        <Link to="/admin" className="flex items-center min-w-0" title="Homevilla CRM">
          <BrandLogo size="sm" compact={collapsed} subtitle={collapsed ? '' : 'CRM'} />
        </Link>
        <button
          type="button"
          onClick={onToggleCollapse}
          className="hidden lg:inline-flex p-1.5 rounded-md text-[var(--hv-text-muted)] hover:text-[var(--hv-text)] hover:bg-[var(--hv-surface-subtle)]"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-md text-[var(--hv-text-muted)]"
          aria-label="Close sidebar"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-3">
        {groupedSections.map(({ section, items }) => (
          <div key={section} className="space-y-0.5">
            {!collapsed && section !== 'Core' && (
              <p className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--hv-text-muted)]/75">
                {section}
              </p>
            )}
            {items.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.key}
                  to={item.path}
                  end={item.end}
                  onClick={onCloseMobile}
                  title={collapsed ? item.label : undefined}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] font-medium transition-colors ${
                      isActive
                        ? 'bg-[var(--hv-accent-soft)] text-[var(--hv-accent)]'
                        : 'text-[var(--hv-text-muted)] hover:text-[var(--hv-text)] hover:bg-[var(--hv-surface-subtle)]'
                    }`
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </NavLink>
              );
            })}
          </div>
        ))}
      </nav>

      {!collapsed && (
        <div className="border-t border-[var(--hv-border)] p-2.5 space-y-1">
          {canUseFieldApp && (
            <Link
              to="/field"
              className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs text-[var(--hv-text-muted)] hover:text-[var(--hv-text)] hover:bg-[var(--hv-surface-subtle)]"
            >
              <Smartphone className="h-3.5 w-3.5" />
              <span>Field Interface</span>
            </Link>
          )}
          <Link
            to="/properties"
            className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs text-[var(--hv-text-muted)] hover:text-[var(--hv-text)] hover:bg-[var(--hv-surface-subtle)]"
          >
            <Globe className="h-3.5 w-3.5" />
            <span>Public Portal</span>
          </Link>
        </div>
      )}
    </div>
  );
}

export default function AdminLayout() {
  const { user, logout, hasPermission } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [globalSearch, setGlobalSearch] = useState('');

  const visibleNav = ADMIN_NAV_ITEMS.filter((item) => hasPermission(...(item.permissions || [])));
  const canSearchLeads = hasPermission('leads:view_all', 'leads:view_assigned');
  const canUseFieldApp = hasPermission('field:access');
  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const pageTitle = BREADCRUMB_MAP[location.pathname] || 'Workspace';

  useEffect(() => {
    let cancelled = false;
    api
      .get('/notifications')
      .then((res) => {
        if (!cancelled) setNotifications(res.data.data || []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [location.pathname]);

  const handleMarkRead = async (item) => {
    try {
      await api.patch(`/notifications/${item.id}/read`);
      setNotifications((prev) => prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n)));
      setNotifOpen(false);
      if (item.linkPath) navigate(item.linkPath);
    } catch {
      // Ignore
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (!globalSearch.trim() || !canSearchLeads) return;
    navigate(`/admin/leads?search=${encodeURIComponent(globalSearch.trim())}`);
    setGlobalSearch('');
  };

  return (
    <div className="min-h-screen flex bg-[var(--hv-bg)] text-[var(--hv-text)]">
      <aside
        className={`hidden lg:block shrink-0 transition-all duration-200 ${
          collapsed ? 'w-16' : 'w-56'
        }`}
      >
        <div className="sticky top-0 h-screen">
          <SidebarContent
            collapsed={collapsed}
            visibleNav={visibleNav}
            canUseFieldApp={canUseFieldApp}
            onToggleCollapse={() => setCollapsed((c) => !c)}
            onCloseMobile={() => setMobileOpen(false)}
          />
        </div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <div className="relative z-50 w-60 h-full">
            <SidebarContent
              collapsed={false}
              visibleNav={visibleNav}
              canUseFieldApp={canUseFieldApp}
              onToggleCollapse={() => setCollapsed((c) => !c)}
              onCloseMobile={() => setMobileOpen(false)}
            />
          </div>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-14 border-b border-[var(--hv-border)] bg-[var(--hv-sidebar)]/95 backdrop-blur px-4 lg:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-1.5 rounded-lg border border-[var(--hv-border)] text-[var(--hv-text-muted)]"
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs min-w-0">
              <span className="text-[var(--hv-text-muted)] hidden sm:inline">Homevilla</span>
              <ChevronRight className="h-3.5 w-3.5 text-[var(--hv-text-muted)] hidden sm:inline" />
              <span className="font-semibold text-[var(--hv-text)] truncate">{pageTitle}</span>
            </nav>
          </div>

          <div className="flex items-center gap-2">
            {canSearchLeads && (
              <form onSubmit={handleSearchSubmit} className="hidden md:flex items-center relative">
                <Search className="h-3.5 w-3.5 text-[var(--hv-text-muted)] absolute left-2.5 pointer-events-none" />
                <input
                  type="search"
                  value={globalSearch}
                  onChange={(e) => setGlobalSearch(e.target.value)}
                  placeholder="Search leads..."
                  className="h-8 w-48 rounded-lg border border-[var(--hv-border)] bg-[var(--hv-bg)] pl-8 pr-3 text-xs text-[var(--hv-text)] placeholder:text-[var(--hv-text-muted)] focus:outline-none focus:border-[var(--hv-accent)]"
                />
              </form>
            )}

            <ThemeToggle />

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setProfileOpen(false);
                }}
                aria-label="Notifications"
                className="relative inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--hv-border)] bg-[var(--hv-card)] text-[var(--hv-text-muted)] hover:text-[var(--hv-text)]"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--hv-accent)] px-1 text-[10px] font-semibold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-xl border border-[var(--hv-border)] bg-[var(--hv-card)] shadow-xl z-50 overflow-hidden">
                  <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-[var(--hv-border)]">
                    <span className="text-xs font-semibold">Notifications</span>
                    <button
                      type="button"
                      onClick={async () => {
                        await api.post('/notifications/read-all');
                        setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
                      }}
                      className="text-[11px] text-[var(--hv-accent)] hover:underline"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-[var(--hv-border)]">
                    {notifications.length === 0 ? (
                      <p className="p-4 text-xs text-[var(--hv-text-muted)] text-center">
                        No notifications
                      </p>
                    ) : (
                      notifications.slice(0, 10).map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleMarkRead(item)}
                          className={`w-full text-left px-3.5 py-2.5 hover:bg-[var(--hv-surface-subtle)] transition-colors ${
                            !item.isRead ? 'bg-[var(--hv-accent-soft)]/40' : ''
                          }`}
                        >
                          <p className="text-xs font-medium text-[var(--hv-text)]">{item.title}</p>
                          <p className="text-[11px] text-[var(--hv-text-muted)] mt-0.5 line-clamp-2">
                            {item.message}
                          </p>
                          <p className="text-[10px] text-[var(--hv-text-muted)] mt-1">
                            {formatDate(item.createdAt, true)}
                          </p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((o) => !o);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2 rounded-lg border border-[var(--hv-border)] bg-[var(--hv-card)] px-2.5 py-1 text-left hover:bg-[var(--hv-surface-subtle)]"
              >
                <div className="flex h-6 w-6 items-center justify-center rounded-md bg-[var(--hv-accent-soft)] text-[var(--hv-accent)] text-xs font-semibold">
                  {user?.name?.charAt(0) || 'H'}
                </div>
                <div className="hidden sm:block leading-tight">
                  <p className="text-xs font-medium text-[var(--hv-text)]">{user?.name}</p>
                  <p className="text-[10px] text-[var(--hv-text-muted)]">{humanizeEnum(user?.role)}</p>
                </div>
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-52 rounded-xl border border-[var(--hv-border)] bg-[var(--hv-card)] shadow-xl z-50 p-1.5">
                  <div className="px-2.5 py-2 border-b border-[var(--hv-border)] mb-1">
                    <p className="text-xs font-semibold truncate">{user?.name}</p>
                    <p className="text-[11px] text-[var(--hv-text-muted)] truncate">{user?.email}</p>
                  </div>
                  {canUseFieldApp && (
                    <Link
                      to="/field"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs text-[var(--hv-text)] hover:bg-[var(--hv-surface-subtle)]"
                    >
                      <Smartphone className="h-3.5 w-3.5" />
                      Field Interface
                    </Link>
                  )}
                  <Link
                    to="/properties"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs text-[var(--hv-text)] hover:bg-[var(--hv-surface-subtle)]"
                  >
                    <Globe className="h-3.5 w-3.5" />
                    Public Website
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      logout();
                      navigate('/login');
                    }}
                    className="w-full flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs text-rose-500 hover:bg-rose-500/10 mt-1"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
