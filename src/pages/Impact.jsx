import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { useAppContext } from '../context/AppContext';

const Impact = () => {
  const { t } = useAppContext();

  return (
    <>
      {/* Metrics Section */}
      <section className="section" style={{ background: '#fff' }}>
        <div className="container" style={{ textAlign: 'center' }}>
          <h1 className="heading-lg" style={{ marginBottom: '1rem' }}>{t('impact_title')}</h1>
          <p className="text-lead" style={{ marginBottom: '4rem' }}>{t('impact_sub')}</p>

          <div className="grid-4">
            <div className="card" style={{ background: 'var(--primary-color)', border: 'none', padding: '3rem 2rem' }}>
              <div style={{ fontSize: '3rem', fontWeight: '800', color: '#1A1A1A', marginBottom: '0.5rem', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                450+ <ArrowUpRight size={32} color="#84cc16" style={{ marginLeft: '4px' }} />
              </div>
              <p style={{ fontWeight: '500', color: '#4B5563' }}>{t('home_schools_uplifted')}</p>
            </div>

            <div className="card" style={{ background: 'var(--accent-color)', border: 'none', padding: '3rem 2rem' }}>
              <div style={{ fontSize: '3rem', fontWeight: '800', color: '#1A1A1A', marginBottom: '0.5rem', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                12k+ <ArrowUpRight size={32} color="#fff" style={{ marginLeft: '4px' }} />
              </div>
              <p style={{ fontWeight: '500', color: '#3f6212' }}>{t('impact_m1')}</p>
            </div>

            <div className="card" style={{ background: '#f3f4f6', border: 'none', padding: '3rem 2rem' }}>
              <div style={{ fontSize: '3rem', fontWeight: '800', color: '#1A1A1A', marginBottom: '0.5rem' }}>
                2,100
              </div>
              <p style={{ fontWeight: '500', color: '#4B5563' }}>{t('impact_m2')}</p>
            </div>

            <div className="card" style={{ background: '#fff', border: '2px solid #f3f4f6', padding: '3rem 2rem' }}>
              <div style={{ fontSize: '3rem', fontWeight: '800', color: '#1A1A1A', marginBottom: '0.5rem' }}>
                85
              </div>
              <p style={{ fontWeight: '500', color: '#4B5563' }}>{t('impact_m3')}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Before vs After Section */}
      <section className="section" style={{ background: '#fafafa' }}>
        <div className="container">
          <div style={{ textAlign: 'center', marginBottom: '4rem' }}>
            <h2 className="heading-lg">{t('impact_trans_title')}</h2>
            <p className="text-lead">{t('impact_trans_sub')}</p>
          </div>

          <div className="card" style={{ padding: '0', overflow: 'hidden' }}>
            <div className="grid-2" style={{ gap: '0' }}>
              {/* Before */}
              <div style={{ padding: '3rem', background: '#fff' }}>
                <div style={{ display: 'inline-block', padding: '6px 16px', background: '#fee2e2', color: '#991b1b', borderRadius: '20px', fontWeight: '600', fontSize: '0.85rem', marginBottom: '1.5rem' }}>
                  {t('impact_before_label')}
                </div>
                <div style={{ width: '100%', height: '200px', marginBottom: '2rem', borderRadius: '12px', overflow: 'hidden' }}>
                  <img src="https://images.unsplash.com/photo-1661345665867-63e6b12b774a?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8MjAyfHxpbmRpYW4lMjBnb3Zlcm5tZW50JTIwc2Nob29sJTIwcnVuZG93bnxlbnwwfHwwfHx8MA%3D%3D" alt="Run down building." style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </div>
                <h3 className="heading-md" style={{ color: '#4B5563', marginBottom: '1.5rem' }}>{t('impact_before_title')}</h3>
                <ul style={{ color: '#6b7280', display: 'flex', flexDirection: 'column', gap: '1rem', listStyle: 'disc', paddingLeft: '1.5rem' }}>
                  <li>{t('impact_b1')}</li>
                  <li>{t('impact_b2')}</li>
                  <li>{t('impact_b3')}</li>
                </ul>
              </div>

              {/* After */}
              <div style={{ padding: '3rem', background: 'var(--primary-color)' }}>
                <div style={{ display: 'inline-block', padding: '6px 16px', background: 'var(--accent-color)', color: '#1A1A1A', borderRadius: '20px', fontWeight: '600', fontSize: '0.85rem', marginBottom: '1.5rem' }}>
                  {t('impact_after_label')}
                </div>
                <div style={{ width: '100%', height: '200px', marginBottom: '2rem', borderRadius: '12px', overflow: 'hidden' }}>
                  <img src="https://images.unsplash.com/photo-1692269725836-fbd72e98883f?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8OHx8aW5kaWFuJTIwZ292ZXJubWVudCUyMHNjaG9vbCUyMGVuZ2FnZWR8ZW58MHx8MHx8fDA%3D" alt="Indian students studying." style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </div>
                <h3 className="heading-md" style={{ color: '#1A1A1A', marginBottom: '1.5rem' }}>{t('impact_after_title')}</h3>
                <ul style={{ color: '#1A1A1A', display: 'flex', flexDirection: 'column', gap: '1rem', listStyle: 'disc', paddingLeft: '1.5rem' }}>
                  <li>{t('impact_a1')}</li>
                  <li>{t('impact_a2')}</li>
                  <li>{t('impact_a3')}</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};

export default Impact;
