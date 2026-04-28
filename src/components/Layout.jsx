import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Heart, Home, FileText, Users, LayoutDashboard, BarChart3, LogOut, LogIn, User, Menu, X } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { appName, tagline } from '../translations';

const Layout = ({ children }) => {
  const location = useLocation();
  const { t, language, changeLanguage } = useAppContext();
  const { currentUser, userRole, userProfile, logout } = useAuth();
  const [showProfile, setShowProfile] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // ── Role-based nav links ──────────────────────────────────
  // Common to all roles
  const navLinks = [
    { name: t('nav_home'), path: '/', icon: Home },
    { name: t('nav_dashboard'), path: '/dashboard', icon: LayoutDashboard },
  ];

  if (!currentUser) {
    // Reporter (unauthenticated): can report an issue and view dashboard
    navLinks.push({ name: 'Report Issue', path: '/report', icon: FileText });
  } else if (userRole === 'volunteer') {
    // Volunteer: opportunities + directory
    navLinks.push({ name: 'Opportunities', path: '/opportunities', icon: FileText });
    navLinks.push({ name: t('nav_connect'), path: '/connect', icon: Users });
  } else if (userRole === 'ngo') {
    // NGO: opportunities (post + manage) + directory
    navLinks.push({ name: 'Opportunities', path: '/opportunities', icon: FileText });
    navLinks.push({ name: t('nav_connect'), path: '/connect', icon: Users });
  }

  // Impact always last
  navLinks.push({ name: t('nav_impact'), path: '/impact', icon: BarChart3 });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <style>{`
        .navbar-container {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 0.5rem 1rem;
          max-width: 1280px;
          margin: 0 auto;
          width: 100%;
          min-height: 60px;
        }
        .nav-left {
          display: flex;
          flex-direction: column;
          justify-content: center;
          flex: 1;
          overflow: hidden;
        }
        .nav-center {
          display: flex;
          gap: 1.25rem;
          align-items: center;
          flex: auto;
          justify-content: center;
        }
        .nav-right {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          flex: 1;
          justify-content: flex-end;
        }
        .nav-link {
          display: flex;
          align-items: center;
          gap: 6px;
          font-weight: 500;
          color: var(--text-gray);
          transition: all 0.2s ease;
          border-bottom: 2px solid transparent;
          padding-bottom: 4px;
          white-space: nowrap;
          font-size: 0.95rem;
          text-decoration: none;
        }
        .nav-link:hover {
          color: var(--accent-color);
        }
        .nav-link.active {
          color: var(--text-dark);
          border-bottom: 2px solid var(--accent-color);
        }
        .logout-btn {
          display: flex;
          align-items: center;
          gap: 6px;
          background: #fee2e2;
          color: #dc2626;
          border: none;
          border-radius: 8px;
          padding: 6px 12px;
          font-size: 0.85rem;
          font-weight: 500;
          cursor: pointer;
          transition: background 0.2s;
          white-space: nowrap;
        }
        .logout-btn:hover {
          background: #fecaca;
        }
        .login-btn {
          display: flex;
          align-items: center;
          gap: 6px;
          background: var(--accent-color);
          color: black;
          border: none;
          border-radius: 8px;
          padding: 6px 12px;
          font-size: 0.85rem;
          font-weight: 500;
          cursor: pointer;
          text-decoration: none;
          transition: opacity 0.2s;
          white-space: nowrap;
        }
        .login-btn:hover {
          opacity: 0.9;
        }
        .lang-toggle {
          display: flex;
          background: #f3f4f6;
          border-radius: 8px;
          padding: 4px;
          gap: 4px;
        }
        .lang-btn {
          border: none;
          border-radius: 6px;
          padding: 4px 10px;
          font-size: 0.8rem;
          font-weight: 500;
          color: var(--text-gray);
          background: transparent;
          cursor: pointer;
          transition: all 0.2s;
          white-space: nowrap;
        }
        .lang-btn.active {
          background: white;
          color: var(--text-dark);
          font-weight: 600;
          box-shadow: 0 1px 2px rgba(0,0,0,0.05);
        }
        .mobile-menu-btn {
          display: none;
          background: none;
          border: none;
          cursor: pointer;
          color: var(--text-dark);
        }
        .mobile-nav {
          display: none;
        }
        @media (max-width: 1024px) {
          .nav-center { display: none; }
          .nav-right { display: none; }
          .mobile-menu-btn { display: block; }
          .mobile-nav {
            display: flex;
            flex-direction: column;
            background: white;
            padding: 1rem 2rem;
            border-bottom: 1px solid #e5e7eb;
            gap: 1rem;
          }
        }
      `}</style>

      <header style={{
        background: 'rgba(255, 255, 255, 0.95)',
        backdropFilter: 'blur(10px)',
        position: 'sticky',
        top: 0,
        zIndex: 50,
        borderBottom: '1px solid #e5e7eb',
        boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
      }}>
        <div className="navbar-container">
          
          {/* Left: Logo & App Name */}
          <div className="nav-left">
            <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: '700', fontSize: '1.125rem', color: 'var(--text-dark)', textDecoration: 'none', whiteSpace: 'nowrap' }}>
              <Heart size={24} color="var(--accent-color)" fill="var(--accent-color)" style={{ flexShrink: 0 }} />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{appName[language]}</span>
            </Link>
            <div style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: '0', marginLeft: '32px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', lineHeight: '1.25' }}>
              {tagline[language]}
            </div>
          </div>

          {/* Center: Nav Links */}
          <nav className="nav-center">
            {navLinks.map((link) => {
              const isActive = location.pathname === link.path;
              const Icon = link.icon;
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  className={`nav-link ${isActive ? 'active' : ''}`}
                >
                  <Icon size={18} />
                  {link.name}
                </Link>
              );
            })}
          </nav>

          {/* Right: Lang Toggle + User + Logout */}
          <div className="nav-right">
            <div className="lang-toggle">
              <button
                className={`lang-btn ${language === 'en' ? 'active' : ''}`}
                onClick={() => changeLanguage('en')}
              >EN</button>
              <button
                className={`lang-btn ${language === 'hi' ? 'active' : ''}`}
                onClick={() => changeLanguage('hi')}
              >हिंदी</button>
            </div>

            {currentUser && userProfile && (
              <div style={{ position: 'relative' }}>
                <button
                  onClick={() => setShowProfile(p => !p)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    background: 'transparent',
                    border: 'none',
                    padding: '4px',
                    cursor: 'pointer',
                    textAlign: 'left'
                  }}
                >
                  <div style={{
                    width: '32px', height: '32px',
                    background: userRole === 'ngo' ? '#dbeafe' : '#dcfce7',
                    borderRadius: '50%',
                    display: 'flex', alignItems: 'center', justifyContent: 'center'
                  }}>
                    <User size={16} color={userRole === 'ngo' ? '#1d4ed8' : '#15803d'} />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <span style={{ fontSize: '0.85rem', fontWeight: '600', color: 'var(--text-dark)', lineHeight: '1.2' }}>
                      {userProfile.name}
                    </span>
                    <span style={{
                      background: userRole === 'ngo' ? '#bfdbfe' : '#bbf7d0',
                      color: userRole === 'ngo' ? '#1e40af' : '#166534',
                      fontSize: '0.65rem',
                      fontWeight: '700',
                      padding: '2px 6px',
                      borderRadius: '12px',
                      textTransform: 'uppercase',
                      marginTop: '2px',
                      display: 'inline-block',
                      alignSelf: 'flex-start'
                    }}>
                      {userRole === 'ngo' ? 'NGO' : 'VOLUNTEER'}
                    </span>
                  </div>
                </button>

                {/* Profile dropdown */}
                {showProfile && (
                  <>
                    <div
                      onClick={() => setShowProfile(false)}
                      style={{ position: 'fixed', inset: 0, zIndex: 99 }}
                    />
                    <div style={{
                      position: 'absolute',
                      top: 'calc(100% + 10px)',
                      right: 0,
                      background: '#fff',
                      border: '1px solid #e5e7eb',
                      borderRadius: '12px',
                      boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
                      padding: '1.25rem',
                      minWidth: '240px',
                      zIndex: 100
                    }}>
                      {/* Header */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '1rem' }}>
                        <div style={{
                          width: '40px', height: '40px',
                          background: userRole === 'ngo' ? '#dbeafe' : '#dcfce7',
                          borderRadius: '50%',
                          display: 'flex', alignItems: 'center', justifyContent: 'center'
                        }}>
                          <User size={20} color={userRole === 'ngo' ? '#1d4ed8' : '#15803d'} />
                        </div>
                        <div>
                          <p style={{ fontWeight: '700', fontSize: '0.95rem', margin: 0, color: 'var(--text-dark)' }}>
                            {userProfile.name}
                          </p>
                          <p style={{ fontSize: '0.75rem', color: 'var(--text-gray)', margin: 0 }}>
                            {userProfile.email}
                          </p>
                        </div>
                      </div>

                      {/* Location */}
                      {userProfile.district && (
                        <div style={{ marginBottom: '0.5rem', fontSize: '0.85rem', color: 'var(--text-gray)' }}>
                          📍 {userProfile.district}
                        </div>
                      )}

                      {/* Skills / Focus Area */}
                      {userRole === 'volunteer' && userProfile.skills?.length > 0 && (
                        <div style={{ marginTop: '0.5rem' }}>
                          <p style={{ fontSize: '0.75rem', fontWeight: '600', color: 'var(--text-light)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '6px' }}>Skills</p>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                            {userProfile.skills.map(s => (
                              <span key={s} style={{ background: '#f0fdf4', color: '#166534', fontSize: '0.75rem', padding: '2px 8px', borderRadius: '10px', border: '1px solid #bbf7d0' }}>{s}</span>
                            ))}
                          </div>
                        </div>
                      )}
                      {userRole === 'ngo' && userProfile.focusArea && (
                        <div style={{ marginTop: '0.5rem', fontSize: '0.85rem', color: 'var(--text-gray)' }}>
                          🎯 Focus: {userProfile.focusArea}
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            )}

            {currentUser ? (
              <button onClick={logout} className="logout-btn">
                <LogOut size={16} /> Logout
              </button>
            ) : (
              <Link to="/login" className="login-btn">
                <LogIn size={16} /> Login
              </Link>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button className="mobile-menu-btn" onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}>
            {isMobileMenuOpen ? <X size={28} /> : <Menu size={28} />}
          </button>
        </div>

        {/* Mobile Navigation Area */}
        {isMobileMenuOpen && (
          <div className="mobile-nav">
            {navLinks.map((link) => {
              const isActive = location.pathname === link.path;
              const Icon = link.icon;
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={`nav-link ${isActive ? 'active' : ''}`}
                  style={{ fontSize: '1.1rem', padding: '0.5rem 0' }}
                >
                  <Icon size={20} />
                  {link.name}
                </Link>
              );
            })}
            
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid #e5e7eb' }}>
              <div className="lang-toggle">
                <button className={`lang-btn ${language === 'en' ? 'active' : ''}`} onClick={() => changeLanguage('en')}>EN</button>
                <button className={`lang-btn ${language === 'hi' ? 'active' : ''}`} onClick={() => changeLanguage('hi')}>हिंदी</button>
              </div>

              {currentUser ? (
                <button onClick={logout} className="logout-btn" style={{ marginLeft: 'auto' }}>
                  <LogOut size={16} /> Logout
                </button>
              ) : (
                <Link to="/login" className="login-btn" style={{ marginLeft: 'auto' }}>
                  <LogIn size={16} /> Login
                </Link>
              )}
            </div>
            
            {currentUser && userProfile && (
              <div style={{ marginTop: '1rem', display: 'flex', alignItems: 'center', gap: '10px' }}>
                 <div style={{
                    width: '36px', height: '36px',
                    background: userRole === 'ngo' ? '#dbeafe' : '#dcfce7',
                    borderRadius: '50%',
                    display: 'flex', alignItems: 'center', justifyContent: 'center'
                  }}>
                    <User size={18} color={userRole === 'ngo' ? '#1d4ed8' : '#15803d'} />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <span style={{ fontSize: '0.85rem', fontWeight: '600', color: 'var(--text-dark)', lineHeight: '1.2' }}>
                      {userProfile.name}
                    </span>
                    <span style={{
                      background: userRole === 'ngo' ? '#bfdbfe' : '#bbf7d0',
                      color: userRole === 'ngo' ? '#1e40af' : '#166534',
                      fontSize: '0.65rem',
                      fontWeight: '700',
                      padding: '2px 6px',
                      borderRadius: '12px',
                      textTransform: 'uppercase',
                      marginTop: '2px',
                      display: 'inline-block',
                      alignSelf: 'flex-start'
                    }}>
                      {userRole === 'ngo' ? 'NGO' : 'VOLUNTEER'}
                    </span>
                  </div>
              </div>
            )}
          </div>
        )}
      </header>

      <main style={{ flex: 1 }}>
        {children}
      </main>

      <footer style={{ background: 'var(--primary-color)', padding: '3rem 0', marginTop: 'auto' }}>
        <div className="container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: '700', fontSize: '1.25rem', marginBottom: '4px' }}>
              <Heart size={20} color="var(--text-dark)" fill="var(--text-dark)" />
              {appName[language]}
            </div>
            <p style={{ color: 'var(--text-gray)', fontSize: '0.9rem' }}>{t('footer_tag')}</p>
          </div>
          <div style={{ color: 'var(--text-gray)', fontSize: '0.9rem' }}>
            {t('footer_copy')}
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Layout;
