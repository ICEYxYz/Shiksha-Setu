import React, { useState } from 'react';
import { MapPin, Building2, Clock, X, Search, Filter, Star } from 'lucide-react';
import { useAppContext } from '../context/AppContext';

const mpDistricts = ["Bhopal", "Indore", "Jabalpur", "Gwalior", "Ujjain", "Sagar", "Rewa", "Satna"];
const skillOptions = ["Teaching", "Mentoring", "Infrastructure", "Arts/Sports", "Tech/Digital", "General"];
const availabilityOptions = ["Weekdays", "Weekends", "Flexible"];

/* ─── Colour palette for avatar initials ─── */
const AVATAR_COLORS = [
  ['#dbeafe', '#1d4ed8'], ['#dcfce7', '#15803d'], ['#fef3c7', '#b45309'],
  ['#fce7f3', '#9d174d'], ['#ede9fe', '#6d28d9'], ['#ffedd5', '#c2410c'],
  ['#e0f2fe', '#0369a1'], ['#f0fdf4', '#166534'],
];

const avatarColor = (name = '') => {
  const idx = (name.charCodeAt(0) || 0) % AVATAR_COLORS.length;
  return AVATAR_COLORS[idx];
};

const Avatar = ({ name, image, size = 56 }) => {
  const initials = (name || '?').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
  const [bg, fg] = avatarColor(name);
  return image ? (
    <img src={image} alt={name} style={{ width: size, height: size, borderRadius: '50%', objectFit: 'cover', border: '2px solid #e5e7eb', flexShrink: 0 }} />
  ) : (
    <div style={{ width: size, height: size, borderRadius: '50%', background: bg, color: fg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '700', fontSize: size * 0.35, flexShrink: 0, border: '2px solid #e5e7eb' }}>
      {initials}
    </div>
  );
};

/* ─── Skill chip ─── */
const Chip = ({ label, color = '#f3f4f6', textColor = '#374151' }) => (
  <span style={{ padding: '3px 10px', borderRadius: '12px', background: color, color: textColor, fontSize: '0.75rem', fontWeight: '600', whiteSpace: 'nowrap' }}>
    {label}
  </span>
);

/* ─── Volunteer card ─── */
const VolunteerCard = ({ vol, onClick }) => {
  const skills = Array.isArray(vol.skills) ? vol.skills : (vol.skills ? [vol.skills] : []);
  return (
    <div
      onClick={() => onClick(vol)}
      className="card"
      style={{ padding: '1.5rem', cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: '1rem', transition: 'transform 0.15s ease, box-shadow 0.15s ease' }}
      onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.boxShadow = '0 8px 24px rgba(0,0,0,0.1)'; }}
      onMouseLeave={e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = ''; }}
    >
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.875rem' }}>
        <Avatar name={vol.name} image={vol.profileImage} size={52} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <h3 style={{ fontWeight: '700', fontSize: '1rem', margin: 0, color: 'var(--text-dark)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{vol.name}</h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.82rem', color: 'var(--text-gray)', marginTop: '2px' }}>
            <MapPin size={13} /> {vol.district || vol.city || 'Madhya Pradesh'}
          </div>
        </div>
      </div>

      {/* Skills */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
        {skills.slice(0, 3).map((s, i) => (
          <Chip key={s} label={s} color={i === 0 ? '#dcfce7' : '#f3f4f6'} textColor={i === 0 ? '#15803d' : '#374151'} />
        ))}
        {skills.length > 3 && <Chip label={`+${skills.length - 3}`} color="#f3f4f6" textColor="#6b7280" />}
      </div>

      {/* Availability */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.8rem', color: '#6b7280' }}>
        <Clock size={13} />
        {(Array.isArray(vol.availableDays) && vol.availableDays.length > 0)
          ? vol.availableDays.join(', ')
          : (vol.availability || 'Flexible')}
      </div>

      {/* CTA hint */}
      <div style={{ fontSize: '0.78rem', color: 'var(--accent-color)', fontWeight: '600' }}>View full profile →</div>
    </div>
  );
};

