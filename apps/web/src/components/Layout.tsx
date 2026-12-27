import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import {
  BookOpen,
  CalendarCheck,
  HeartHandshake,
  Info,
  Package,
  PawPrint,
  Stethoscope,
  X,
} from 'lucide-react';
import { useData } from '../data/DataContext';

const NAV = [
  { to: '/', label: 'Bugün', icon: CalendarCheck, end: true },
  { to: '/hayvanlar', label: 'Hayvanlar', icon: PawPrint },
  { to: '/bakim', label: 'Bakım', icon: Stethoscope },
  { to: '/stok', label: 'Stok', icon: Package },
  { to: '/sahiplendirme', label: 'Sahiplendirme', short: 'Sahiplen.', icon: HeartHandshake },
];

export const DISCLAIMER =
  'Patiliköy için bağımsız olarak hazırlanmış bir konsept prototipidir. Tüm kayıtlar örnek amaçlıdır; dernekle resmi bir bağlantısı yoktur.';

function Toast() {
  const { toast, dismissToast, undo } = useData();
  if (!toast) return null;
  return (
    <div
      className={`toast ${toast.tone === 'error' ? 'toast-error' : ''}`}
      role={toast.tone === 'error' ? 'alert' : 'status'}
    >
      <span>{toast.message}</span>
      {toast.canUndo && (
        <button className="toast-action" onClick={undo}>
          Geri al
        </button>
      )}
      <button className="icon-btn" onClick={dismissToast} aria-label="Bildirimi kapat">
        <X size={16} aria-hidden />
      </button>
    </div>
  );
}

export function Layout() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
    document.getElementById('main')?.focus({ preventScroll: true });
  }, [pathname]);

  return (
    <div className="app">
      <a className="skip" href="#main">
        İçeriğe geç
      </a>
      <aside className="sidebar">
        <div className="brand">
          <BookOpen size={20} aria-hidden />
          <div>
            <span className="brand-name">Bakım Defteri</span>
            <span className="brand-sub">Patiliköy için konsept</span>
          </div>
        </div>
        <nav aria-label="Ana menü">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className="side-link">
              <Icon size={18} aria-hidden />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-foot">
          <NavLink to="/hakkinda" className="side-link">
            <Info size={18} aria-hidden />
            Prototip ve veriler
          </NavLink>
          <p className="disclaimer-small">{DISCLAIMER}</p>
        </div>
      </aside>

      <div className="main-col">
        <header className="topbar">
          <div className="brand">
            <BookOpen size={18} aria-hidden />
            <span className="brand-name">Bakım Defteri</span>
          </div>
          <NavLink to="/hakkinda" className="icon-btn" aria-label="Prototip ve veriler">
            <Info size={20} aria-hidden />
          </NavLink>
        </header>
        <p className="notice">{DISCLAIMER}</p>
        <main id="main" tabIndex={-1}>
          <Outlet />
        </main>
      </div>

      <nav className="tabbar" aria-label="Ana menü">
        {NAV.map(({ to, label, short, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className="tab-link">
            <Icon size={20} aria-hidden />
            <span>{short ?? label}</span>
          </NavLink>
        ))}
      </nav>
      <Toast />
    </div>
  );
}
