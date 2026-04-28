import React from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Users, MapPin } from 'lucide-react';
import { useAppContext } from '../context/AppContext';

const Home = () => {
  const { t } = useAppContext();

  return (
    <>
      <section style={{
        padding: '6rem 0',
        background: 'linear-gradient(135deg, rgba(255, 247, 204, 0.4) 0%, rgba(255, 255, 255, 0) 100%)'
      }}>
        <div className="container grid-2" style={{ alignItems: 'center' }}>
          <div>
            <h1 className="heading-lg">
              {t('home_hero_title1')} <span style={{ color: '#84cc16' }}>{t('home_hero_title2')}</span><br />
              {t('home_hero_title3')}
            </h1>
            <p className="text-lead">
              {t('home_hero_sub')}
            </p>
            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', marginTop: '2rem' }}>
              {/* Reporter CTA — no login */}
              <Link to="/report" className="btn btn-primary" style={{ padding: '0.875rem 1.5rem', fontSize: '1rem', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <MapPin size={18} /> Report a School Issue
              </Link>
              {/* Volunteer CTA */}
              <Link to="/volunteer-signup" className="btn btn-secondary" style={{ padding: '0.875rem 1.5rem', fontSize: '1rem', fontWeight: '600' }}>
                Join as Volunteer →
              </Link>
              {/* NGO CTA */}
              <Link to="/ngo-signup" className="btn btn-secondary" style={{ padding: '0.875rem 1.5rem', fontSize: '1rem', fontWeight: '600' }}>
                Register NGO →
              </Link>
            </div>
          </div>
          <div style={{ position: 'relative' }}>
            <div style={{
              width: '100%',
              aspectRatio: '4/3',
              background: 'var(--primary-color)',
              borderRadius: '24px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              position: 'relative',
              overflow: 'hidden',
              boxShadow: '0 20px 40px rgba(199, 231, 127, 0.3)'
            }}>
              <img
                src="https://images.unsplash.com/photo-1569173675610-42c361a86e37?q=80&w=1167&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D"
                alt="Indian children studying in a rural classroom"
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            </div>

            <div className="card" style={{
              position: 'absolute',
              bottom: '-20px',
              left: '-20px',
              padding: '1.5rem',
              display: 'flex',
              gap: '1rem',
              alignItems: 'center'
            }}>
              <div style={{ background: 'var(--accent-color)', padding: '12px', borderRadius: '50%' }}>
                <BookOpen size={24} color="#1A1A1A" />
              </div>
              <div>
                <h4 style={{ fontSize: '1.5rem', fontWeight: '700', marginBottom: '2px' }}>500+</h4>
                <p style={{ fontSize: '0.875rem', color: 'var(--text-gray)' }}>{t('home_schools_uplifted')}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div style={{ textAlign: 'center', maxWidth: '600px', margin: '0 auto 4rem auto' }}>
            <h2 className="heading-md">{t('home_how_it_works')}</h2>
            <p className="text-lead">{t('home_how_sub')}</p>
          </div>

          <div className="grid-3">
            <div className="card" style={{ textAlign: 'center' }}>
              <div style={{ display: 'inline-flex', padding: '1rem', background: 'rgba(255,247,204,0.5)', borderRadius: '50%', marginBottom: '1.5rem' }}>
                <MapPin size={32} color="#84cc16" />
              </div>
              <h3 className="heading-sm">{t('home_step1_title')}</h3>
              <p style={{ color: 'var(--text-gray)' }}>{t('home_step1_text')}</p>
            </div>
            <div className="card" style={{ textAlign: 'center' }}>
              <div style={{ display: 'inline-flex', padding: '1rem', background: 'rgba(199, 231, 127, 0.3)', borderRadius: '50%', marginBottom: '1.5rem' }}>
                <Users size={32} color="#84cc16" />
              </div>
              <h3 className="heading-sm">{t('home_step2_title')}</h3>
              <p style={{ color: 'var(--text-gray)' }}>{t('home_step2_text')}</p>
            </div>
            <div className="card" style={{ textAlign: 'center' }}>
              <div style={{ display: 'inline-flex', padding: '1rem', background: 'rgba(255,247,204,0.5)', borderRadius: '50%', marginBottom: '1.5rem' }}>
                <BookOpen size={32} color="#84cc16" />
              </div>
              <h3 className="heading-sm">{t('home_step3_title')}</h3>
              <p style={{ color: 'var(--text-gray)' }}>{t('home_step3_text')}</p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};

export default Home;
