import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, KeyRound } from 'lucide-react';
import { useAuth, useToast } from '../hooks/useContexts';
import Button from '../components/ui/Button';
import { Input } from '../components/ui/FormControls';
import ThemeToggle from '../components/ui/ThemeToggle';
import BrandLogo from '../components/ui/BrandLogo';

const DEMO_ACCOUNTS = [
  { role: 'Super Admin', email: 'superadmin@homevilla.in', scope: 'Full System & RBAC' },
  { role: 'Director', email: 'director@homevilla.in', scope: 'Overview, Approvals & Reports' },
  { role: 'Office Admin', email: 'admin@homevilla.in', scope: 'Operations & Users' },
  { role: 'Sales Manager', email: 'manager@homevilla.in', scope: 'Team Pipeline & Visits' },
  { role: 'Sales Executive', email: 'sales@homevilla.in', scope: 'Leads, Properties & Visits' },
  { role: 'Telecaller', email: 'telecaller@homevilla.in', scope: 'Calling & Follow-ups' },
  { role: 'Field Agent', email: 'field@homevilla.in', scope: 'Mobile Field Interface' },
  { role: 'Property Manager', email: 'propertymgr@homevilla.in', scope: 'Inventory, Owners & Rentals' },
  { role: 'Customer Support', email: 'support@homevilla.in', scope: 'Tickets & Handovers' },
];

export default function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('admin@homevilla.in');
  const [password, setPassword] = useState('Homevilla@123');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const user = await login(email, password);
      showToast(`Signed in as ${user.name}`, { type: 'success' });

      const defaultTarget = user.role === 'FIELD_AGENT' ? '/field' : '/admin';
      const requested = location.state?.from;
      const canUseRequested =
        requested &&
        ((requested.startsWith('/field') && (user.permissions || []).includes('field:access')) ||
          (requested.startsWith('/admin') && user.role !== 'FIELD_AGENT'));

      navigate(canUseRequested ? requested : defaultTarget, { replace: true });
    } catch (err) {
      showToast(err.friendlyMessage || 'Login failed', { type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--hv-bg)] text-[var(--hv-text)]">
      <header className="h-14 flex items-center justify-between px-4 sm:px-6 border-b border-[var(--hv-border)] bg-[var(--hv-sidebar)]">
        <Link to="/" className="flex items-center">
          <BrandLogo size="sm" subtitle="CRM" />
        </Link>
        <div className="flex items-center gap-3">
          <Link to="/properties" className="text-xs text-[var(--hv-text-muted)] hover:text-[var(--hv-text)]">
            Public Website
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-3xl grid md:grid-cols-12 gap-5 items-start">
          <div className="md:col-span-5 rounded-xl border border-[var(--hv-border)] bg-[var(--hv-card)] p-5">
            <h1 className="text-lg font-semibold">Sign in</h1>
            <p className="text-xs text-[var(--hv-text-muted)] mt-0.5 mb-5">
              Homevilla Realty Workspace
            </p>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <Input
                label="Email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@homevilla.in"
              />
              <Input
                label="Password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
              />
              <Button type="submit" disabled={submitting} className="w-full">
                {submitting ? 'Signing in...' : 'Sign in'}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </form>
          </div>

          <div className="md:col-span-7 rounded-xl border border-[var(--hv-border)] bg-[var(--hv-card)] p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                <KeyRound className="h-3.5 w-3.5 text-[var(--hv-accent)]" />
                Demo Accounts
              </span>
              <code className="text-[11px] px-1.5 py-0.5 rounded bg-[var(--hv-surface-subtle)] text-[var(--hv-text-muted)]">
                Homevilla@123
              </code>
            </div>

            <div className="grid sm:grid-cols-2 gap-2">
              {DEMO_ACCOUNTS.map((acc) => {
                const selected = email === acc.email;
                return (
                  <button
                    key={acc.email}
                    type="button"
                    onClick={() => {
                      setEmail(acc.email);
                      setPassword('Homevilla@123');
                    }}
                    className={`text-left rounded-lg border px-3 py-2 transition-colors cursor-pointer ${
                      selected
                        ? 'border-[var(--hv-accent)] bg-[var(--hv-accent-soft)]'
                        : 'border-[var(--hv-border)] bg-[var(--hv-bg)] hover:bg-[var(--hv-surface-subtle)]'
                    }`}
                  >
                    <p className="text-xs font-semibold text-[var(--hv-text)]">{acc.role}</p>
                    <p className="text-[11px] text-[var(--hv-text-muted)] truncate">{acc.scope}</p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
