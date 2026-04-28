import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase/config';
import { CheckCircle, Upload, X, Plus } from 'lucide-react';

const mpDistricts = ["Bhopal", "Indore", "Jabalpur", "Gwalior", "Ujjain", "Sagar", "Rewa", "Satna"];
const SKILL_OPTIONS = ["Teaching", "Mentoring", "Infrastructure", "Arts/Sports", "Tech/Digital", "General", "Healthcare", "Environment", "Administration"];
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const EDUCATION_LEVELS = ["High School", "Diploma", "Bachelor's", "Master's", "PhD", "Other"];
const TIME_SLOTS = ["Morning (6am–12pm)", "Afternoon (12pm–6pm)", "Evening (6pm–10pm)", "Full Day", "Flexible"];

const inputStyle = {
  width: '100%', padding: '0.85rem 1rem', borderRadius: '8px',
  border: '1px solid #e5e7eb', fontSize: '0.95rem', outline: 'none',
  background: '#fff', boxSizing: 'border-box'
};
const labelStyle = { display: 'block', fontWeight: '600', marginBottom: '0.5rem', fontSize: '0.9rem', color: '#374151' };
const sectionStyle = { marginBottom: '2rem' };
const sectionHeadingStyle = {
  fontSize: '0.75rem', fontWeight: '700', textTransform: 'uppercase',
  letterSpacing: '1px', color: 'var(--text-light)', marginBottom: '1rem',
  paddingBottom: '0.5rem', borderBottom: '1px solid #f3f4f6'
};

