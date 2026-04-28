import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Heart, Home, FileText, Users, LayoutDashboard, BarChart3, LogOut, LogIn, User } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { appName, tagline } from '../translations';

const Layout = ({ children }) => {
  const location = useLocation();
  const { t, language, changeLanguage } = useAppContext();
  const { currentUser, userRole, userProfile, logout } = useAuth();
  const [showProfile, setShowProfile] = useState(false);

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
      <header style={{
        background: 'rgba(255, 255, 255, 0.9)',
        backdropFilter: 'blur(10px)',
        position: 'sticky',
        top: 0,
        zIndex: 50,
        borderBottom: '1px solid rgba(0,0,0,0.05)'
      }}>
        <div className="container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', height: '80px' }}>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: '700', fontSize: '1.5rem', color: 'var(--text-dark)', textDecoration: 'none' }}>
              <Heart size={28} color="var(--accent-color)" fill="var(--accent-color)" />
              {appName[language]}
            </Link>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-gray)', marginTop: '-4px', marginLeft: '36px' }}>
              {tagline[language]}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '2rem' }}>
            <nav style={{ display: 'flex', gap: '1.5rem', alignItems: 'center' }}>
              {navLinks.map((link) => {
                const isActive = location.pathname === link.path;
                const Icon = link.icon;
                return (
                  <Link
                    key={link.path}
                    to={link.path}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      fontWeight: '500',
                      color: isActive ? 'var(--text-dark)' : 'var(--text-gray)',
                      transition: '0.2s ease',
                      borderBottom: isActive ? '2px solid var(--accent-color)' : '2px solid transparent',
                      paddingBottom: '4px',
                      whiteSpace: 'nowrap',
                      fontSize: '0.95rem'
                    }}
                  >
                    <Icon size={18} />
                    {link.name}
                  </Link>
                );
              })}
            </nav>

            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              {/* Language Toggle Pill */}
              <div style={{
                display: 'flex',
                background: '#f3f4f6',
                borderRadius: '20px',
                padding: '4px',
              }}>
                <button
                  onClick={() => changeLanguage('en')}
                  style={{
                    background: language === 'en' ? '#fff' : 'transparent',
                    border: 'none',
                    borderRadius: '16px',
                    padding: '4px 12px',
                    fontSize: '0.8rem',
                    fontWeight: language === 'en' ? '600' : '500',
                    color: language === 'en' ? 'var(--text-dark)' : 'var(--text-gray)',
                    boxShadow: language === 'en' ? '0 2px 4px rgba(0,0,0,0.05)' : 'none',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease'
                  }}>EN</button>
                <button
                  onClick={() => changeLanguage('hi')}
                  style={{
                    background: language === 'hi' ? '#fff' : 'transparent',
                    border: 'none',
                    borderRadius: '16px',
                    padding: '4px 12px',
                    fontSize: '0.8rem',
                    fontWeight: language === 'hi' ? '600' : '500',
                    color: language === 'hi' ? 'var(--text-dark)' : 'var(--text-gray)',
                    boxShadow: language === 'hi' ? '0 2px 4px rgba(0,0,0,0.05)' : 'none',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease'
                  }}>हिंदी</button>
              </div>

              {/* User identity chip + profile dropdown */}
              {currentUser && userProfile && (
                <div style={{ position: 'relative' }}>
                  <button
                    onClick={() => setShowProfile(p => !p)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      background: '#f3f4f6',
                      border: 'none',
                      borderRadius: '20px',
                      padding: '6px 14px',
                      fontSize: '0.85rem',
                      fontWeight: '600',
                      color: 'var(--text-dark)',
                      cursor: 'pointer',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    <User size={14} />
                    {userProfile.name}
                    <span style={{
                      background: userRole === 'ngo' ? '#dbeafe' : '#dcfce7',
                      color: userRole === 'ngo' ? '#1d4ed8' : '#15803d',
                      fontSize: '0.7rem',
                      fontWeight: '700',
                      padding: '2px 8px',
                      borderRadius: '12px',
                      textTransform: 'uppercase'
                    }}>
                      {userRole === 'ngo' ? 'NGO' : 'Volunteer'}
                    </span>
                  </button>

                  {/* Profile dropdown */}
                  {showProfile && (
                    <>
                      {/* Click-away backdrop */}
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

                        {/* Role badge */}
                        <div style={{ marginBottom: '0.75rem' }}>
                          <span style={{
                            background: userRole === 'ngo' ? '#dbeafe' : '#dcfce7',
                            color: userRole === 'ngo' ? '#1d4ed8' : '#15803d',
                            fontSize: '0.75rem',
                            fontWeight: '700',
                            padding: '3px 10px',
                            borderRadius: '12px',
                            textTransform: 'uppercase'
                          }}>
                            {userRole === 'ngo' ? 'NGO Partner' : 'Volunteer'}
                          </span>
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

              {/* Login / Logout Button */}
              {currentUser ? (
                <button
                  onClick={logout}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    background: '#fee2e2',
                    color: '#e11d48',
                    border: 'none',
                    borderRadius: '16px',
                    padding: '6px 14px',
                    fontSize: '0.85rem',
                    fontWeight: '600',
                    cursor: 'pointer'
                  }}
                >
                  <LogOut size={14} /> Logout
                </button>
              ) : (
                <Link
                  to="/login"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    background: 'var(--accent-color)',
                    color: 'black',
                    border: 'none',
                    borderRadius: '16px',
                    padding: '6px 14px',
                    fontSize: '0.85rem',
                    fontWeight: '600',
                    cursor: 'pointer',
                    textDecoration: 'none'
                  }}
                >
                  <LogIn size={14} /> Login
                </Link>
              )}
            </div>
          </div>
        </div>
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
