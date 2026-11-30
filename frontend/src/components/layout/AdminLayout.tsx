import React, { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Receipt,
  History,
  LogOut,
  Menu,
  X,
  ChevronRight,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../store/store';
import { logout } from '../../store/slices/authSlice';

interface AdminLayoutProps {
  children: React.ReactNode;
}

const getBreadcrumb = (
  pathname: string,
): { parent?: { label: string; to: string }; current: string } => {
  if (pathname === '/') return { current: 'Clinic Overview' };
  if (pathname === '/patients') return { current: 'Patient Directory' };
  if (pathname === '/patients/new') {
    return { parent: { label: 'Patients', to: '/patients' }, current: 'Add Patient' };
  }
  if (pathname.startsWith('/patients/') && pathname.endsWith('/edit')) {
    return { parent: { label: 'Patients', to: '/patients' }, current: 'Edit Patient' };
  }
  if (pathname.startsWith('/patients/')) {
    return { parent: { label: 'Patients', to: '/patients' }, current: 'Patient Details' };
  }
  if (pathname === '/billing') return { current: 'Billing & Invoices' };
  if (pathname === '/billing/new') {
    return { parent: { label: 'Billing', to: '/billing' }, current: 'Create Bill' };
  }
  if (pathname.startsWith('/billing/') && pathname.endsWith('/edit')) {
    return { parent: { label: 'Billing', to: '/billing' }, current: 'Edit Bill' };
  }
  if (pathname.startsWith('/billing/')) {
    return { parent: { label: 'Billing', to: '/billing' }, current: 'Bill Details' };
  }
  if (pathname === '/payments') return { current: 'Payment History' };
  return { current: 'PatientCare' };
};

export const AdminLayout: React.FC<AdminLayoutProps> = ({ children }) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAppSelector((state) => state.auth);

  const breadcrumb = getBreadcrumb(location.pathname);

  const handleLogout = () => {
    dispatch(logout());
    navigate('/login');
  };

  const closeMenu = () => setMenuOpen(false);

  return (
    <div className="app-shell">
      <header className="top-nav">
        <div className="top-nav-inner">
          <Link to="/" className="brand-mark" onClick={closeMenu}>
            <span className="brand-square">P</span>
            <span className="brand-title">PatientCare</span>
          </Link>

          <nav className="top-nav-links" aria-label="Primary navigation">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                isActive ? 'top-nav-link active' : 'top-nav-link'
              }
            >
              <LayoutDashboard size={15} />
              <span>Dashboard</span>
            </NavLink>

            <NavLink
              to="/patients"
              className={({ isActive }) =>
                isActive ? 'top-nav-link active' : 'top-nav-link'
              }
            >
              <Users size={15} />
              <span>Patients</span>
            </NavLink>

            <NavLink
              to="/billing"
              className={({ isActive }) =>
                isActive ? 'top-nav-link active' : 'top-nav-link'
              }
            >
              <Receipt size={15} />
              <span>Billing</span>
            </NavLink>

            <NavLink
              to="/payments"
              className={({ isActive }) =>
                isActive ? 'top-nav-link active' : 'top-nav-link'
              }
            >
              <History size={15} />
              <span>Payments</span>
            </NavLink>
          </nav>

          <div className="top-nav-right">
            <div className="user-chip">
              <span>{user?.name || user?.email}</span>
              {user?.role && <span className="user-role">{user.role}</span>}
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="btn btn-outline btn-sm"
            >
              <LogOut size={14} />
              <span>Log out</span>
            </button>

            <button
              type="button"
              className="menu-toggle"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation"
            >
              {menuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>
      </header>

      {menuOpen && (
        <div className="mobile-drawer">
          <NavLink
            to="/"
            end
            onClick={closeMenu}
            className={({ isActive }) =>
              isActive ? 'mobile-nav-link active' : 'mobile-nav-link'
            }
          >
            <LayoutDashboard size={16} />
            <span>Dashboard</span>
          </NavLink>
          <NavLink
            to="/patients"
            onClick={closeMenu}
            className={({ isActive }) =>
              isActive ? 'mobile-nav-link active' : 'mobile-nav-link'
            }
          >
            <Users size={16} />
            <span>Patients</span>
          </NavLink>
          <NavLink
            to="/billing"
            onClick={closeMenu}
            className={({ isActive }) =>
              isActive ? 'mobile-nav-link active' : 'mobile-nav-link'
            }
          >
            <Receipt size={16} />
            <span>Billing</span>
          </NavLink>
          <NavLink
            to="/payments"
            onClick={closeMenu}
            className={({ isActive }) =>
              isActive ? 'mobile-nav-link active' : 'mobile-nav-link'
            }
          >
            <History size={16} />
            <span>Payment History</span>
          </NavLink>
        </div>
      )}

      <div className="sub-bar">
        <div className="sub-bar-inner">
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <span>PatientCare</span>
            <ChevronRight size={13} color="var(--text-muted)" />
            {breadcrumb.parent && (
              <>
                <Link to={breadcrumb.parent.to}>{breadcrumb.parent.label}</Link>
                <ChevronRight size={13} color="var(--text-muted)" />
              </>
            )}
            <span className="breadcrumb-current">{breadcrumb.current}</span>
          </nav>
        </div>
      </div>

      <main className="main-content">{children}</main>
    </div>
  );
};
