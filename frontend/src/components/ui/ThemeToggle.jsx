import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../../hooks/useContexts';

export default function ThemeToggle({ className = '' }) {
  const { isDark, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--hv-border)] bg-[var(--hv-card)] text-[var(--hv-text-muted)] hover:text-[var(--hv-text)] hover:bg-[var(--hv-surface-subtle)] transition-colors ${className}`}
    >
      {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </button>
  );
}