const VolunteerSignup = () => {
  const { loginWithGoogle, currentUser } = useAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    city: '',
    district: '',
    state: 'Madhya Pradesh',
    education: '',
    availabilityTime: '',
    bio: '',
    experience: ''
  });

  const [selectedDays, setSelectedDays] = useState([]);
  const [selectedTimeSlots, setSelectedTimeSlots] = useState([]);
  const [selectedSkills, setSelectedSkills] = useState([]);
  const [customSkillInput, setCustomSkillInput] = useState('');
  const [profileImageB64, setProfileImageB64] = useState('');
  const [imagePreview, setImagePreview] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Autofill when logged in
  useEffect(() => {
    if (currentUser) {
      setFormData(prev => ({
        ...prev,
        email: currentUser.email || prev.email,
        name: prev.name || currentUser.displayName || ''
      }));
    }
  }, [currentUser]);

  const handleChange = e => setFormData({ ...formData, [e.target.name]: e.target.value });

  const toggleDay = day => setSelectedDays(prev =>
    prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day]
  );

  const toggleTimeSlot = slot => setSelectedTimeSlots(prev =>
    prev.includes(slot) ? prev.filter(s => s !== slot) : [...prev, slot]
  );

  const toggleSkill = skill => setSelectedSkills(prev =>
    prev.includes(skill) ? prev.filter(s => s !== skill) : [...prev, skill]
  );

  const addCustomSkill = () => {
    const trimmed = customSkillInput.trim();
    if (trimmed && !selectedSkills.includes(trimmed)) {
      setSelectedSkills(prev => [...prev, trimmed]);
    }
    setCustomSkillInput('');
  };

  const removeSkill = skill => setSelectedSkills(prev => prev.filter(s => s !== skill));

  const handleImageUpload = e => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 500 * 1024) {
      setErrorMsg('Image must be under 500KB. Please compress or choose a smaller photo.');
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      setProfileImageB64(reader.result);
      setImagePreview(reader.result);
      setErrorMsg('');
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async e => {
    e.preventDefault();
    setErrorMsg('');

    if (selectedDays.length === 0) {
      setErrorMsg('Please select at least one available day.');
      return;
    }
    if (selectedSkills.length === 0) {
      setErrorMsg('Please select at least one skill.');
      return;
    }

    setSubmitting(true);
    try {
      let activeUser = currentUser;
      if (!activeUser) {
        const result = await loginWithGoogle();
        activeUser = result.user;
      }

      // Build skills array: first element is "primary" for backwards compat
      const [primarySkill, ...additionalSkillsArr] = selectedSkills;

      // Save rich volunteer profile directly to the existing user document
      const volunteerDoc = {
        name: formData.name,
        phone: formData.phone,
        city: formData.city,
        district: formData.district,
        state: formData.state,
        education: formData.education,
        primarySkill,
        additionalSkills: additionalSkillsArr.join(', '),
        skills: selectedSkills,
        availableDays: selectedDays,
        availableTimeSlots: selectedTimeSlots,
        availableTimeRange: formData.availabilityTime,
        bio: formData.bio,
        experience: formData.experience,
        profileImage: profileImageB64 || '',
        role: 'volunteer',
        updatedAt: serverTimestamp()
      };

      console.log("Saving user profile:", activeUser.uid, volunteerDoc);

      await updateDoc(doc(db, 'users', activeUser.uid), volunteerDoc);
      
      console.log("User profile saved successfully");

      setSubmitted(true);
      setTimeout(() => navigate('/dashboard'), 2500);
    } catch (err) {
      console.error(err);
      setErrorMsg('Failed to complete signup. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <section className="section" style={{ background: '#fcfcfc', minHeight: 'calc(100vh - 80px)', display: 'flex', alignItems: 'center' }}>
        <div className="container" style={{ maxWidth: '480px' }}>
          <div className="card" style={{ textAlign: 'center', padding: '4rem 2rem' }}>
            <CheckCircle size={64} color="var(--accent-color)" style={{ margin: '0 auto 1.5rem' }} />
            <h2 className="heading-md">Welcome Aboard!</h2>
            <p className="text-lead" style={{ marginBottom: '1rem' }}>Your volunteer profile is live. Redirecting to dashboard…</p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="section" style={{ background: '#fcfcfc', minHeight: 'calc(100vh - 80px)' }}>
      <div className="container" style={{ maxWidth: '680px' }}>
        <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
          <h1 className="heading-lg" style={{ marginBottom: '0.5rem' }}>Join as a Volunteer</h1>
          <p className="text-lead">Share your skills and create real impact.</p>
          <div style={{ marginTop: '0.75rem' }}>
            <Link to="/login" style={{ color: 'var(--primary-text)', fontWeight: '600', fontSize: '0.9rem' }}>
              Already registered? Login →
            </Link>
          </div>
        </div>

        <form className="card" onSubmit={handleSubmit} style={{ padding: '2rem' }}>

          {/* Google connect */}
          {!currentUser && (
            <div style={{ marginBottom: '2rem', textAlign: 'center' }}>
              <button type="button" onClick={loginWithGoogle} className="btn btn-secondary"
                style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '0.75rem', justifyContent: 'center', background: 'white', border: '1px solid #e5e7eb' }}
              >
                <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" style={{ width: '22px' }} />
                Connect with Google to auto-fill
              </button>
              <p style={{ fontSize: '0.8rem', color: '#6b7280', marginTop: '0.5rem' }}>Sign-in required to submit.</p>
            </div>
          )}

          {errorMsg && (
            <div style={{ padding: '0.875rem 1rem', background: '#fee2e2', color: '#991b1b', borderRadius: '8px', marginBottom: '1.5rem', fontWeight: '500', fontSize: '0.9rem' }}>
              {errorMsg}
            </div>
          )}

          {/* ── SECTION: Profile Photo ── */}
          <div style={sectionStyle}>
            <p style={sectionHeadingStyle}>Profile Photo</p>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
              <div
                onClick={() => fileInputRef.current?.click()}
                style={{
                  width: '80px', height: '80px', borderRadius: '50%', cursor: 'pointer',
                  border: '2px dashed #d1d5db', background: '#f9fafb',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  overflow: 'hidden', flexShrink: 0
                }}
              >
                {imagePreview
                  ? <img src={imagePreview} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  : <Upload size={24} color="#9ca3af" />
                }
              </div>
              <div>
                <button type="button" onClick={() => fileInputRef.current?.click()}
                  style={{ background: '#f3f4f6', border: '1px solid #e5e7eb', borderRadius: '8px', padding: '0.5rem 1rem', fontSize: '0.85rem', cursor: 'pointer', fontWeight: '500' }}>
                  {imagePreview ? 'Change Photo' : 'Upload Photo'}
                </button>
                <p style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: '0.4rem' }}>JPG or PNG, max 500KB</p>
              </div>
              <input ref={fileInputRef} type="file" accept="image/*" onChange={handleImageUpload} style={{ display: 'none' }} />
            </div>
          </div>

          {/* ── SECTION: Basic Info ── */}
          <div style={sectionStyle}>
            <p style={sectionHeadingStyle}>Basic Information</p>

            <div style={{ marginBottom: '1.25rem' }}>
              <label style={labelStyle}>Full Name *</label>
              <input required name="name" value={formData.name} onChange={handleChange} type="text" style={inputStyle} placeholder="e.g. Ravi Singh" />
            </div>

            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', marginBottom: '1.25rem' }}>
              <div style={{ flex: '1 1 45%' }}>
                <label style={labelStyle}>Phone Number *</label>
                <input required name="phone" value={formData.phone} onChange={handleChange} type="tel" style={inputStyle} placeholder="10-digit mobile number" />
              </div>
              <div style={{ flex: '1 1 45%' }}>
                <label style={labelStyle}>Email</label>
                <input required name="email" value={formData.email} type="email"
                  disabled={!!currentUser} onChange={handleChange}
                  style={{ ...inputStyle, background: currentUser ? '#f3f4f6' : '#fff' }} />
              </div>
            </div>

            <div>
              <label style={labelStyle}>Education Level</label>
              <select name="education" value={formData.education} onChange={handleChange} style={inputStyle}>
                <option value="">Select education level</option>
                {EDUCATION_LEVELS.map(l => <option key={l} value={l}>{l}</option>)}
              </select>
            </div>
          </div>

          {/* ── SECTION: Location ── */}
          <div style={sectionStyle}>
            <p style={sectionHeadingStyle}>Location</p>
            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
              <div style={{ flex: '1 1 45%' }}>
                <label style={labelStyle}>City / Town *</label>
                <input required name="city" value={formData.city} onChange={handleChange} type="text" style={inputStyle} placeholder="e.g. Bhopal City" />
              </div>
              <div style={{ flex: '1 1 45%' }}>
                <label style={labelStyle}>District (MP) *</label>
                <select required name="district" value={formData.district} onChange={handleChange} style={inputStyle}>
                  <option value="">Select a district</option>
                  {mpDistricts.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div style={{ flex: '1 1 100%' }}>
                <label style={labelStyle}>State</label>
                <input readOnly name="state" value={formData.state} type="text"
                  style={{ ...inputStyle, background: '#f9fafb', color: '#6b7280' }} />
              </div>
            </div>
          </div>

          {/* ── SECTION: Skills ── */}
          <div style={sectionStyle}>
            <p style={sectionHeadingStyle}>Skills *</p>
            <p style={{ fontSize: '0.82rem', color: '#6b7280', marginBottom: '0.75rem' }}>Select all that apply. The first selected becomes your primary skill.</p>

            {/* Preset chips */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1rem' }}>
              {SKILL_OPTIONS.map(skill => {
                const active = selectedSkills.includes(skill);
                return (
                  <button
                    key={skill}
                    type="button"
                    onClick={() => toggleSkill(skill)}
                    style={{
                      padding: '0.4rem 0.9rem', borderRadius: '20px', fontSize: '0.85rem', cursor: 'pointer',
                      fontWeight: active ? '700' : '500', border: '1.5px solid',
                      borderColor: active ? 'var(--accent-color)' : '#e5e7eb',
                      background: active ? '#f0fdf4' : '#f9fafb',
                      color: active ? '#166534' : '#374151',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    {skill}
                  </button>
                );
              })}
            </div>

            {/* Custom skill input */}
            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.75rem' }}>
              <input
                type="text"
                value={customSkillInput}
                onChange={e => setCustomSkillInput(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addCustomSkill(); } }}
                placeholder="Add a custom skill…"
                style={{ ...inputStyle, flex: 1 }}
              />
              <button type="button" onClick={addCustomSkill}
                style={{ padding: '0 1rem', borderRadius: '8px', border: '1px solid #e5e7eb', background: '#f3f4f6', cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
                <Plus size={18} />
              </button>
            </div>

            {/* Selected skills tags */}
            {selectedSkills.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                {selectedSkills.map((s, i) => (
                  <span key={s} style={{
                    display: 'flex', alignItems: 'center', gap: '4px',
                    background: i === 0 ? '#dcfce7' : '#f3f4f6',
                    color: i === 0 ? '#15803d' : '#374151',
                    border: `1px solid ${i === 0 ? '#bbf7d0' : '#e5e7eb'}`,
                    padding: '3px 10px', borderRadius: '12px', fontSize: '0.8rem', fontWeight: '600'
                  }}>
                    {i === 0 && <span style={{ fontSize: '0.65rem', opacity: 0.7 }}>PRIMARY</span>}
                    {s}
                    <button type="button" onClick={() => removeSkill(s)}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '0', display: 'flex', alignItems: 'center' }}>
                      <X size={12} />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* ── SECTION: Availability ── */}
          <div style={sectionStyle}>
            <p style={sectionHeadingStyle}>Availability *</p>

            <label style={labelStyle}>Available Days</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1.25rem' }}>
              {DAYS.map(day => {
                const active = selectedDays.includes(day);
                return (
                  <button key={day} type="button" onClick={() => toggleDay(day)}
                    style={{
                      padding: '0.4rem 1rem', borderRadius: '20px', fontSize: '0.85rem', cursor: 'pointer',
                      fontWeight: active ? '700' : '500', border: '1.5px solid',
                      borderColor: active ? '#3b82f6' : '#e5e7eb',
                      background: active ? '#eff6ff' : '#f9fafb',
                      color: active ? '#1d4ed8' : '#374151',
                      transition: 'all 0.15s ease'
                    }}>
                    {day}
                  </button>
                );
              })}
            </div>

            <label style={labelStyle}>Preferred Time Slots</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1.25rem' }}>
              {TIME_SLOTS.map(slot => {
                const active = selectedTimeSlots.includes(slot);
                return (
                  <button key={slot} type="button" onClick={() => toggleTimeSlot(slot)}
                    style={{
                      padding: '0.4rem 0.9rem', borderRadius: '20px', fontSize: '0.82rem', cursor: 'pointer',
                      fontWeight: active ? '700' : '500', border: '1.5px solid',
                      borderColor: active ? '#8b5cf6' : '#e5e7eb',
                      background: active ? '#f5f3ff' : '#f9fafb',
                      color: active ? '#6d28d9' : '#374151',
                      transition: 'all 0.15s ease'
                    }}>
                    {slot}
                  </button>
                );
              })}
            </div>

            <label style={labelStyle}>Other Time Notes (Optional)</label>
            <input name="availabilityTime" value={formData.availabilityTime} onChange={handleChange}
              type="text" placeholder="e.g. Only after 5pm on weekdays"
              style={inputStyle} />
          </div>

          {/* ── SECTION: About ── */}
          <div style={sectionStyle}>
            <p style={sectionHeadingStyle}>About You</p>
            <div style={{ marginBottom: '1.25rem' }}>
              <label style={labelStyle}>Short Bio *</label>
              <textarea required name="bio" value={formData.bio} onChange={handleChange} rows={3}
                placeholder="Tell us about yourself and why you want to volunteer…"
                style={{ ...inputStyle, resize: 'vertical' }} />
            </div>
            <div>
              <label style={labelStyle}>Past Experience (Optional)</label>
              <textarea name="experience" value={formData.experience} onChange={handleChange} rows={2}
                placeholder="Any previous teaching, NGO work, or volunteering experience?"
                style={{ ...inputStyle, resize: 'vertical' }} />
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={submitting}
            style={{ width: '100%', fontSize: '1rem', padding: '1rem', opacity: submitting ? 0.7 : 1 }}
          >
            {submitting ? 'Saving profile…' : 'Complete Signup'}
          </button>
        </form>
      </div>
    </section>
  );
};

export default VolunteerSignup;
