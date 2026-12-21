import React from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Calendar, Compass, LayoutDashboard, LogOut, Sparkles, UserCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout, switchDemoUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleQuickSwitch = async (email, targetPath) => {
    await switchDemoUser(email);
    navigate(targetPath);
  };

  const navItems = [
    { to: '/', label: 'Discover', icon: Compass, end: true },
    { to: '/events-room', label: 'Events Room', icon: Calendar },
    { to: '/schedule', label: 'Schedule', icon: Calendar },
    { to: '/passport', label: 'Passport', icon: Sparkles },
    ...(user?.role === 'organizer' || user?.role === 'admin'
      ? [{ to: '/organizer', label: 'Dashboard', icon: LayoutDashboard }]
      : []),
  ];

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <NavLink to="/" className="brand">
          <motion.span
            className="brand-mark"
            whileHover={{ rotate: -6, scale: 1.06 }}
            transition={{ type: 'spring', stiffness: 400, damping: 20 }}
          >
            C+
          </motion.span>
          <span>
            Connect+
            <span className="brand-sub">Campus Social</span>
          </span>
        </NavLink>

        {user ? (
          <nav className="nav-links" aria-label="Primary navigation">
            {navItems.map(({ to, label, icon: Icon, end }) => {
              const isActive = end ? location.pathname === '/' : location.pathname.startsWith(to);
              return (
                <NavLink key={to} to={to} end={end} className={`nav-link ${isActive ? 'active' : ''}`}>
                  {isActive ? (
                    <motion.span
                      layoutId="nav-active-pill"
                      className="nav-active-pill"
                      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    />
                  ) : null}
                  <span className="nav-link-content">
                    <Icon size={15} /> {label}
                  </span>
                </NavLink>
              );
            })}
          </nav>
        ) : null}

        <div className="nav-actions">
          {user ? (
            <>
              {user.role === 'organizer' ? (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => handleQuickSwitch('aarav@campus.edu', '/')}
                  title="Demo switch to solo student Aarav"
                >
                  <UserCheck size={14} /> Student View
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => handleQuickSwitch('priya.org@campus.edu', '/organizer')}
                  title="Demo switch to organizer Priya"
                >
                  <LayoutDashboard size={14} /> Organizer View
                </button>
              )}

              <div className="user-pill">
                <span className="avatar" style={{ background: user.avatar_color || '#6D28D9' }}>
                  {user.avatar_initials || 'CP'}
                </span>
                <span>{user.full_name.split(' ')[0]}</span>
              </div>

              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  logout();
                  navigate('/login');
                }}
                aria-label="Log out"
              >
                <LogOut size={16} />
              </button>
            </>
          ) : (
            <NavLink to="/login" className="btn btn-primary btn-sm">
              Sign in
            </NavLink>
          )}
        </div>
      </div>
    </header>
  );
}
