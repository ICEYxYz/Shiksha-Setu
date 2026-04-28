import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom'; // kept for auth redirect
import { Activity, Users, Building, ShieldCheck, CheckCircle2, Star } from 'lucide-react';

import { useAppContext } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import { doc, updateDoc, increment, getDoc } from 'firebase/firestore';
import { ref as storageRef, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from '../firebase/config';

const MP_CENTER = [22.9734, 78.6569];

const DISTRICT_COORDS = {
  "Bhopal": [23.2599, 77.4126],
  "Indore": [22.7196, 75.8577],
  "Jabalpur": [23.1815, 79.9864],
  "Gwalior": [26.2183, 78.1828],
  "Ujjain": [23.1765, 75.7885],
  "Sagar": [23.8388, 78.7378],
  "Rewa": [24.5362, 81.3037],
  "Satna": [24.5772, 80.8443],
  "Rampur District": [22.65, 78.6],
  "Sitapur": [22.9, 78.4]
};

// Generates a colored CSS circle inside a Leaflet DivIcon based on priority score
const getCustomIcon = (status, urgency, priorityScore) => {
  let color = '#9ca3af'; // default gray

  if (priorityScore !== undefined) {
    if (priorityScore > 80) color = '#EF4444';      // Red — Critical
    else if (priorityScore > 60) color = '#F97316'; // Orange — High
    else if (priorityScore > 40) color = '#EAB308'; // Yellow — Medium
    else color = '#22C55E';                         // Green — Low
  } else if (urgency) {
    if (urgency === 'Critical') color = '#EF4444';
    else if (urgency === 'High') color = '#F97316';
    else if (urgency === 'Medium') color = '#EAB308';
    else if (urgency === 'Low') color = '#22C55E';
  } else {
    if (status === 'open' || status === 'pending' || status === 'stalled') color = '#ef4444';
    if (status === 'verified') color = '#eab308';
    if (status === 'in_progress' || status === 'Improving' || status === 'NGO Assigned') color = '#3b82f6';
    if (status === 'completed' || status === 'Improved' || status === 'Resolved') color = '#22c55e';
  }

  const markerHtml = `
    <div style="background-color: ${color}; width: 20px; height: 20px; display: block; position: relative; border-radius: 50%; border: 3px solid #FFFFFF; box-shadow: 0 3px 5px rgba(0,0,0,0.3);"></div>
  `;
  return new L.DivIcon({
    html: markerHtml,
    className: 'custom-leaflet-marker',
    iconSize: [20, 20],
    iconAnchor: [10, 10]
  });
};

const Dashboard = () => {
  const { allSchools, t, language, firebaseError, getText, verifyAndTakeOwnership, getSuggestedVolunteers, inviteVolunteerToReport, allUsers, calculatePriorityScore } = useAppContext();
  const { currentUser, userRole } = useAuth();
  const navigate = useNavigate(); // used for login redirect
  const [selectedReporter, setSelectedReporter] = useState(null);
  
  const getStarRating = (points = 0) => {
    let stars = 1;
    let label = "New Organization";
    
    if (points >= 1000) { stars = 5; label = "Verified Impact Partner"; }
    else if (points >= 600) { stars = 4; label = "High Impact"; }
    else if (points >= 300) { stars = 3; label = "Trusted"; }
    else if (points >= 100) { stars = 2; label = "Active"; }
    
    return { stars, label };
  };

  const [commitmentModal, setCommitmentModal] = useState(null);
  const [commitmentData, setCommitmentData] = useState({
    intervention_type: '',
    planned_start: '',
    expected_resolution: '',
    team_size: '',
    commitment_note: '',
    agreed: false
  });
  const [commitmentError, setCommitmentError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const [updateModal, setUpdateModal] = useState(null); // schoolId
  const [updateData, setUpdateData] = useState({
    stage: 'Just Started',
    what_was_done: '',
    students_helped: '',
    challenges: '',
    photoFile: null
  });
  const [updateError, setUpdateError] = useState('');

  // 6. Optional Safety: Check inactivity on load
  useEffect(() => {
    const checkStalled = async () => {
      const FOURTEEN_DAYS = 14 * 24 * 60 * 60 * 1000;
      const now = Date.now();
      
      for (const school of allSchools) {
        if (school.status === 'verified' || school.status === 'in_progress') {
          const lastActive = school.last_update_at || school.ngo_commitment?.committed_at || school.timestamp;
          
          if (lastActive && (now - lastActive > FOURTEEN_DAYS)) {
            try {
              // Mark as stalled
              await updateDoc(doc(db, 'reports', school.id || school.firebaseId), {
                status: 'stalled'
              });
              
              if (school.assignedNGO) {
                const userRef = doc(db, 'users', school.assignedNGO);
                const userSnap = await getDoc(userRef);
                if (userSnap.exists()) {
                  const pts = userSnap.data().ngo_credibility_points || 0;
                  const penalty = Math.min(20, Math.max(0, pts));
                  if (penalty > 0) {
                    await updateDoc(userRef, { ngo_credibility_points: increment(-penalty) });
                  }
                }
              }
            } catch (err) {
              console.error("Stall check failed:", err);
            }
          }
        }
      }
    };
    
    if (allSchools.length > 0) {
      checkStalled();
    }
  }, [allSchools]);

  const handleUpdateSubmit = async (e) => {
    e.preventDefault();
    setUpdateError('');
    
    if (!updateData.photoFile) {
      setUpdateError('Proof of work is required. Please upload a photo.');
      return;
    }

    try {
      const target = allSchools.find(s => (s.firebaseId || s.id) === updateModal);
      
      // 1. Upload Photo to Firebase Storage
      let photo_url = '';
      try {
        const fileExt = updateData.photoFile.name.split('.').pop();
        const fileName = `updates/${Date.now()}_${target.id || target.firebaseId}.${fileExt}`;
        const fileRef = storageRef(storage, fileName);
        await uploadBytes(fileRef, updateData.photoFile);
        photo_url = await getDownloadURL(fileRef);
      } catch (err) {
        console.error("Photo upload failed:", err);
        setUpdateError('Failed to upload evidence photo.');
        return;
      }
      
      let ai_progress_delta = 5;
      let ai_reason = "Progress updated based on evidence.";
      
      try {
        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${import.meta.env.VITE_GEMINI_API_KEY}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [{
                parts: [{
                  text: `system:
You are evaluating NGO field progress for a real-world school intervention.

Be FAIR and PRACTICAL:
- Even small work deserves some progress (minimum 5%)
- Reward effort, not writing quality
- If description is vague, estimate conservatively (5-10%)
- If meaningful work is described, increase accordingly

Return ONLY JSON:
{
  "progress_delta": 15,
  "confidence": "High",
  "reason": "Clear evidence of work"
}

user:
Stage: ${updateData.stage}
Work done: ${updateData.what_was_done}
Students helped: ${updateData.students_helped}
Challenges: ${updateData.challenges}
Issue: ${target?.issueType || 'General'}
Village: ${target?.village || 'Unknown Village'}`
                }]
              }],
              generationConfig: {
                temperature: 0.2,
                responseMimeType: "application/json"
              }
            })
          }
        );
        const data = await response.json();
        if (data?.candidates?.[0]?.content?.parts?.[0]?.text) {
          const aiResponse = JSON.parse(data.candidates[0].content.parts[0].text.trim());
          
          let delta = aiResponse.progress_delta || 5;
          // enforce minimum
          if (delta < 5) delta = 5;
          // enforce max
          if (delta > 30) delta = 30;
          // a small boost for proof
          if (photo_url) {
            delta += 2; // small bonus for proof
          }
          
          ai_progress_delta = delta;
          ai_reason = aiResponse.reason || ai_reason;
        }
      } catch (err) {
        console.error("Gemini evaluation failed:", err);
      }

      const existingProgress = target.progress || 0;
      let newProgress = existingProgress + ai_progress_delta;
      if (newProgress > 100) newProgress = 100;

      const newUpdate = {
        stage: updateData.stage,
        what_was_done: updateData.what_was_done,
        students_helped: Number(updateData.students_helped),
        challenges: updateData.challenges,
        photo_url,
        ai_progress_delta,
        ai_reason,
        gemini_summary: ai_reason,
        submitted_at: Date.now(),
        submitted_by: currentUser.displayName || 'NGO',
        date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        text: `Update (${updateData.stage}): ${updateData.what_was_done}`
      };

      const payload = {
        updates: [newUpdate, ...(target.updates || [])],
        last_update_at: Date.now(),
        progress: newProgress
      };
      
      let pointsToAward = 10;

      if (updateData.stage === 'Resolved' || newProgress >= 100) {
        payload.status = 'Resolved';
        pointsToAward += 25;
      } else if (target.status === 'stalled' || target.status === 'verified') {
        payload.status = 'in_progress';
      }

      await updateDoc(doc(db, 'reports', updateModal), payload);
      
      updateDoc(doc(db, 'users', currentUser.uid), {
        ngo_credibility_points: increment(pointsToAward)
      }).catch(err => console.error("Credibility point update failed:", err));
      
      setUpdateModal(null);
      setUpdateData({ stage: 'Just Started', what_was_done: '', students_helped: '', challenges: '', photoFile: null });
    } catch (err) {
      console.error(err);
      setUpdateError('Failed to submit progress update.');
    }
  };

  const handleCommitSubmit = async (e) => {
    e.preventDefault();
    setCommitmentError('');
    if (!commitmentData.agreed) {
      setCommitmentError("You must agree to submit progress updates.");
      return;
    }

    try {
      const { schoolId, ngoId, ngoName } = commitmentModal;

      // 1. Save commitment data to report
      await updateDoc(doc(db, 'reports', schoolId), {
        ngo_commitment: {
          intervention_type: commitmentData.intervention_type,
          planned_start: commitmentData.planned_start,
          expected_resolution: commitmentData.expected_resolution,
          team_size: Number(commitmentData.team_size),
          commitment_note: commitmentData.commitment_note,
          committed_at: Date.now()
        },
        last_update_at: Date.now()
      });

      // 2. Increment NGO credibility points (non-blocking)
      updateDoc(doc(db, 'users', ngoId), {
        ngo_credibility_points: increment(10)
      }).catch(err => console.error("Credibility point update failed:", err));

      // 3. Proceed with existing ownership logic
      verifyAndTakeOwnership(schoolId, ngoId, ngoName);

      setSuccessMessage("Committed. First update due in 14 days.");
      
      // Close modal after brief delay
      setTimeout(() => {
        setCommitmentModal(null);
        setSuccessMessage('');
        setCommitmentData({ intervention_type: '', planned_start: '', expected_resolution: '', team_size: '', commitment_note: '', agreed: false });
      }, 2500);

    } catch (err) {
      console.error(err);
      setCommitmentError("Failed to save commitment. Please try again.");
    }
  };

  const getStatusBadge = (status) => {
    let internalLabel = status;
    if(status === 'open') internalLabel = 'Open';
    if(status === 'claimed') internalLabel = 'Claimed';
    if(status === 'in_progress') internalLabel = 'In Progress';
    if(status === 'completed') internalLabel = 'Completed';

    switch(status) {
      case 'open':
      case 'pending': return <span className="badge" style={{ background: '#ef4444', color: 'white' }}>{internalLabel}</span>;
      case 'verified': return <span className="badge" style={{ background: '#eab308', color: '#422006', fontWeight: '700' }}>Verified</span>;
      case 'in_progress': return <span className="badge" style={{ background: '#3b82f6', color: 'white' }}>{internalLabel}</span>;
      case 'stalled': return <span className="badge" style={{ background: '#ef4444', color: 'white', fontWeight: '700' }}>⚠️ No updates from NGO</span>;
      case 'completed': 
      case 'Resolved': return <span className="badge" style={{ background: '#22c55e', color: 'white' }}>{internalLabel}</span>;
      default: return <span className="badge" style={{ background: '#9ca3af', color: 'white' }}>{internalLabel || 'Open'}</span>;
    }
  };

  const getLocalizedTimelineText = (text, lang) => {
    if (lang !== 'hi') return text;
    let mappedText = text;
    const mappings = [
      { en: /books delivered/i, hi: 'किताबें प्रदान की गईं' },
      { en: /volunteers joined/i, hi: 'स्वयंसेवक जुड़े' },
      { en: /School reported on platform\./i, hi: 'प्लेटफ़ॉर्म पर स्कूल की रिपोर्ट की गई।' },
      { en: /has formally adopted this school\./i, hi: 'ने आधिकारिक तौर पर इस स्कूल को अपना लिया है।' },
      { en: /A new skilled volunteer just joined this school!/i, hi: 'एक नए कुशल स्वयंसेवक ने अभी इस स्कूल में प्रवेश लिया है!' },
      { en: /Progress naturally updated to/i, hi: 'प्रगति स्वाभाविक रूप से अद्यतन हो गई' },
      { en: /volunteers started math tuition batches\./i, hi: 'स्वयंसेवकों ने गणित ट्यूशन के बैच शुरू किए।' },
      { en: /officially adopted the school\./i, hi: 'आधिकारिक तौर पर स्कूल को अपना लिया।' },
      { en: /Initial assessment completed by/i, hi: 'प्रारंभिक मूल्यांकन इसके द्वारा पूरा किया गया:' },
      { en: /Report verified and picked up by NGO\./i, hi: 'रिपोर्ट सत्यापित की गई और NGO द्वारा स्वीकार की गई।' },
      { en: /Reported issue:/i, hi: 'रिपोर्ट किया गया मुद्दा:' }
    ];

    mappings.forEach(map => {
      mappedText = mappedText.replace(map.en, map.hi);
    });
    return mappedText;
  };

  return (
    <div style={{ background: '#f9fafb', minHeight: '100vh', padding: '3rem 0' }}>
      <div className="container">
        
        {/* Header */}
        <div style={{ textAlign: 'left', marginBottom: '3rem' }}>
          <h1 className="heading-lg" style={{ marginBottom: '0.5rem', fontWeight: '800' }}>{t('dash_title')}</h1>
          <p className="text-lead" style={{ margin: 0, color: '#6b7280' }}>{t('dash_sub')}</p>
        </div>

        {firebaseError && (
          <div style={{ background: '#fee2e2', color: '#991b1b', padding: '1rem', borderRadius: '8px', textAlign: 'center', marginBottom: '2rem' }}>
            Connection to database lost. Please check your network.
          </div>
        )}

        {/* Live Map Module Moved to Dashboard */}
        <div style={{ marginBottom: '3rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
             <h2 className="heading-md" style={{ margin: 0 }}>Live Impact Map</h2>
          </div>
          <div style={{ height: '450px', borderRadius: '12px', overflow: 'hidden', border: '2px solid #e5e7eb', zIndex: 1, position: 'relative', boxShadow: '0 4px 6px rgba(0,0,0,0.05)' }}>
            <div style={{ position: 'absolute', bottom: '1rem', right: '1rem', background: 'white', padding: '0.75rem 1rem', borderRadius: '8px', boxShadow: '0 2px 5px rgba(0,0,0,0.15)', zIndex: 1000, fontSize: '0.85rem', fontWeight: '500' }}>
              <div style={{ marginBottom: '4px' }}>🔴 Critical</div>
              <div style={{ marginBottom: '4px' }}>🟠 High</div>
              <div style={{ marginBottom: '4px' }}>🟡 Medium</div>
              <div>🟢 Low</div>
            </div>
            <MapContainer center={MP_CENTER} zoom={6.5} scrollWheelZoom={false} style={{ width: '100%', height: '100%' }}>
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              
              {allSchools.map(school => {
                const safeName = getText(school.schoolName || school.name, language);
                const engLocation = getText(school.location, 'en'); 
                
                // Logic to find best coordinates
                let coords = [...MP_CENTER];
                const targetDistrict = school.district || school.city || engLocation;
                
                if (targetDistrict && DISTRICT_COORDS[targetDistrict]) {
                  coords = [...DISTRICT_COORDS[targetDistrict]];
                } else {
                  const combinedString = `${school.district} ${school.city} ${engLocation}`.toLowerCase();
                  const foundKey = Object.keys(DISTRICT_COORDS).find(k => combinedString.includes(k.toLowerCase()));
                  if (foundKey) coords = [...DISTRICT_COORDS[foundKey]];
                }

                // slight offset to avoid perfect overlap using a deterministic approach instead of Math.random
                const idStr = String(school.id || school.firebaseId);
                const offsetHash = idStr.length > 0 ? idStr.charCodeAt(0) + idStr.charCodeAt(idStr.length - 1) : 0;
                coords[0] += (offsetHash % 5) * 0.02 - 0.04;
                coords[1] += (offsetHash % 7) * 0.015 - 0.04;

                const displayVillage = school.village || safeName || 'Unknown Village';
                const displayIssue = school.issueType || (school.issue ? school.issue.substring(0, 60) + '...' : 'Issue not specified');

                const urgency = school.ai_analysis?.urgency || school.aiAnalysis?.urgency || school.urgency;
                const priorityScore = calculatePriorityScore ? calculatePriorityScore(school) : undefined;
                return (
                  <Marker key={school.id || school.firebaseId} position={coords} icon={getCustomIcon(school.status, urgency, priorityScore)}>
                    <Popup>
                      <div style={{ padding: '0px', minWidth: '180px' }}>
                        <h4 style={{ margin: '0 0 4px 0', fontSize: '1rem', fontWeight: 'bold' }}>{displayVillage}</h4>
                        <p style={{ margin: '0 0 8px 0', fontSize: '0.85rem', color: '#4b5563' }}>
                          <strong>Issue:</strong> {displayIssue}
                        </p>
                        
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '8px' }}>
                          {getStatusBadge(school.status)}
                          
                          {!currentUser && (school.status === 'open' || school.status === 'pending' || school.status === 'verified') && (
                            <button
                              onClick={() => navigate('/login')}
                              className="btn btn-primary"
                              style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem', marginLeft: '0.5rem' }}
                            >
                              Login to Act
                            </button>
                          )}
                          {currentUser && userRole === 'ngo' && (school.status === 'open' || school.status === 'pending') && (
                            <button 
                              onClick={() => setCommitmentModal({ schoolId: school.id || school.firebaseId, ngoId: currentUser.uid, ngoName: currentUser.displayName || 'Verified NGO' })}
                              className="btn btn-primary" 
                              style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem', marginLeft: '0.5rem' }}
                            >
                              Verify & Take Ownership
                            </button>
                          )}
                          {/* Volunteer action button removed - volunteers support via NGO opportunities */}
                        </div>
                      </div>
                    </Popup>
                  </Marker>
                );
              })}
            </MapContainer>
          </div>
        </div>
        
        {/* Standard Reports Directory */}
        <h2 className="heading-md" style={{ marginBottom: '1.5rem' }}>Active Reports Directory</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '3rem' }}>
          
          {allSchools.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '4rem 2rem' }}>
              <h2 className="heading-md" style={{ color: 'var(--text-gray)' }}>No reports yet</h2>
            </div>
          ) : (
            allSchools.map(school => {
              const safeName = getText(school.schoolName || school.name, language);
              const safeLocation = getText(school.location, language);
              const aiData = school.aiAnalysis || (school.urgency ? school : null);
              
              return (
              <div key={school.id || school.firebaseId} className="card" style={{ padding: '0', overflow: 'hidden', position: 'relative' }}>
                {/* Priority score header strip */}
                {(() => {
                  const ps = calculatePriorityScore ? calculatePriorityScore(school) : null;
                  if (!ps) return null;
                  const stripColor = ps >= 80 ? '#ef4444' : ps >= 60 ? '#f97316' : ps >= 40 ? '#eab308' : '#22c55e';
                  return (
                    <div style={{ background: stripColor, height: '4px', width: '100%' }} />
                  );
                })()}
                <div style={{ padding: '1.5rem', borderBottom: '1px solid #e5e7eb', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    <h2 style={{ fontSize: '1.5rem', fontWeight: '800', margin: 0, color: '#111827' }}>{safeName}</h2>
                    <p style={{ color: '#6b7280', display: 'flex', alignItems: 'center', gap: '6px', margin: 0 }}>
                      <Building size={16} /> {safeLocation}
                    </p>
                    <p style={{ color: '#9ca3af', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem', margin: 0 }}>
                      Reported by:{' '}
                      <button 
                        onClick={() => setSelectedReporter({ name: school.reportedBy || school.reporterName || 'Anonymous', phone: school.reporterPhone || 'Not provided' })}
                        style={{ background: 'none', border: 'none', color: 'var(--accent-color)', fontWeight: '600', cursor: 'pointer', padding: 0, textDecoration: 'underline' }}
                      >
                        {school.reportedBy || school.reporterName || 'Anonymous'}
                      </button>
                    </p>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '8px' }}>
                    {/* Priority Score Badge */}
                    {calculatePriorityScore && (() => {
                      const ps = calculatePriorityScore(school);
                      const psColor = ps >= 80 ? '#ef4444' : ps >= 60 ? '#f97316' : ps >= 40 ? '#ca8a04' : '#16a34a';
                      const psBg   = ps >= 80 ? '#fef2f2' : ps >= 60 ? '#fff7ed' : ps >= 40 ? '#fefce8' : '#f0fdf4';
                      return (
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
                          <span style={{ fontSize: '0.8rem', fontWeight: '700', color: psColor, background: psBg, padding: '2px 10px', borderRadius: '999px', border: `1px solid ${psColor}` }}>
                            🔥 Priority Score: {ps} / 100
                          </span>
                          {ps > 75 && (
                            <span style={{ fontSize: '0.75rem', fontWeight: '700', color: '#ef4444', background: '#fef2f2', padding: '2px 8px', borderRadius: '999px', border: '1px solid #ef4444' }}>
                              🔥 Needs Immediate Attention
                            </span>
                          )}
                        </div>
                      );
                    })()}

                    <div style={{ display: 'flex', gap: '8px' }}>
                      {aiData?.urgency && (
                        <span style={{
                          padding: '0.25rem 0.75rem',
                          borderRadius: '999px',
                          fontSize: '0.75rem',
                          fontWeight: '700',
                          color: '#fff',
                          background: aiData.urgency === 'Critical' ? '#EF4444' : 
                                      aiData.urgency === 'High' ? '#F97316' :
                                      aiData.urgency === 'Medium' ? '#EAB308' : 
                                      aiData.urgency === 'Low' ? '#22C55E' : '#9ca3af'
                        }}>
                          {aiData.urgency}
                        </span>
                      )}
                      {getStatusBadge(school.status)}
                    </div>

                    {school.status === 'stalled' && (
                      <div style={{ color: '#ef4444', fontSize: '0.75rem', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '4px', background: '#fef2f2', padding: '4px 8px', borderRadius: '4px' }}>
                        No progress updates in last 14 days
                      </div>
                    )}
                    
                    {userRole === 'ngo' && (school.status === 'open' || school.status === 'pending') && (
                      <button 
                        onClick={() => {
                          setCommitmentModal({ schoolId: school.id || school.firebaseId, ngoId: currentUser.uid, ngoName: currentUser.displayName || 'Verified NGO' });
                        }}
                        className="btn btn-primary" 
                        style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}
                      >
                        Verify & Take Ownership
                      </button>
                    )}
                    
                    {currentUser && userRole === 'ngo' && school.assignedNGO === currentUser.uid && 
                     (school.status === 'verified' || school.status === 'in_progress' || school.status === 'stalled') && (
                      <button 
                        onClick={() => setUpdateModal(school.id || school.firebaseId)}
                        className="btn btn-primary" 
                        style={{ padding: '0.5rem 1rem', fontSize: '0.85rem', background: '#3b82f6', borderColor: '#3b82f6' }}
                      >
                        Submit Progress Update
                      </button>
                    )}

                    {/* Volunteer action buttons removed */}

                  </div>
                </div>

                {/* AI Analysis Section */}
                {aiData && aiData.structured_summary && (
                  <div style={{ padding: '1.5rem', background: '#f8fafc', borderBottom: '1px solid #e5e7eb' }}>
                    <p style={{ fontSize: '0.75rem', fontWeight: '700', color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '0.5rem' }}>AI Analysis</p>
                    <p style={{ fontWeight: '600', color: '#1f2937', marginBottom: '0.25rem', fontSize: '0.95rem' }}>{aiData.structured_summary}</p>
                    <p style={{ fontStyle: 'italic', color: '#6b7280', fontSize: '0.85rem', marginBottom: '1rem' }}>Recommended: {aiData.recommended_action}</p>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                      <span style={{ fontSize: '0.75rem', fontWeight: '600', color: '#4b5563' }}>Severity: {aiData.severity_score || 0}/100</span>
                      <div style={{ flex: 1, height: '6px', background: '#e5e7eb', borderRadius: '3px', overflow: 'hidden' }}>
                        <div style={{ 
                          height: '100%', 
                          width: `${aiData.severity_score || 0}%`,
                          background: (aiData.severity_score || 0) > 75 ? '#EF4444' : 
                                      (aiData.severity_score || 0) > 50 ? '#F97316' : 
                                      (aiData.severity_score || 0) > 25 ? '#EAB308' : '#22C55E'
                        }} />
                      </div>
                    </div>
                  </div>
                )}

                {/* NGO Progress Updates Section */}
                <div style={{ padding: '1.5rem', background: '#ffffff', borderBottom: '1px solid #e5e7eb' }}>
                  <h4 style={{ fontSize: '0.9rem', color: '#374151', marginBottom: '1rem', fontWeight: '600' }}>NGO Progress Updates</h4>
                  {(() => {
                    const pUpdates = (school.updates || []).filter(u => u.stage);
                    const sortedUpdates = [...pUpdates].sort((a, b) => b.submitted_at - a.submitted_at);
                    
                    if (sortedUpdates.length === 0) {
                      return <p style={{ fontSize: '0.85rem', color: '#9ca3af', fontStyle: 'italic', margin: 0 }}>No progress updates yet</p>;
                    }

                    return (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        {sortedUpdates.map((update, idx) => (
                          <div key={idx} style={{ padding: '1rem', background: '#f9fafb', borderRadius: '8px', border: '1px solid #e5e7eb' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                              <span style={{ fontSize: '0.75rem', fontWeight: '700', color: '#3b82f6', background: '#dbeafe', padding: '0.2rem 0.5rem', borderRadius: '4px' }}>
                                {update.stage}
                              </span>
                              <span style={{ fontSize: '0.75rem', color: '#6b7280' }}>
                                {update.submitted_at ? new Date(update.submitted_at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : update.date}
                              </span>
                            </div>
                            <p style={{ fontWeight: '600', fontSize: '0.95rem', color: '#1f2937', margin: '0 0 0.5rem 0' }}>
                              {update.gemini_summary || "Progress update recorded"}
                            </p>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', fontSize: '0.8rem', color: '#4b5563' }}>
                              <div style={{ display: 'flex', gap: '1rem' }}>
                                <span><strong>NGO:</strong> {update.submitted_by || school.ngo || 'Verified NGO'}</span>
                                {update.students_helped !== undefined && (
                                  <span><strong>Students helped:</strong> {update.students_helped}</span>
                                )}
                              </div>
                              {school.assignedNGO && allUsers && allUsers[school.assignedNGO] && (() => {
                                const pts = allUsers[school.assignedNGO].ngo_credibility_points || 0;
                                const { stars, label } = getStarRating(pts);
                                return (
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    <span style={{ color: '#ca8a04', letterSpacing: '1px', fontSize: '0.85rem' }}>{'⭐'.repeat(stars)}{'☆'.repeat(5 - stars)}</span>
                                    <span style={{ fontSize: '0.7rem', color: '#9ca3af' }}>{label}</span>
                                  </div>
                                );
                              })()}
                            </div>
                          </div>
                        ))}
                      </div>
                    );
                  })()}
                </div>
              
              <div className="grid-3" style={{ gap: '0' }}>
                
                {/* Metrics */}
                <div style={{ padding: '1.5rem', borderRight: '1px solid #e5e7eb', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                  <div>
                    <h4 style={{ fontSize: '0.85rem', color: 'var(--text-light)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '8px' }}>{t('dash_assigned_ngo')}</h4>
                    <p style={{ fontWeight: '600', display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                      <ShieldCheck size={18} color="var(--accent-color)" /> {school.ngo || 'No NGO assigned yet'}
                    </p>
                    {school.assignedNGO && allUsers && allUsers[school.assignedNGO] && (() => {
                      const pts = allUsers[school.assignedNGO].ngo_credibility_points || 0;
                      const { stars, label } = getStarRating(pts);
                      return (
                        <div style={{ paddingLeft: '26px' }}>
                          <div style={{ color: '#ca8a04', fontSize: '0.9rem', letterSpacing: '2px', marginBottom: '2px' }}>
                            {'⭐'.repeat(stars)}{'☆'.repeat(5 - stars)}
                          </div>
                          <div style={{ fontSize: '0.7rem', color: '#6b7280', fontWeight: '500' }}>
                            {label} ({pts} pts)
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                  <div>
                    <h4 style={{ fontSize: '0.85rem', color: 'var(--text-light)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '8px' }}>{t('dash_active_vol')}</h4>
                    <p style={{ fontWeight: '600', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Users size={18} color="var(--accent-color)" /> {Array.isArray(school.interestedVolunteers) ? school.interestedVolunteers.length : 0}
                    </p>
                  </div>
                  <div>
                    <h4 style={{ fontSize: '0.85rem', color: 'var(--text-light)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '8px' }}>Assigned Volunteers</h4>
                    {school.assignedVolunteers && school.assignedVolunteers.length > 0 ? (
                      <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '6px' }}>
                        {school.assignedVolunteers.map((v, i) => (
                          <li key={i} style={{ fontSize: '0.85rem', fontWeight: '500', display: 'flex', alignItems: 'center', gap: '6px', color: '#1f2937' }}>
                            <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#22c55e' }} />
                            {v.name}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p style={{ fontSize: '0.85rem', color: '#9ca3af', fontStyle: 'italic', margin: 0 }}>No volunteers assigned yet.</p>
                    )}
                  </div>
                </div>

                {/* Progress Area */}
                <div style={{ padding: '1.5rem', borderRight: '1px solid #e5e7eb' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                    <h4 style={{ fontSize: '0.85rem', color: 'var(--text-light)', textTransform: 'uppercase', letterSpacing: '1px', margin: 0 }}>{t('dash_overall_imp')}</h4>
                  </div>

                  <div style={{ marginBottom: '1rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '0.9rem', fontWeight: '500' }}>
                      <span>{t('my_baseline')}</span>
                      <span style={{ color: 'var(--accent-color)', fontWeight: '700' }}>{school.progress || 0}% {t('my_better')}</span>
                    </div>
                    <div style={{ height: '12px', background: '#f3f4f6', borderRadius: '10px', overflow: 'hidden' }}>
                      <div style={{ height: '100%', background: 'var(--accent-color)', width: `${school.progress || 0}%`, borderRadius: '10px', transition: 'width 1s ease' }}></div>
                    </div>
                  </div>

                  <p style={{ fontSize: '0.85rem', color: 'var(--text-gray)', marginTop: '0.75rem' }}>{t('dash_based_on')}</p>
                </div>

                {/* Updates Timeline */}
                <div style={{ padding: '1.5rem', background: '#fafafa', borderTop: '1px solid #e5e7eb' }}>
                  <h4 style={{ fontSize: '0.85rem', color: 'var(--text-light)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Activity size={16} /> {t('dash_recent_up')}
                  </h4>
                  <ul style={{ position: 'relative', borderLeft: '2px solid #e5e7eb', paddingLeft: '1.5rem', marginLeft: '0.5rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                    {school.issue && (
                      <li style={{ position: 'relative' }}>
                        <div style={{ position: 'absolute', left: '-1.85rem', top: '0.25rem', width: '12px', height: '12px', borderRadius: '50%', background: 'var(--accent-color)', border: '2px solid #fff' }}></div>
                        <span style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-light)', fontWeight: '600', marginBottom: '4px' }}>
                          {school.timestamp ? new Date(school.timestamp).toLocaleDateString() : 'New'}
                        </span>
                        <p style={{ fontSize: '0.9rem', color: 'var(--text-dark)' }}>{getLocalizedTimelineText(`Reported issue: ${school.issue}`, language)}</p>
                      </li>
                    )}
                    {(school.updates || []).map((update, idx) => (
                      <li key={idx} style={{ position: 'relative' }}>
                        <div style={{ position: 'absolute', left: '-1.85rem', top: '0.25rem', width: '12px', height: '12px', borderRadius: '50%', background: (!school.issue && idx === 0) ? 'var(--accent-color)' : '#d1d5db', border: '2px solid #fff' }}></div>
                        <span style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-light)', fontWeight: '600', marginBottom: '4px' }}>{update.date}</span>
                        <p style={{ fontSize: '0.9rem', color: 'var(--text-dark)', margin: 0 }}>{getLocalizedTimelineText(update.text, language)}</p>
                        {update.photo_url && (
                          <a href={update.photo_url} target="_blank" rel="noreferrer" style={{ display: 'block', marginTop: '0.5rem' }}>
                            <img src={update.photo_url} alt="Evidence" style={{ height: '80px', borderRadius: '4px', border: '1px solid #e5e7eb', objectFit: 'cover' }} />
                          </a>
                        )}
                        {update.ai_reason && (
                          <div style={{ marginTop: '0.5rem', display: 'flex', alignItems: 'center', gap: '6px', background: '#dcfce7', color: '#166534', padding: '0.4rem 0.6rem', borderRadius: '4px', fontSize: '0.8rem', fontWeight: '500' }}>
                            <Star size={12} fill="#166534" /> AI Evaluation: +{update.ai_progress_delta || 0}% — {update.ai_reason}
                          </div>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>

              </div>

              {/* Smart Volunteer Suggestions for NGOs */}
              {userRole === 'ngo' && (school.status === 'open' || school.status === 'pending' || school.status === 'verified') && (() => {
                const suggestions = getSuggestedVolunteers(
                  school.district || school.city,
                  school.issueType || school.issue,
                  {
                    issueState: school.state || 'Madhya Pradesh',
                    urgent: school.urgency === 'high',
                    topN: 5
                  }
                );
                return (
                  <div style={{ padding: '1.5rem', background: '#fffbeb', borderTop: '1px solid #fde68a' }}>
                    <h4 style={{ fontSize: '0.9rem', color: '#b45309', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Star size={18} /> Recommended Volunteers for this Issue
                    </h4>
                    <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                      {suggestions.length > 0 ? (
                        suggestions.map(vol => (
                          <div
                            key={vol.uid}
                            title={`${vol.score}% match because:\n${vol.breakdown}`}
                            style={{ background: '#fff', padding: '0.75rem 1rem', borderRadius: '8px', border: '1px solid #fde68a', display: 'flex', flexDirection: 'column', minWidth: '200px', cursor: 'help' }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                              {/* Avatar circle */}
                              <div style={{ width: 36, height: 36, borderRadius: '50%', background: '#fef3c7', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '700', fontSize: '0.85rem', color: '#b45309', flexShrink: 0 }}>
                                {(vol.name[0] || '?').toUpperCase()}
                              </div>
                              <div style={{ flex: 1 }}>
                                <p style={{ fontWeight: '700', fontSize: '0.85rem', color: '#92400e', margin: 0 }}>{vol.name}</p>
                                {/* Score bar */}
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '4px' }}>
                                  <div style={{ flex: 1, height: '5px', background: '#fde68a', borderRadius: '4px', overflow: 'hidden' }}>
                                    <div style={{ width: `${vol.score}%`, height: '100%', background: vol.score >= 60 ? '#22c55e' : vol.score >= 35 ? '#f59e0b' : '#ef4444', borderRadius: '4px', transition: 'width 0.6s ease' }} />
                                  </div>
                                  <span style={{ fontSize: '0.72rem', fontWeight: '700', color: '#b45309', whiteSpace: 'nowrap' }}>{vol.score}% match</span>
                                </div>
                                <p style={{ fontSize: '0.72rem', color: '#b45309', margin: '3px 0 0' }}>
                                  {Array.isArray(vol.skills) ? vol.skills.slice(0, 2).join(', ') : (vol.skills || 'General')}
                                  {vol.district ? ` · ${vol.district}` : ''}
                                </p>
                              </div>
                            </div>
                            {/* ACTION BUTTON */}
                            {(() => {
                              const isInvited = school.assignedVolunteers?.some(v => v.volunteerId === vol.uid);
                              return (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    inviteVolunteerToReport(school.firebaseId || school.id, vol.uid, vol.name);
                                  }}
                                  disabled={isInvited}
                                  style={{
                                    width: '100%',
                                    marginTop: '10px',
                                    padding: '0.5rem',
                                    borderRadius: '6px',
                                    border: 'none',
                                    background: isInvited ? '#dcfce7' : '#f59e0b',
                                    color: isInvited ? '#166534' : '#fff',
                                    fontWeight: '600',
                                    fontSize: '0.8rem',
                                    cursor: isInvited ? 'default' : 'pointer',
                                    transition: 'all 0.2s',
                                    opacity: isInvited ? 0.8 : 1
                                  }}
                                >
                                  {isInvited ? 'Invited ✅' : 'Invite to Work on Issue'}
                                </button>
                              );
                            })()}
                          </div>
                        ))
                      ) : (
                        <p style={{ fontSize: '0.85rem', color: '#b45309', margin: 0 }}>No matches found. Try broadening the issue description.</p>
                      )}
                    </div>
                    <p style={{ fontSize: '0.72rem', color: '#b45309', marginTop: '0.75rem', opacity: 0.7 }}>
                      Hover any card for detailed match breakdown.
                    </p>
                  </div>
                );
              })()}

            </div>
            );
            })
          )}
        </div>
      </div>
      {/* Progress Update Modal */}
      {updateModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999 }}>
          <div className="card" style={{ padding: '2rem', width: '90%', maxWidth: '500px', maxHeight: '90vh', overflowY: 'auto', position: 'relative' }}>
            <button 
              onClick={() => {
                setUpdateModal(null);
                setUpdateError('');
              }}
              style={{ position: 'absolute', top: '1rem', right: '1rem', background: 'none', border: 'none', fontSize: '1.25rem', cursor: 'pointer' }}
            >&times;</button>
            <h3 className="heading-md" style={{ marginBottom: '0.5rem' }}>Submit Progress Update</h3>
            <p style={{ color: '#6b7280', marginBottom: '1.5rem', fontSize: '0.9rem' }}>Keep the community informed on your progress.</p>
            
            <form onSubmit={handleUpdateSubmit}>
              {updateError && <div style={{ marginBottom: '1rem', color: '#dc2626', fontSize: '0.875rem', fontWeight: '500' }}>{updateError}</div>}
              
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontWeight: '500', marginBottom: '0.25rem', fontSize: '0.9rem' }}>Stage</label>
                <select required value={updateData.stage} onChange={e => setUpdateData({...updateData, stage: e.target.value})} style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid #d1d5db', fontSize: '0.9rem' }}>
                  <option value="Just Started">Just Started</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Nearly Complete">Nearly Complete</option>
                  <option value="Resolved">Resolved</option>
                </select>
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontWeight: '500', marginBottom: '0.25rem', fontSize: '0.9rem' }}>Work done</label>
                <textarea rows="3" required value={updateData.what_was_done} onChange={e => setUpdateData({...updateData, what_was_done: e.target.value})} style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid #d1d5db', resize: 'vertical', fontSize: '0.9rem' }}></textarea>
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontWeight: '500', marginBottom: '0.25rem', fontSize: '0.9rem' }}>Students helped</label>
                <input type="number" min="0" required value={updateData.students_helped} onChange={e => setUpdateData({...updateData, students_helped: e.target.value})} style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid #d1d5db', fontSize: '0.9rem' }} />
              </div>

              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', fontWeight: '500', marginBottom: '0.25rem', fontSize: '0.9rem' }}>Challenges (optional)</label>
                <textarea rows="2" value={updateData.challenges} onChange={e => setUpdateData({...updateData, challenges: e.target.value})} style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid #d1d5db', resize: 'vertical', fontSize: '0.9rem' }}></textarea>
              </div>

              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', fontWeight: '500', marginBottom: '0.25rem', fontSize: '0.9rem' }}>Upload Evidence Photo (required)</label>
                <input type="file" accept="image/*" required onChange={e => setUpdateData({...updateData, photoFile: e.target.files[0]})} style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid #d1d5db', fontSize: '0.9rem' }} />
              </div>

              <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '0.75rem' }}>Submit Update</button>
            </form>
          </div>
        </div>
      )}

      {/* Commitment Modal */}
      {commitmentModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999 }}>
          <div className="card" style={{ padding: '2rem', width: '90%', maxWidth: '500px', maxHeight: '90vh', overflowY: 'auto', position: 'relative' }}>
            <button 
              onClick={() => {
                setCommitmentModal(null);
                setSuccessMessage('');
                setCommitmentError('');
              }}
              style={{ position: 'absolute', top: '1rem', right: '1rem', background: 'none', border: 'none', fontSize: '1.25rem', cursor: 'pointer' }}
            >&times;</button>
            <h3 className="heading-md" style={{ marginBottom: '0.5rem' }}>Verify & Commit</h3>
            <p style={{ color: '#6b7280', marginBottom: '1.5rem', fontSize: '0.9rem' }}>Please provide details about your planned intervention.</p>
            
            {successMessage ? (
              <div style={{ padding: '1rem', background: '#dcfce7', color: '#166534', borderRadius: '8px', textAlign: 'center', fontWeight: '500' }}>
                {successMessage}
              </div>
            ) : (
              <form onSubmit={handleCommitSubmit}>
                {commitmentError && <div style={{ marginBottom: '1rem', color: '#dc2626', fontSize: '0.875rem', fontWeight: '500' }}>{commitmentError}</div>}
                
                <div style={{ marginBottom: '1rem' }}>
                  <label style={{ display: 'block', fontWeight: '500', marginBottom: '0.25rem', fontSize: '0.9rem' }}>Intervention Type</label>
                  <select required value={commitmentData.intervention_type} onChange={e => setCommitmentData({...commitmentData, intervention_type: e.target.value})} style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid #d1d5db', fontSize: '0.9rem' }}>
                    <option value="">Select type</option>
                    <option value="Teacher Deployment">Teacher Deployment</option>
                    <option value="Resource Supply">Resource Supply</option>
                    <option value="Infrastructure Repair">Infrastructure Repair</option>
                    <option value="Community Program">Community Program</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem' }}>
                  <div style={{ flex: 1 }}>
                    <label style={{ display: 'block', fontWeight: '500', marginBottom: '0.25rem', fontSize: '0.9rem' }}>Planned Start Date</label>
                    <input type="date" required value={commitmentData.planned_start} onChange={e => setCommitmentData({...commitmentData, planned_start: e.target.value})} style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid #d1d5db', fontSize: '0.9rem' }} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <label style={{ display: 'block', fontWeight: '500', marginBottom: '0.25rem', fontSize: '0.9rem' }}>Expected Resolution</label>
                    <input type="date" required value={commitmentData.expected_resolution} onChange={e => setCommitmentData({...commitmentData, expected_resolution: e.target.value})} style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid #d1d5db', fontSize: '0.9rem' }} />
                  </div>
                </div>

                <div style={{ marginBottom: '1rem' }}>
                  <label style={{ display: 'block', fontWeight: '500', marginBottom: '0.25rem', fontSize: '0.9rem' }}>Team Size</label>
                  <input type="number" min="1" required value={commitmentData.team_size} onChange={e => setCommitmentData({...commitmentData, team_size: e.target.value})} style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid #d1d5db', fontSize: '0.9rem' }} />
                </div>

                <div style={{ marginBottom: '1rem' }}>
                  <label style={{ display: 'block', fontWeight: '500', marginBottom: '0.25rem', fontSize: '0.9rem' }}>Commitment Note</label>
                  <textarea rows="3" required value={commitmentData.commitment_note} onChange={e => setCommitmentData({...commitmentData, commitment_note: e.target.value})} style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid #d1d5db', resize: 'vertical', fontSize: '0.9rem' }}></textarea>
                </div>

                <div style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'flex-start', gap: '0.5rem' }}>
                  <input type="checkbox" id="commitmentCheck" checked={commitmentData.agreed} onChange={e => setCommitmentData({...commitmentData, agreed: e.target.checked})} style={{ marginTop: '0.25rem', cursor: 'pointer' }} />
                  <label htmlFor="commitmentCheck" style={{ fontSize: '0.875rem', color: '#374151', cursor: 'pointer', lineHeight: '1.4' }}>I commit to submitting progress updates every 2 weeks</label>
                </div>

                <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '0.75rem' }}>Confirm & Take Ownership</button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Reporter Details Modal */}
      {selectedReporter && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999 }}>
          <div className="card" style={{ padding: '2rem', width: '90%', maxWidth: '400px', position: 'relative' }}>
            <button 
              onClick={() => setSelectedReporter(null)}
              style={{ position: 'absolute', top: '1rem', right: '1rem', background: 'none', border: 'none', fontSize: '1.25rem', cursor: 'pointer' }}
            >&times;</button>
            <h3 className="heading-md" style={{ marginBottom: '1rem' }}>Reporter Details</h3>
            <p style={{ marginBottom: '0.5rem' }}><strong>Name:</strong> {selectedReporter.name}</p>
            <p><strong>Phone:</strong> {selectedReporter.phone}</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
