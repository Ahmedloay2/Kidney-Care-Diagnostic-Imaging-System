import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Activity,
  Users,
  Server,
  DollarSign,
  FileText,
  Radio,
  Calendar,
  LayoutGrid,
  ClipboardList,
  CreditCard,
  UserCheck,
  HeartPulse,
  Pill,
  KeyRound,
  LogOut,
  Menu,
  X,
  Pill,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const NAV_ITEMS_BY_ROLE = {
  admin: [
    { to: '/admin/users', label: 'Staff & Users', icon: Users },
    { to: '/stations', label: 'Dialysis Stations', icon: Server },
    { to: '/billing/services', label: 'Price List', icon: DollarSign },
    { to: '/dialysis/floor-board', label: 'Floor Board', icon: LayoutGrid },
    { to: '/admin/audit-log', label: 'Audit Log', icon: FileText },
    { to: '/admin/hl7', label: 'HL7 Monitor', icon: Radio },
  ],
  doctor: [
    { to: '/appointments', label: "Today's Appointments", icon: Calendar },
    { to: '/patients', label: 'Patients', icon: Users },
    { to: '/prescriptions', label: 'Prescriptions', icon: Pill },
    { to: '/dialysis/plans', label: 'Dialysis Plans', icon: Activity },
    { to: '/dialysis/floor-board', label: 'Floor Board', icon: LayoutGrid },
    { to: '/studies', label: 'CT Studies & AI', icon: Radio },
    { to: '/reports', label: 'Medical Reports', icon: FileText },
  ],
  nurse: [
    { to: '/dialysis/today', label: "Today's Sessions", icon: ClipboardList },
    { to: '/dialysis/floor-board', label: 'Floor Board', icon: LayoutGrid },
    { to: '/dialysis/plans', label: 'Dialysis Plans', icon: Activity },
    { to: '/patients', label: 'Patients', icon: Users },
  ],
  receptionist: [
    { to: '/patients', label: 'Patients', icon: Users },
    { to: '/appointments', label: 'Appointments', icon: Calendar },
    { to: '/dialysis/floor-board', label: 'Floor Board', icon: LayoutGrid },
    { to: '/studies', label: 'CT Studies', icon: Radio },
    { to: '/billing/invoices', label: 'Billing & Invoices', icon: CreditCard },
  ],
  patient: [
    { to: '/me', label: 'Dashboard', icon: UserCheck },
    { to: '/me/appointments', label: 'My Appointments', icon: Calendar },
    { to: '/me/dialysis', label: 'My Dialysis', icon: HeartPulse },
    { to: '/me/prescriptions', label: 'My Prescriptions', icon: Pill },
    { to: '/me/reports', label: 'My Reports', icon: FileText },
    { to: '/me/scans', label: 'My CT Scans', icon: Activity },
    { to: '/me/invoices', label: 'My Invoices', icon: CreditCard },
  ],
};

export default function MainLayout() {
  const { user, role, logout } = useAuth();
  const navigate = useNavigate();
  const [desktopOpen, setDesktopOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = NAV_ITEMS_BY_ROLE[role] || [];

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const renderNavLinks = () => (
    <nav className="flex-1 space-y-1 px-3 py-4">
      {navItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/me'}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-teal-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`
            }
          >
            <Icon className="h-5 w-5 shrink-0" />
            <span>{item.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );

  const renderSidebarFooter = () => (
    <div className="space-y-1 border-t border-slate-200 p-3">
      <NavLink
        to="/change-password"
        onClick={() => setMobileOpen(false)}
        className={({ isActive }) =>
          `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
            isActive
              ? 'bg-slate-100 text-teal-700'
              : 'text-slate-600 hover:bg-slate-100'
          }`
        }
      >
        <KeyRound className="h-4 w-4" />
        <span>Change Password</span>
      </NavLink>
      <button
        type="button"
        onClick={handleLogout}
        className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-rose-600 transition-colors hover:bg-rose-50"
      >
        <LogOut className="h-4 w-4" />
        <span>Logout</span>
      </button>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-gradient-to-br from-slate-100 via-teal-200/30 to-slate-200 text-slate-900">
      {/* Desktop Sidebar */}
      {desktopOpen && (
        <aside className="hidden w-64 flex-col border-r border-slate-200 bg-white md:flex">
          <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-600 text-white">
                <Activity className="h-5 w-5" />
              </div>
              <div>
                <span className="text-lg font-bold tracking-tight text-slate-900">
                  NephroCare
                </span>
                <p className="text-[11px] font-medium uppercase tracking-wider text-teal-600">
                  {role || 'Portal'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setDesktopOpen(false)}
              title="Close Sidebar"
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {renderNavLinks()}
          {renderSidebarFooter()}
        </aside>
      )}

      {/* Mobile Sidebar Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex md:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-50 flex w-64 flex-col bg-white">
            <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-600 text-white">
                  <Activity className="h-4 w-4" />
                </div>
                <span className="text-lg font-bold text-slate-900">
                  NephroCare
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderNavLinks()}
            {renderSidebarFooter()}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col">
        <header className="flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 md:px-8">
          <div className="flex items-center gap-3">
            {/* Mobile Menu Button */}
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* Desktop Toggle Button */}
            <button
              type="button"
              onClick={() => setDesktopOpen((prev) => !prev)}
              title={desktopOpen ? 'Close Sidebar' : 'Open Sidebar'}
              className="hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:inline-flex"
            >
              <Menu className="h-5 w-5" />
            </button>

            <h1 className="hidden text-sm font-medium text-slate-500 md:block">
              Kidney Care &amp; Diagnostic Imaging System
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-sm font-semibold text-slate-800">
                {user?.full_name || user?.phone || 'User'}
              </p>
              <span className="inline-block rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-medium capitalize text-teal-700">
                {role}
              </span>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}