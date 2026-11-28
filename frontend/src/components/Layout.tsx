import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  ArrowLeftRight, ChartNoAxesCombined, CircleHelp, CreditCard, LayoutDashboard,
  LogOut, ReceiptText, UsersRound, WalletCards,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { initials } from './format';
import LogoutDialog from './LogoutDialog';

const links = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/groups', label: 'Groups', icon: UsersRound },
  { to: '/expenses/new', label: 'Add expense', icon: CreditCard },
  { to: '/expenses', label: 'Expense history', icon: ReceiptText, end: true },
  { to: '/settlements', label: 'Settlements', icon: ArrowLeftRight },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [showLogoutDialog, setShowLogoutDialog] = useState(false);

  function confirmLogout() {
    logout();
    setShowLogoutDialog(false);
    navigate('/login', { replace: true });
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <NavLink to="/" className="brand">
          <span className="brand-mark"><WalletCards size={21} /></span>
          <span>split<span className="brand-light">smart</span></span>
        </NavLink>
        <div className="workspace-label">WORKSPACE</div>
        <nav className="side-nav" aria-label="Main navigation">
          {links.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <Icon size={18} strokeWidth={1.9} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="help-card">
            <span className="help-icon"><CircleHelp size={18} /></span>
            <div><strong>Need a hand?</strong><small>Keep your group in sync.</small></div>
          </div>
          <div className="profile-row">
            <div className="profile-avatar">{initials(user?.name || 'SplitSmart')}</div>
            <div className="profile-name"><strong>{user?.name || 'SplitSmart'}</strong><small>{user?.email || 'Personal workspace'}</small></div>
          </div>
        </div>
      </aside>
      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumb"><ChartNoAxesCombined size={16} /><span>Workspace</span><span className="crumb-slash">/</span><strong>Overview</strong></div>
          <div className="topbar-right"><span className="online-dot" /><span className="topbar-currency">INR · Indian Rupee</span><span className="topbar-user-name">{user?.name}</span><button className="logout-trigger" onClick={() => setShowLogoutDialog(true)} aria-label="Log out" title="Log out"><LogOut size={17} /></button></div>
        </header>
        <div className="page-content"><Outlet /></div>
      </main>
      {showLogoutDialog && <LogoutDialog onCancel={() => setShowLogoutDialog(false)} onConfirm={confirmLogout} />}
    </div>
  );
}