/* ─── NGO card ─── */
const NgoCard = ({ ngo, onClick, schools = [] }) => {
  let issues_resolved = 0;
  let students_impacted = 0;

  schools.forEach(report => {
    if (report.assignedNGO === ngo.uid) {
      if (report.status === 'Resolved' || report.status === 'completed') issues_resolved++;
      (report.updates || []).forEach(u => {
        if (u.students_helped) {
          students_impacted += Number(u.students_helped);
        }
      });
    }
  });

  return (
    <div
      onClick={() => onClick(ngo)}
      className="card"
      style={{ padding: '1.5rem', cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: '1rem', transition: 'transform 0.15s ease, box-shadow 0.15s ease' }}
      onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.boxShadow = '0 8px 24px rgba(0,0,0,0.1)'; }}
      onMouseLeave={e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = ''; }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.875rem' }}>
        <div style={{ width: 52, height: 52, borderRadius: '50%', background: '#dbeafe', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, border: '2px solid #bfdbfe' }}>
          <Building2 size={24} color="#1d4ed8" />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <h3 style={{ fontWeight: '700', fontSize: '1rem', margin: 0, color: 'var(--text-dark)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{ngo.ngoName}</h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.82rem', color: 'var(--text-gray)', marginTop: '2px' }}>
            <MapPin size={13} /> {ngo.district || 'Madhya Pradesh'}
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        <div><Chip label={ngo.focusArea || 'General'} color="#eff6ff" textColor="#1e40af" /></div>
        
        <div style={{ display: 'flex', gap: '1rem', fontSize: '0.8rem', color: '#4b5563', background: '#f9fafb', padding: '0.5rem 0.75rem', borderRadius: '6px', border: '1px solid #f3f4f6' }}>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontWeight: '700', color: '#1f2937' }}>{issues_resolved}</span>
            <span style={{ fontSize: '0.7rem', color: '#6b7280' }}>issues resolved</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontWeight: '700', color: '#1f2937' }}>{students_impacted}</span>
            <span style={{ fontSize: '0.7rem', color: '#6b7280' }}>students impacted</span>
          </div>
        </div>
      </div>

      <div style={{ fontSize: '0.78rem', color: 'var(--accent-color)', fontWeight: '600' }}>View details →</div>
    </div>
  );
};

