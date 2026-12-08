import { BarChart3, CalendarClock, LayoutGrid, LogOut, Plus, ReceiptText, Settings2, Wallet, WalletCards } from 'lucide-react';
import { Link, NavLink, useLocation } from 'react-router-dom';

export function Brand() {
  return <Link className="brand" to="/" aria-label="Spendly home">
    <span className="brand-icon"><Wallet size={23} strokeWidth={2.4} /></span><span>Spendly<span className="brand-dot">.</span></span>
  </Link>;
}
const menu = [
  { to: '/', label: 'Overview', mobile: 'Home', Icon: LayoutGrid },
  { to: '/expenses', label: 'Expenses', mobile: 'Expenses', Icon: ReceiptText },
  { to: '/balance', label: 'Balance history', Icon: WalletCards },
  { to: '/fixed-expenses', label: 'Fixed expenses', mobile: 'Fixed', Icon: CalendarClock },
  { to: '/reports', label: 'Reports', Icon: BarChart3 },
  { to: '/settings', label: 'Settings', mobile: 'Profile', Icon: Settings2 },
];

function MenuLink({ item, mobile = false }) {
  const { to, label, Icon } = item;
  return <NavLink end to={to} className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}>
    <Icon size={20} aria-hidden="true" /><span>{mobile ? item.mobile : label}</span>
  </NavLink>;
}

export function Layout({ context, children }) {
  const { user, setDialog, logout, signingOut, logoutError } = context;
  const { pathname } = useLocation();
  const initials = user.name.trim().split(/\s+/).slice(0, 2).map((word) => Array.from(word)[0]).join('').toUpperCase();
  return <div className="workspace">
    <aside className="sidebar">
      <Brand />
      <nav className="side-menu" aria-label="Main navigation">
        {menu.map((item) => <MenuLink item={item} key={item.to} />)}
      </nav>
      <div className="sidebar-bottom">
        <section className="side-profile">
          <Link to="/settings" className="profile-link"><span className="avatar">{initials}</span>
            <span><strong>{user.name}</strong><small>{user.email}</small></span>
          </Link>
          <button className="icon-button" aria-label="Sign out" disabled={signingOut} onClick={logout}><LogOut size={18} /></button>
        </section>
        {logoutError && <p className="form-error" role="alert">{logoutError}</p>}
      </div>
    </aside>
    <header className="mobile-header"><Brand /><Link className="avatar" aria-label="Profile and settings" to="/settings">{initials}</Link></header>
    <main className="main-area"><div className="page-content" key={pathname}>{children}</div></main>
    <nav className="bottom-nav" aria-label="Mobile navigation">
      {menu.slice(0, 2).map((item) => <MenuLink key={item.to} item={item} mobile />)}
      <button className="fab" type="button" onClick={() => setDialog({ kind: 'expense' })} aria-label="Add expense"><Plus size={27} /></button>
      {menu.slice(3).filter((item) => item.mobile).map((item) => <MenuLink key={item.to} item={item} mobile />)}
    </nav>
  </div>;
}
