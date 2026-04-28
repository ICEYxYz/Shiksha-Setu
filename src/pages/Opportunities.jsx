import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import {
  Users, MapPin, Briefcase, CheckCircle2, Star,
  PlusCircle, ListChecks, ChevronDown, ChevronUp, UserCheck, Loader
} from 'lucide-react';

/* ── shared helpers ── */
const inputStyle = {
  width: '100%', padding: '0.85rem 1rem', borderRadius: '8px',
  border: '1px solid #e5e7eb', fontSize: '0.95rem', outline: 'none',
  background: '#fff', boxSizing: 'border-box'
};
const labelStyle = { display: 'block', fontWeight: '600', marginBottom: '0.5rem', fontSize: '0.9rem', color: '#374151' };

const SkillChip = ({ label }) => (
  <span style={{ padding: '3px 10px', borderRadius: '12px', background: '#f3f4f6', color: '#374151', fontSize: '0.78rem', fontWeight: '600' }}>
    {label}
  </span>
);

const StatusBadge = ({ status }) => {
  const map = {
    applied: ['#fef3c7', '#92400e', 'Applied'],
    assigned: ['#dcfce7', '#15803d', 'Assigned ✓'],
    open: ['#dbeafe', '#1e40af', 'Open'],
  };
  const [bg, fg, label] = map[status] || ['#f3f4f6', '#374151', status];
  return (
    <span style={{ padding: '2px 10px', borderRadius: '12px', background: bg, color: fg, fontSize: '0.75rem', fontWeight: '700' }}>
      {label}
    </span>
  );
};

/* ─────────────────────────────────────────────
   NGO SECTION: Post Opportunity Form
───────────────────────────────────────────── */
const PostOpportunityForm = ({ onPost }) => {
  const { currentUser, userProfile } = useAuth();
  const [formData, setFormData] = useState({
    title: '', location: '', volunteersNeeded: 1, requiredSkills: '', description: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleChange = e => setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async e => {
    e.preventDefault();
    if (!currentUser) return;
    setSubmitting(true);
    await onPost({
      ...formData,
      ngoId: currentUser.uid,
      ngoName: userProfile?.name || currentUser.displayName || 'Registered NGO',
      status: 'open'
    });
    setFormData({ title: '', location: '', volunteersNeeded: 1, requiredSkills: '', description: '' });
    setSuccess(true);
    setSubmitting(false);
    setTimeout(() => setSuccess(false), 3500);
  };

  if (success) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center', background: '#f0fdf4', borderRadius: '12px', color: '#166534', border: '1px solid #bbf7d0' }}>
        <CheckCircle2 size={48} style={{ margin: '0 auto 0.75rem' }} color="#16a34a" />
        <h3 style={{ fontWeight: '700', marginBottom: '0.25rem' }}>Opportunity Published!</h3>
        <p style={{ fontSize: '0.9rem', margin: 0 }}>Volunteers will be notified and can apply now.</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div>
        <label style={labelStyle}>Opportunity Title *</label>
        <input required name="title" value={formData.title} onChange={handleChange}
          placeholder="e.g. Seeking Primary Math Tutors" style={inputStyle} />
      </div>

      <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
        <div style={{ flex: '1 1 45%' }}>
          <label style={labelStyle}>Location *</label>
          <input required name="location" value={formData.location} onChange={handleChange}
            placeholder="e.g. Bhopal or Remote" style={inputStyle} />
        </div>
        <div style={{ flex: '1 1 45%' }}>
          <label style={labelStyle}>Volunteers Needed *</label>
          <input required name="volunteersNeeded" value={formData.volunteersNeeded} onChange={handleChange}
            type="number" min="1" style={inputStyle} />
        </div>
      </div>

      <div>
        <label style={labelStyle}>Required Skills</label>
        <input name="requiredSkills" value={formData.requiredSkills} onChange={handleChange}
          placeholder="e.g. Teaching, Mentoring, Administration (comma-separated)" style={inputStyle} />
      </div>

      <div>
        <label style={labelStyle}>Description *</label>
        <textarea required name="description" value={formData.description} onChange={handleChange}
          rows={4} placeholder="Describe the role, time commitment, and what volunteers will be doing…"
          style={{ ...inputStyle, resize: 'vertical' }} />
      </div>

      <button type="submit" className="btn btn-primary" disabled={submitting}
        style={{ display: 'flex', alignItems: 'center', gap: '8px', justifyContent: 'center', opacity: submitting ? 0.7 : 1 }}>
        {submitting ? <><Loader size={18} /> Publishing…</> : <><PlusCircle size={18} /> Publish Opportunity</>}
      </button>
    </form>
  );
};

/* ─────────────────────────────────────────────
   NGO SECTION: My Opportunities + Applicants
───────────────────────────────────────────── */
const ApplicationRow = ({ app, allVolunteers, opportunityId, onAssign }) => {
  const vol = allVolunteers.find(v => v.uid === app.userId);
  const name = vol?.name || app.userId;
  const skills = Array.isArray(vol?.skills) ? vol.skills : [];
  const district = vol?.district || '';
  const isAssigned = app.status === 'assigned';

  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap',
      gap: '0.75rem', padding: '0.875rem 1rem', background: isAssigned ? '#f0fdf4' : '#fafafa',
      borderRadius: '8px', border: `1px solid ${isAssigned ? '#bbf7d0' : '#f3f4f6'}`
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1 }}>
        {/* Avatar initials */}
        <div style={{ width: 36, height: 36, borderRadius: '50%', background: '#dcfce7', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '700', fontSize: '0.8rem', color: '#15803d', flexShrink: 0 }}>
          {(name[0] || '?').toUpperCase()}
        </div>
        <div>
          <p style={{ fontWeight: '600', margin: 0, fontSize: '0.9rem' }}>{name}</p>
          {district && <p style={{ margin: 0, fontSize: '0.75rem', color: '#6b7280' }}>📍 {district}</p>}
          {skills.length > 0 && (
            <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', marginTop: '4px' }}>
              {skills.slice(0, 3).map(s => <SkillChip key={s} label={s} />)}
            </div>
          )}
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        <StatusBadge status={app.status} />
        {!isAssigned && (
          <button
            onClick={() => onAssign(opportunityId, app.id, app.userId)}
            className="btn btn-primary"
            style={{ padding: '0.35rem 0.875rem', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '5px' }}
          >
            <UserCheck size={15} /> Assign
          </button>
        )}
      </div>
    </div>
  );
};