/* ─── Detail Modal ─── */
const Modal = ({ item, type, onClose, schools = [] }) => {
  if (!item) return null;
  const skills = type === 'volunteer'
    ? (Array.isArray(item.skills) ? item.skills : (item.skills ? [item.skills] : []))
    : [];

  let issues_resolved = 0;
  let students_impacted = 0;
  if (type === 'ngo') {
    schools.forEach(report => {
      if (report.assignedNGO === item.uid) {
        if (report.status === 'Resolved' || report.status === 'completed') issues_resolved++;
        (report.updates || []).forEach(u => {
          if (u.students_helped) students_impacted += Number(u.students_helped);
        });
      }
    });
  }

  return (
    <div
      onClick={onClose}
      style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '1rem' }}
    >
      <div
        onClick={e => e.stopPropagation()}
        className="card"
        style={{ width: '100%', maxWidth: '480px', padding: '2rem', position: 'relative', maxHeight: '85vh', overflowY: 'auto' }}
      >
        {/* Close */}
        <button onClick={onClose} style={{ position: 'absolute', top: '1rem', right: '1rem', background: '#f3f4f6', border: 'none', borderRadius: '50%', width: 32, height: 32, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <X size={16} />
        </button>

        {type === 'volunteer' ? (
          <>
            {/* Volunteer header */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
              <Avatar name={item.name} image={item.profileImage} size={72} />
              <div>
                <h2 style={{ fontWeight: '700', fontSize: '1.2rem', margin: 0 }}>{item.name}</h2>
                <p style={{ color: 'var(--text-gray)', margin: '4px 0 0', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <MapPin size={14} /> {[item.city, item.district].filter(Boolean).join(', ') || 'Madhya Pradesh'}
                </p>
              </div>
            </div>

            {/* Education */}
            {item.education && (
              <div style={{ marginBottom: '1rem' }}>
                <p style={{ fontSize: '0.75rem', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text-light)', marginBottom: '0.4rem' }}>Education</p>
                <p style={{ fontWeight: '500', margin: 0 }}>{item.education}</p>
              </div>
            )}

            {/* Skills */}
            {skills.length > 0 && (
              <div style={{ marginBottom: '1rem' }}>
                <p style={{ fontSize: '0.75rem', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text-light)', marginBottom: '0.5rem' }}>Skills</p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {skills.map((s, i) => <Chip key={s} label={s} color={i === 0 ? '#dcfce7' : '#f3f4f6'} textColor={i === 0 ? '#15803d' : '#374151'} />)}
                </div>
              </div>
            )}

            {/* Availability */}
            <div style={{ marginBottom: '1rem' }}>
              <p style={{ fontSize: '0.75rem', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text-light)', marginBottom: '0.5rem' }}>Availability</p>
              {Array.isArray(item.availableDays) && item.availableDays.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px', marginBottom: '6px' }}>
                  {item.availableDays.map(d => <Chip key={d} label={d} color="#eff6ff" textColor="#1d4ed8" />)}
                </div>
              )}
              {Array.isArray(item.availableTimeSlots) && item.availableTimeSlots.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
                  {item.availableTimeSlots.map(s => <Chip key={s} label={s} color="#f5f3ff" textColor="#6d28d9" />)}
                </div>
              )}
              {item.availability && !item.availableDays && <p style={{ margin: 0, fontSize: '0.9rem' }}>{item.availability}</p>}
            </div>

            {/* Bio */}
            {item.bio && (
              <div style={{ marginBottom: '1rem' }}>
                <p style={{ fontSize: '0.75rem', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text-light)', marginBottom: '0.4rem' }}>About</p>
                <p style={{ color: 'var(--text-dark)', fontSize: '0.9rem', lineHeight: '1.6', margin: 0 }}>{item.bio}</p>
              </div>
            )}

            {/* Experience */}
            {item.experience && (
              <div>
                <p style={{ fontSize: '0.75rem', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text-light)', marginBottom: '0.4rem' }}>Experience</p>
                <p style={{ color: 'var(--text-dark)', fontSize: '0.9rem', lineHeight: '1.6', margin: 0 }}>{item.experience}</p>
              </div>
            )}
          </>
        ) : (
          <>
            {/* NGO header */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
              <div style={{ width: 72, height: 72, borderRadius: '50%', background: '#dbeafe', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '2px solid #bfdbfe' }}>
                <Building2 size={32} color="#1d4ed8" />
              </div>
              <div>
                <h2 style={{ fontWeight: '700', fontSize: '1.2rem', margin: 0 }}>{item.ngoName}</h2>
                <p style={{ color: 'var(--text-gray)', margin: '4px 0 0', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <MapPin size={14} /> {item.district || 'Madhya Pradesh'}
                </p>
              </div>
            </div>

            <div style={{ marginBottom: '1rem', display: 'flex', gap: '1rem', alignItems: 'center' }}>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <p style={{ fontSize: '0.75rem', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text-light)', marginBottom: '0.4rem' }}>Focus Area</p>
                <Chip label={item.focusArea || 'General'} color="#eff6ff" textColor="#1e40af" />
              </div>
              <div style={{ borderLeft: '1px solid #e5e7eb', height: '30px' }}></div>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <p style={{ fontSize: '0.75rem', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text-light)', marginBottom: '0.4rem' }}>Impact</p>
                <p style={{ margin: 0, fontSize: '0.85rem', fontWeight: '600', color: '#1f2937' }}>
                  {issues_resolved} issues resolved • {students_impacted} students impacted
                </p>
              </div>
            </div>

            {item.description && (
              <div>
                <p style={{ fontSize: '0.75rem', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text-light)', marginBottom: '0.4rem' }}>About</p>
                <p style={{ color: 'var(--text-dark)', fontSize: '0.9rem', lineHeight: '1.6', margin: 0 }}>{item.description}</p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

/* ─── Main page ─── */
const NgoVolunteer = () => {
  const { allVolunteers: volunteers, allNgos: ngos, allSchools, allUsers } = useAppContext();

  const [activeTab, setActiveTab] = useState('volunteers');
  const [filterDistrict, setFilterDistrict] = useState('');
  const [filterSkill, setFilterSkill] = useState('');
  const [filterAvailability, setFilterAvailability] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [modalItem, setModalItem] = useState(null);
  const [modalType, setModalType] = useState('volunteer');

  const openModal = (item, type) => { setModalItem(item); setModalType(type); };
  const closeModal = () => setModalItem(null);

  const getStarRating = (points = 0) => {
    let stars = 1;
    let label = "New Organization";
    if (points >= 1000) { stars = 5; label = "Verified Impact Partner"; }
    else if (points >= 600) { stars = 4; label = "High Impact"; }
    else if (points >= 300) { stars = 3; label = "Trusted"; }
    else if (points >= 100) { stars = 2; label = "Active"; }
    return { stars, label };
  };

  const getNgoImpact = (ngoUid) => {
    let issues_resolved = 0;
    let students_impacted = 0;
    allSchools.forEach(report => {
      if (report.assignedNGO === ngoUid) {
        if (report.status === 'Resolved' || report.status === 'completed') issues_resolved++;
        (report.updates || []).forEach(u => {
          if (u.students_helped) students_impacted += Number(u.students_helped);
        });
      }
    });
    return { issues_resolved, students_impacted };
  };

  const rankedNgos = [...ngos].sort((a, b) => {
    const ptsA = allUsers[a.uid]?.ngo_credibility_points || 0;
    const ptsB = allUsers[b.uid]?.ngo_credibility_points || 0;
    return ptsB - ptsA;
  }).slice(0, 3);

  const filteredVolunteers = volunteers.filter(v => {
    if (filterDistrict && v.district !== filterDistrict) return false;
    if (filterAvailability && v.availability !== filterAvailability) return false;
    if (filterSkill) {
      const skills = Array.isArray(v.skills) ? v.skills : [];
      if (!skills.some(s => s.toLowerCase().includes(filterSkill.toLowerCase()))) return false;
    }
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const inName = (v.name || '').toLowerCase().includes(q);
      const inDistrict = (v.district || '').toLowerCase().includes(q);
      const inSkills = (Array.isArray(v.skills) ? v.skills.join(' ') : '').toLowerCase().includes(q);
      if (!inName && !inDistrict && !inSkills) return false;
    }
    return true;
  });

  const filteredNgos = ngos.filter(n => {
    if (filterDistrict && n.district !== filterDistrict) return false;
    if (filterSkill && !(n.focusArea || '').toLowerCase().includes(filterSkill.toLowerCase().split('/')[0])) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      if (!(n.ngoName || '').toLowerCase().includes(q) && !(n.district || '').toLowerCase().includes(q) && !(n.focusArea || '').toLowerCase().includes(q)) return false;
    }
    return true;
  });

  return (
    <div style={{ paddingTop: '2rem' }}>
      {/* Hero */}
      <section className="section" style={{ background: 'var(--primary-color)', paddingBottom: '2rem' }}>
        <div className="container" style={{ textAlign: 'center' }}>
          <h1 className="heading-lg">Connect Directory</h1>
          <p className="text-lead" style={{ maxWidth: '680px', margin: '0 auto 2rem auto' }}>
            Discover and partner with active volunteers and registered NGOs across Madhya Pradesh.
          </p>

          {/* Search bar */}
          <div style={{ maxWidth: '480px', margin: '0 auto', position: 'relative' }}>
            <Search size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#9ca3af' }} />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search by name, district, or skill…"
              style={{ width: '100%', padding: '0.875rem 1rem 0.875rem 2.75rem', borderRadius: '40px', border: 'none', fontSize: '0.95rem', outline: 'none', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', boxSizing: 'border-box' }}
            />
          </div>
        </div>
      </section>

      <section className="section" style={{ background: '#fafafa', minHeight: '600px', paddingTop: '2rem' }}>
        <div className="container" style={{ maxWidth: '1000px' }}>

          {/* Tabs */}
          <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '2rem', justifyContent: 'center' }}>
            {['volunteers', 'ngos'].map(tab => (
              <button
                key={tab}
                onClick={() => { setActiveTab(tab); setFilterSkill(''); setFilterDistrict(''); setFilterAvailability(''); }}
                style={{
                  padding: '0.6rem 2rem', borderRadius: '24px', border: '2px solid',
                  borderColor: activeTab === tab ? 'var(--accent-color)' : '#e5e7eb',
                  background: activeTab === tab ? 'var(--accent-color)' : '#fff',
                  color: activeTab === tab ? '#fff' : 'var(--text-gray)',
                  fontWeight: '600', fontSize: '0.9rem', cursor: 'pointer', textTransform: 'capitalize',
                  transition: 'all 0.2s ease'
                }}
              >
                {tab === 'volunteers' ? `Volunteers (${filteredVolunteers.length})` : `NGOs (${filteredNgos.length})`}
              </button>
            ))}
          </div>

          {/* Filters */}
          <div className="card" style={{ padding: '1.25rem 1.5rem', marginBottom: '2rem', display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-gray)', fontWeight: '600', fontSize: '0.85rem' }}>
              <Filter size={16} /> Filters:
            </div>

            <select value={filterDistrict} onChange={e => setFilterDistrict(e.target.value)}
              style={{ padding: '0.5rem 0.75rem', borderRadius: '6px', border: '1px solid #e5e7eb', fontSize: '0.85rem', outline: 'none', background: '#fff' }}>
              <option value="">All Districts</option>
              {mpDistricts.map(d => <option key={d} value={d}>{d}</option>)}
            </select>

            <select value={filterSkill} onChange={e => setFilterSkill(e.target.value)}
              style={{ padding: '0.5rem 0.75rem', borderRadius: '6px', border: '1px solid #e5e7eb', fontSize: '0.85rem', outline: 'none', background: '#fff' }}>
              <option value="">{activeTab === 'ngos' ? 'All Focus Areas' : 'All Skills'}</option>
              {skillOptions.map(s => <option key={s} value={s}>{s}</option>)}
            </select>

            {activeTab === 'volunteers' && (
              <select value={filterAvailability} onChange={e => setFilterAvailability(e.target.value)}
                style={{ padding: '0.5rem 0.75rem', borderRadius: '6px', border: '1px solid #e5e7eb', fontSize: '0.85rem', outline: 'none', background: '#fff' }}>
                <option value="">Any Availability</option>
                {availabilityOptions.map(a => <option key={a} value={a}>{a}</option>)}
              </select>
            )}

            {(filterDistrict || filterSkill || filterAvailability) && (
              <button onClick={() => { setFilterDistrict(''); setFilterSkill(''); setFilterAvailability(''); }}
                style={{ background: 'none', border: 'none', color: '#ef4444', fontWeight: '600', cursor: 'pointer', fontSize: '0.85rem' }}>
                × Clear
              </button>
            )}
          </div>

          {/* Grid */}
          {activeTab === 'volunteers' && (
            filteredVolunteers.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '4rem 2rem', color: '#6b7280' }}>
                No volunteers match your criteria. Try clearing the filters.
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '1.25rem' }}>
                {filteredVolunteers.map(vol => (
                  <VolunteerCard key={vol.uid} vol={vol} onClick={v => openModal(v, 'volunteer')} />
                ))}
              </div>
            )
          )}

          {activeTab === 'ngos' && (
            <>
              {rankedNgos.length > 0 && (
                <div style={{ marginBottom: '2.5rem' }}>
                  <h3 className="heading-md" style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Star size={20} color="#eab308" fill="#eab308" /> Top Impact NGOs
                  </h3>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.25rem' }}>
                    {rankedNgos.map((ngo, idx) => {
                      const pts = allUsers[ngo.uid]?.ngo_credibility_points || 0;
                      const { stars } = getStarRating(pts);
                      const impact = getNgoImpact(ngo.uid);
                      const medals = ['🥇', '🥈', '🥉'];
                      
                      return (
                        <div 
                          key={ngo.uid} 
                          onClick={() => openModal(ngo, 'ngo')} 
                          className="card" 
                          style={{ padding: '1.25rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '1rem', border: '1px solid #fde68a', background: '#fffbeb', transition: 'transform 0.15s ease' }}
                          onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-3px)'}
                          onMouseLeave={e => e.currentTarget.style.transform = 'none'}
                        >
                          <div style={{ fontSize: '2.5rem', flexShrink: 0 }}>{medals[idx]}</div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <h4 style={{ fontWeight: '700', fontSize: '1.05rem', margin: '0 0 4px 0', color: '#92400e', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{ngo.ngoName}</h4>
                            <div style={{ color: '#ca8a04', fontSize: '0.85rem', letterSpacing: '2px', marginBottom: '4px' }}>
                              {'⭐'.repeat(stars)}{'☆'.repeat(5 - stars)} <span style={{ color: '#b45309', letterSpacing: '0', fontSize: '0.75rem', fontWeight: '600' }}>({pts} pts)</span>
                            </div>
                            <div style={{ fontSize: '0.75rem', color: '#b45309', fontWeight: '600' }}>
                              {impact.issues_resolved} issues resolved • {impact.students_impacted} students impacted
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {filteredNgos.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '4rem 2rem', color: '#6b7280' }}>
                  No NGOs match your criteria. Try clearing the filters.
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '1.25rem' }}>
                  {filteredNgos.map(ngo => (
                    <NgoCard key={ngo.uid} ngo={ngo} onClick={n => openModal(n, 'ngo')} schools={allSchools} />
                  ))}
                </div>
              )}
            </>
          )}

        </div>
      </section>

      {/* Detail modal */}
      <Modal item={modalItem} type={modalType} onClose={closeModal} schools={allSchools} />
    </div>
  );
};

export default NgoVolunteer;
