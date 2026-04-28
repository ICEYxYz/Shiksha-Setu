import React, { useState, useEffect } from 'react';
import { Building, ShieldCheck, Activity } from 'lucide-react';
import { useAppContext } from '../context/AppContext';

const MyReports = () => {
  const { reportedSchools, t, language, getText } = useAppContext();
  const [reporterName, setReporterName] = useState('');
  
  useEffect(() => {
    // Check if the user has a saved tracking name
    const savedName = localStorage.getItem('edu_user_name');
    if (savedName) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setReporterName(savedName);
    }
  }, []);

  const getStatusBadge = (status) => {
    let internalLabel = status;
    if(status === 'Needs Support') internalLabel = t('status_needs');
    if(status === 'NGO Assigned') internalLabel = t('status_ngo');
    if(status === 'Improving') internalLabel = t('status_improving');
    if(status === 'Improved') internalLabel = t('status_improved');

    switch(status) {
      case 'Needs Support': return <span className="badge badge-warning">{internalLabel}</span>;
      case 'NGO Assigned': return <span className="badge badge-info">{internalLabel}</span>;
      case 'Improving': return <span className="badge badge-success">{internalLabel}</span>;
      case 'Improved': return <span className="badge badge-success">{internalLabel}</span>;
      default: return <span className="badge">{internalLabel}</span>;
    }
  };

  const mySchools = reportedSchools ? reportedSchools.filter(school => {
    const rName = school.reportedBy || school.reporter;
    return rName && rName.toLowerCase() === reporterName.toLowerCase();
  }) : [];

  if (!reportedSchools) {
    return <p style={{ textAlign: 'center', padding: '4rem' }}>{t('loading') || 'Loading...'}</p>;
  }

  return (
    <section className="section">
      <div className="container">
        <div style={{ textAlign: 'center', marginBottom: '4rem' }}>
          <h1 className="heading-lg">{t('my_title')}</h1>
          <p className="text-lead">{t('my_sub')}</p>
        </div>

        {!reporterName ? (
          <div className="card" style={{ textAlign: 'center', padding: '4rem 2rem' }}>
            <h2 className="heading-md" style={{ color: 'var(--text-gray)' }}>{t('my_no_id_title')}</h2>
            <p className="text-lead" style={{ marginBottom: '2rem' }}>{t('my_no_id_sub')}</p>
            <div style={{ maxWidth: '400px', margin: '0 auto', display: 'flex', gap: '1rem' }}>
              <input 
                type="text" 
                placeholder={t('my_input_placeholder')}
                style={{ flex: 1, padding: '0.8rem 1rem', borderRadius: '8px', border: '1px solid #e5e7eb', fontSize: '1rem', outline: 'none' }}
                onChange={e => setReporterName(e.target.value)}
              />
            </div>
          </div>
        ) : mySchools.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '4rem 2rem' }}>
            <h2 className="heading-md" style={{ color: 'var(--text-gray)' }}>{t('my_no_reports_title')}</h2>
            <p className="text-lead">{t('my_no_reports_sub')} <strong>{reporterName}</strong></p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            <h3 className="heading-sm" style={{ color: 'var(--text-dark)' }}>{t('my_tracking_for')} {reporterName}</h3>
            {mySchools.map(school => {
              const safeName = getText(school.schoolName || school.name, language);
              const safeLocation = getText(school.location, language);
              return (
              <div key={school.id || school.firebaseId} className="card" style={{ padding: '2rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem', borderBottom: '1px solid #f3f4f6', paddingBottom: '1.5rem' }}>
                  <div>
                    <h2 className="heading-md" style={{ marginBottom: '0.25rem' }}>{safeName}</h2>
                    <p style={{ color: 'var(--text-gray)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Building size={16} /> {safeLocation}
                    </p>
                  </div>
                  <div>{getStatusBadge(school.status)}</div>
                </div>
                
                <div className="grid-2">
                  <div>
                    <h4 style={{ fontSize: '0.85rem', color: 'var(--text-light)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '8px' }}>{t('dash_assigned_ngo')}</h4>
                    <p style={{ fontWeight: '600', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <ShieldCheck size={18} color="var(--accent-color)" /> {school.ngo || t('dash_none_yet')}
                    </p>
                  </div>
                  
                  <div>
                    <h4 style={{ fontSize: '0.85rem', color: 'var(--text-light)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '8px' }}>{t('my_progress')}</h4>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '0.9rem', fontWeight: '500' }}>
                      <span>{t('my_baseline')}</span>
                      <span style={{ color: 'var(--accent-color)', fontWeight: '700' }}>{school.progress || 0}% {t('my_better')}</span>
                    </div>
                    <div style={{ height: '8px', background: '#f3f4f6', borderRadius: '10px', overflow: 'hidden' }}>
                      <div style={{ height: '100%', background: 'var(--accent-color)', width: `${school.progress || 0}%`, borderRadius: '10px' }}></div>
                    </div>
                  </div>
                </div>
              </div>
            )
            })}
          </div>
        )}
      </div>
    </section>
  );
};

export default MyReports;