const MyOpportunityCard = ({ opp, applications, allVolunteers, onAssign }) => {
  const [expanded, setExpanded] = useState(false);
  const oppApps = applications.filter(a => a.opportunityId === opp.firebaseId);
  const assignedCount = oppApps.filter(a => a.status === 'assigned').length;

  return (
    <div className="card" style={{ padding: '1.5rem', border: '1px solid #e5e7eb' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div style={{ flex: 1 }}>
          <h3 style={{ fontWeight: '700', fontSize: '1.05rem', margin: '0 0 6px' }}>{opp.title}</h3>
          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', fontSize: '0.85rem', color: '#6b7280' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><MapPin size={14} /> {opp.location}</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><Users size={14} /> Needed: {opp.volunteersNeeded}</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><ListChecks size={14} /> Applications: <strong>{oppApps.length}</strong></span>
            {assignedCount > 0 && <span style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#15803d' }}><UserCheck size={14} /> Assigned: {assignedCount}</span>}
          </div>
        </div>
        <button
          onClick={() => setExpanded(p => !p)}
          style={{ display: 'flex', alignItems: 'center', gap: '4px', background: '#f3f4f6', border: 'none', borderRadius: '8px', padding: '0.4rem 0.875rem', cursor: 'pointer', fontWeight: '600', fontSize: '0.85rem' }}
        >
          {expanded ? <><ChevronUp size={16} /> Hide</> : <><ChevronDown size={16} /> View Applicants ({oppApps.length})</>}
        </button>
      </div>

      {/* Skills */}
      {opp.requiredSkills && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px', marginTop: '0.75rem' }}>
          {opp.requiredSkills.split(',').map(s => <SkillChip key={s} label={s.trim()} />)}
        </div>
      )}

      {/* Applicants panel */}
      {expanded && (
        <div style={{ marginTop: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.75rem', borderTop: '1px solid #f3f4f6', paddingTop: '1.25rem' }}>
          {oppApps.length === 0 ? (
            <p style={{ color: '#6b7280', fontSize: '0.9rem', margin: 0 }}>No applications yet.</p>
          ) : (
            oppApps.map(app => (
              <ApplicationRow
                key={app.id}
                app={app}
                allVolunteers={allVolunteers}
                opportunityId={opp.firebaseId}
                onAssign={onAssign}
              />
            ))
          )}
        </div>
      )}
    </div>
  );
};

/* ─────────────────────────────────────────────
   VOLUNTEER SECTION: Opportunities Feed
───────────────────────────────────────────── */
const OpportunityFeedCard = ({ opp, hasApplied, applicantCount, onApply, onLoginRequired }) => {
  const { currentUser, userRole } = useAuth();
  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h3 className="heading-md" style={{ margin: '0 0 0.5rem 0' }}>{opp.title}</h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', color: '#6b7280', fontSize: '0.875rem' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><MapPin size={15} /> {opp.location}</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><Users size={15} /> Needed: {opp.volunteersNeeded}</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><Briefcase size={15} /> Posted by: {opp.ngoName}</span>
            {userRole === 'ngo' && <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><Users size={15} /> Applied: {applicantCount}</span>}
          </div>
        </div>

        {/* Action buttons */}
        {!currentUser && (
          <button onClick={onLoginRequired} className="btn btn-secondary" style={{ padding: '0.5rem 1.5rem' }}>
            Login to Apply
          </button>
        )}
        {currentUser && userRole === 'volunteer' && (
          <button
            onClick={() => onApply(opp.firebaseId)}
            disabled={hasApplied}
            className={hasApplied ? 'btn btn-secondary' : 'btn btn-primary'}
            style={{ padding: '0.5rem 1.5rem', opacity: hasApplied ? 0.7 : 1, cursor: hasApplied ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            {hasApplied ? <><CheckCircle2 size={17} /> Applied</> : 'Apply Now'}
          </button>
        )}
      </div>

      <div style={{ paddingTop: '0.875rem', borderTop: '1px solid #f3f4f6' }}>
        <p style={{ color: 'var(--text-dark)', marginBottom: '0.75rem', lineHeight: '1.6', fontSize: '0.9rem' }}>{opp.description}</p>
        {opp.requiredSkills && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            {opp.requiredSkills.split(',').map(s => <SkillChip key={s} label={s.trim()} />)}
          </div>
        )}
      </div>
    </div>
  );
};

/* ─────────────────────────────────────────────
   PAGE ROOT
───────────────────────────────────────────── */
const Opportunities = () => {
  const { opportunities, addOpportunity, applyToOpportunity, assignVolunteer, getSuggestedVolunteers, applications, allVolunteers } = useAppContext();
  const { currentUser, userRole } = useAuth();
  const navigate = useNavigate();

  // NGO sub-tab: 'post' | 'manage'
  const [ngoTab, setNgoTab] = useState('manage');

  const myOpportunities = opportunities.filter(o => o.ngoId === currentUser?.uid);

  return (
    <section className="section" style={{ background: '#fafafa', minHeight: 'calc(100vh - 80px)' }}>
      <div className="container">

        {/* Hero */}
        <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
          <h1 className="heading-lg">Volunteer Opportunities</h1>
          <p className="text-lead">
            {userRole === 'ngo'
              ? 'Post openings, review applicants, and assign volunteers to your initiatives.'
              : 'Find official openings posted directly by our partner NGOs.'}
          </p>
        </div>

        {/* ── NGO VIEW ── */}
        {userRole === 'ngo' && (
          <>
            {/* Sub-tabs */}
            <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '2rem' }}>
              {[['manage', <><ListChecks size={16} /> My Opportunities ({myOpportunities.length})</>],
                ['post', <><PlusCircle size={16} /> Post New</>]].map(([key, label]) => (
                <button key={key} onClick={() => setNgoTab(key)}
                  style={{
                    padding: '0.55rem 1.5rem', borderRadius: '24px', border: '2px solid',
                    borderColor: ngoTab === key ? 'var(--accent-color)' : '#e5e7eb',
                    background: ngoTab === key ? 'var(--accent-color)' : '#fff',
                    color: ngoTab === key ? '#fff' : 'var(--text-gray)',
                    fontWeight: '600', fontSize: '0.88rem', cursor: 'pointer',
                    display: 'flex', alignItems: 'center', gap: '6px', transition: 'all 0.2s ease'
                  }}>
                  {label}
                </button>
              ))}
            </div>

            {/* Post form */}
            {ngoTab === 'post' && (
              <div className="card" style={{ marginBottom: '2rem', border: '2px solid var(--accent-color)' }}>
                <h2 className="heading-md" style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Briefcase color="var(--accent-color)" /> Post an Opportunity
                </h2>
                <PostOpportunityForm onPost={addOpportunity} />
              </div>
            )}

            {/* My opportunities + applicant management */}
            {ngoTab === 'manage' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', marginBottom: '3rem' }}>
                {myOpportunities.length === 0 ? (
                  <div className="card" style={{ textAlign: 'center', padding: '3rem', color: '#6b7280' }}>
                    <Briefcase size={40} style={{ margin: '0 auto 1rem', opacity: 0.3 }} />
                    <p>You haven't posted any opportunities yet.</p>
                    <button onClick={() => setNgoTab('post')} className="btn btn-primary" style={{ marginTop: '1rem' }}>
                      Post your first opportunity →
                    </button>
                  </div>
                ) : (
                  myOpportunities.map(opp => (
                    <MyOpportunityCard
                      key={opp.firebaseId}
                      opp={opp}
                      applications={applications}
                      allVolunteers={allVolunteers}
                      onAssign={assignVolunteer}
                    />
                  ))
                )}
              </div>
            )}

            {/* Smart match suggestions for NGOs (all openings) */}
            {ngoTab === 'manage' && myOpportunities.length > 0 && (
              <div style={{ marginBottom: '3rem' }}>
                <h2 className="heading-md" style={{ marginBottom: '1.25rem' }}>Smart-Match Preview</h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {myOpportunities.map(opp => {
                    const matches = getSuggestedVolunteers(opp.location, opp.requiredSkills);
                    if (matches.length === 0) return null;
                    return (
                      <div key={opp.firebaseId} style={{ padding: '1rem 1.25rem', background: '#f0fdf4', borderRadius: '10px', border: '1px solid #bbf7d0' }}>
                        <h4 style={{ fontSize: '0.85rem', color: '#166534', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <Star size={15} /> {opp.title} — Auto-Matched Candidates
                        </h4>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
                          {matches.map(vol => (
                            <div key={vol.uid} style={{ background: '#fff', padding: '0.5rem 0.875rem', borderRadius: '8px', border: '1px solid #bbf7d0', display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <div style={{ width: 28, height: 28, borderRadius: '50%', background: '#dcfce7', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '700', fontSize: '0.75rem', color: '#15803d' }}>
                                {(vol.name[0] || '?').toUpperCase()}
                              </div>
                              <div>
                                <p style={{ fontWeight: '600', fontSize: '0.8rem', color: '#14532d', margin: 0 }}>{vol.name}</p>
                                <p style={{ fontSize: '0.7rem', color: '#166534', margin: 0 }}>{vol.score}% match</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}

        {/* ── ALL OPENINGS FEED (shown to everyone) ── */}
        <h2 className="heading-md" style={{ marginBottom: '1.25rem' }}>
          {userRole === 'ngo' ? 'All Active Openings' : 'Active Openings'}
        </h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {opportunities.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '4rem 2rem', color: '#6b7280' }}>
              No active opportunities yet. Check back soon!
            </div>
          ) : (
            opportunities.map(opp => {
              const hasApplied = currentUser && applications.some(
                a => a.opportunityId === opp.firebaseId && a.userId === currentUser.uid
              );
              const applicantCount = Array.isArray(opp.applicants) ? opp.applicants.length : 0;
              return (
                <OpportunityFeedCard
                  key={opp.firebaseId}
                  opp={opp}
                  hasApplied={hasApplied}
                  applicantCount={applicantCount}
                  onApply={id => applyToOpportunity(id, currentUser.uid)}
                  onLoginRequired={() => navigate('/login')}
                />
              );
            })
          )}
        </div>

      </div>
    </section>
  );
};

export default Opportunities;
