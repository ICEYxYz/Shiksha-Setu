import React, { createContext, useContext, useState, useEffect } from 'react';
import { collection, onSnapshot, addDoc, updateDoc, doc, arrayUnion } from 'firebase/firestore';
import { db } from '../firebase/config';
import { translations } from '../translations';
import { demoVolunteers, demoNgos, demoReports } from '../data/demoData';

const AppContext = createContext();

// eslint-disable-next-line react-refresh/only-export-components
export const useAppContext = () => useContext(AppContext);

export const AppProvider = ({ children }) => {
  const [reportedSchools, setReportedSchools] = useState([]);
  const [adoptedSchools, setAdoptedSchools] = useState([]);
  const [volunteerApplications, setVolunteerApplications] = useState([]);
  const [opportunities, setOpportunities] = useState([]);
  const [applications, setApplications] = useState([]);
  const [allVolunteers, setAllVolunteers] = useState(demoVolunteers);
  const [allNgos, setAllNgos] = useState(demoNgos);
  const [allUsers, setAllUsers] = useState({});
  const [firebaseError, setFirebaseError] = useState(false);

  const [language, setLanguage] = useState(localStorage.getItem('edu_lang') || 'en');

  const allSchools = reportedSchools;

  // Priority score engine — core ranking function
  const calculatePriorityScore = (report) => {
    const ai = report.ai_analysis || report.aiAnalysis || report;
    let score = ai.severity_score || 0;

    const students = ai.estimated_students_at_risk || 0;
    const urgencyWeight = { Critical: 30, High: 20, Medium: 10, Low: 5 };

    score += Math.min(students / 10, 20);
    score += urgencyWeight[ai.urgency] || 0;

    return Math.min(Math.round(score), 100);
  };

  useEffect(() => {
    const reportsRef = collection(db, 'reports');
    const unsubscribeReports = onSnapshot(reportsRef, (snapshot) => {
      const loadedReports = snapshot.docs.map(doc => ({
        ...doc.data(),
        firebaseId: doc.id
      }));
      // Sort by priority score (highest first)
      loadedReports.sort((a, b) => calculatePriorityScore(b) - calculatePriorityScore(a));
      // If no live reports exist, show demo reports
      setReportedSchools(loadedReports.length > 0 ? loadedReports : demoReports);
      setFirebaseError(false);
    }, (error) => {
      console.error("Firebase read error (reports): ", error);
      setFirebaseError(true);
    });

    const oppsRef = collection(db, 'opportunities');
    const unsubscribeOpps = onSnapshot(oppsRef, (snapshot) => {
      const loadedOpps = snapshot.docs.map(doc => ({
        ...doc.data(),
        firebaseId: doc.id
      }));
      loadedOpps.sort((a, b) => b.timestamp - a.timestamp);
      setOpportunities(loadedOpps);
    }, (error) => {
      console.error("Firebase read error (opportunities): ", error);
    });

    const appsRef = collection(db, 'applications');
    const unsubscribeApps = onSnapshot(appsRef, (snapshot) => {
      const loadedApps = snapshot.docs.map(doc => ({
        ...doc.data(),
        id: doc.id
      }));
      setApplications(loadedApps);
    }, (error) => {
      console.error("Firebase read error (applications): ", error);
    });

    return () => {
      unsubscribeReports();
      unsubscribeOpps();
      unsubscribeApps();
    };
  }, []);

useEffect(() => {
  let currentUsers = {};
  let currentVols = {};

  const mergeLists = () => {
    const parsed = Object.keys(currentVols).map(uid => ({
      uid,
      ...currentVols[uid],
      name: currentUsers[uid]?.name || 'Unknown Volunteer'
    }));
    setAllVolunteers([...demoVolunteers, ...parsed]);
  };

  const unsubUsers = onSnapshot(collection(db, 'users'), snap => {
    const usersData = {};
    snap.forEach(doc => { usersData[doc.id] = doc.data() });
    currentUsers = usersData;
    setAllUsers(usersData);
    mergeLists();
  });

  const unsubVols = onSnapshot(collection(db, 'volunteers'), snap => {
    const volsData = {};
    snap.forEach(doc => { volsData[doc.id] = doc.data() });
    currentVols = volsData;
    mergeLists();
  });

  const unsubNgos = onSnapshot(collection(db, 'ngos'), snap => {
    const ngosArray = [];
    snap.forEach(doc => { ngosArray.push({ uid: doc.id, ...doc.data() }) });
    setAllNgos([...demoNgos, ...ngosArray]);
  });

  return () => {
    unsubUsers();
    unsubVols();
    unsubNgos();
  };
}, []);

// ─── Matching weights ────────────────────────────────
const WEIGHTS = { skills: 40, location: 30, availability: 20, urgency: 10 };

// Tokenise a string into lowercase keywords (≥3 chars)
const tokenise = (str) =>
  String(str || '').toLowerCase().split(/[\s,/+]+/).filter(t => t.length >= 3);

// Skills factor (0–40): Jaccard overlap between issue skill tokens and volunteer skill array
const scoreSkills = (issueSkillStr, volSkills) => {
  const issueTokens = new Set(tokenise(issueSkillStr));
  if (issueTokens.size === 0) return { score: 0, detail: 'No skill data' };

  const volTokens = new Set(
    (Array.isArray(volSkills) ? volSkills : [String(volSkills || '')])
      .flatMap(s => tokenise(s))
  );

  const intersection = [...issueTokens].filter(t => volTokens.has(t)).length;
  const union = new Set([...issueTokens, ...volTokens]).size;
  const jaccard = union > 0 ? intersection / union : 0;
  const score = Math.round(jaccard * WEIGHTS.skills);
  const detail = intersection > 0
    ? `Skills match: ${score}%`
    : 'Skills: 0%';
  return { score, detail };
};

// Location factor (0–30): district > city > state > none
const scoreLocation = (issueDistrict, volDistrict, volCity, volState, issueState = 'Madhya Pradesh') => {
  const norm = s => String(s || '').toLowerCase().trim();
  const iDist = norm(issueDistrict);
  const vDist = norm(volDistrict);
  const vCity = norm(volCity);
  const vState = norm(volState);
  const iState = norm(issueState);

  if (iDist && (iDist === vDist || iDist === vCity || vDist.includes(iDist) || iDist.includes(vDist))) {
    return { score: WEIGHTS.location, detail: `Same district: ${WEIGHTS.location}%` };
  }
  if (iState && vState && iState === vState) {
    const s = Math.round(WEIGHTS.location * 0.5);
    return { score: s, detail: `Same state: ${s}%` };
  }
  return { score: 0, detail: 'Location: 0%' };
};

// Availability factor (0–20): overlap between issue time requirements and volunteer slots
const scoreAvailability = (issueDays, issueSlots, volDays, volSlots) => {
  const normalise = arr => (Array.isArray(arr) ? arr : []).map(s => String(s).toLowerCase());

  const iDays = normalise(issueDays);
  const vDays = normalise(volDays);
  const iSlots = normalise(issueSlots);
  const vSlots = normalise(volSlots);

  // If no availability data at all on the issue, award neutral partial score
  if (iDays.length === 0 && iSlots.length === 0) {
    const s = Math.round(WEIGHTS.availability * 0.5);
    return { score: s, detail: `Availability: ${s}% (no issue constraints)` };
  }

  let hits = 0, total = 0;

  if (iDays.length > 0) {
    total += iDays.length;
    hits += iDays.filter(d => vDays.includes(d)).length;
  }
  if (iSlots.length > 0) {
    total += iSlots.length;
    hits += iSlots.filter(s => vSlots.some(vs => vs.includes(s) || s.includes(vs))).length;
  }

  const ratio = total > 0 ? hits / total : 0;
  const score = Math.round(ratio * WEIGHTS.availability);
  return { score, detail: `Availability match: ${score}%` };
};

// Urgency boost (0–10): high-urgency issues reward volunteers with matching district AND skill
const scoreUrgency = (isUrgent, skillScore, locationScore) => {
  if (!isUrgent) return { score: 0, detail: null };
  // Urgency rewards volunteers who already score well on skills + location
  const qualifies = skillScore >= 10 && locationScore >= 15;
  const s = qualifies ? WEIGHTS.urgency : Math.round(WEIGHTS.urgency * 0.4);
  return { score: s, detail: `Urgency boost: +${s}%` };
};

const getSuggestedVolunteers = (issueDistrict, requiredSkillsStr, options = {}) => {
  const {
    issueDays = [],
    issueSlots = [],
    issueState = 'Madhya Pradesh',
    urgent = false,
    topN = 5
  } = options;

  const scored = allVolunteers.map(vol => {
    const { score: skillScore, detail: skillDetail } = scoreSkills(requiredSkillsStr, vol.skills);
    const { score: locScore, detail: locDetail } = scoreLocation(issueDistrict, vol.district, vol.city, vol.state, issueState);
    const { score: availScore, detail: availDetail } = scoreAvailability(issueDays, issueSlots, vol.availableDays, vol.availableTimeSlots);
    const { score: urgencyScore, detail: urgencyDetail } = scoreUrgency(urgent, skillScore, locScore);

    const total = Math.min(100, skillScore + locScore + availScore + urgencyScore);

    const breakdown = [skillDetail, locDetail, availDetail, urgencyDetail]
      .filter(Boolean)
      .join('\n');

    return { ...vol, score: total, breakdown };
  });

  return scored
    .filter(v => v.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, topN);
};

const changeLanguage = (lang) => {
  setLanguage(lang);
  localStorage.setItem('edu_lang', lang);
};

const t = (key) => {
  return translations[language][key] || key;
};

const getText = (text, lang) => {
  if (typeof text === "object" && text !== null) {
    return text[lang] || text.en || "";
  }
  return text || "";
};

const addReportedSchool = async (schoolPayload) => {
  try {
    const reportsRef = collection(db, 'reports');
    await addDoc(reportsRef, schoolPayload);
  } catch (err) {
    console.error("Firebase push error: ", err);
  }
};

const addVolunteerApplication = (application) => {
  setVolunteerApplications(prev => [...prev, { id: Date.now(), ...application }]);
};

const adoptSchool = async (schoolId, ngoName) => {
  console.log("Adopt attempt:", schoolId);

  const targetUpdateObj = {
    date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    text: `${ngoName} has formally adopted this school.`
  };

  const target = reportedSchools.find(
    s => String(s.firebaseId) === String(schoolId) || String(s.id) === String(schoolId)
  );

  if (!target) {
    console.log("Target not found!");
    return;
  }

  try {
    await updateDoc(doc(db, 'reports', target.firebaseId), {
      status: 'NGO Assigned',
      ngo: ngoName,
      updates: [targetUpdateObj, ...(target.updates || [])]
    });
    console.log("Firebase updated");
  } catch (err) {
    console.error("Firebase error:", err);
  }

  setAdoptedSchools(prev => [...prev, { schoolId, ngoName }]);
};

const joinSchool = async (schoolId, volunteerData) => {
  const targetUpdateObj = { date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' }), text: 'A new skilled volunteer just joined this school!' };

  const target = reportedSchools.find(s => s.firebaseId === schoolId);
  if (target) {
    const existingVols = Array.isArray(target.volunteers) ? target.volunteers : new Array(Number(target.volunteers) || 0).fill({});
    try {
      await updateDoc(doc(db, 'reports', schoolId), {
        volunteers: [...existingVols, volunteerData],
        updates: [targetUpdateObj, ...(target.updates || [])]
      });
    } catch (err) {
      console.error(err);
    }
  }
};

const volunteerHelp = async (schoolId, userId) => {
  const targetUpdateObj = { date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' }), text: 'A volunteer has indicated interest in helping with this issue.' };

  const target = reportedSchools.find(s => s.firebaseId === schoolId);
  if (target) {
    try {
      await updateDoc(doc(db, 'reports', schoolId), {
        interestedVolunteers: arrayUnion(userId),
        updates: [targetUpdateObj, ...(target.updates || [])]
      });
    } catch (err) {
      console.error(err);
    }
  }
};

const verifyAndTakeOwnership = async (schoolId, ngoId, ngoName) => {
  const targetUpdateObj = { date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' }), text: `Report formally verified and owned by ${ngoName}.` };

  const target = reportedSchools.find(s => s.firebaseId === schoolId);
  if (target) {
    try {
      await updateDoc(doc(db, 'reports', schoolId), {
        status: 'verified',
        assignedNGO: ngoId,
        ngo: ngoName,
        updates: [targetUpdateObj, ...(target.updates || [])]
      });
    } catch (err) {
      console.error(err);
    }
  }
};

const addOpportunity = async (opportunityPayload) => {
  try {
    const oppsRef = collection(db, 'opportunities');
    await addDoc(oppsRef, {
      ...opportunityPayload,
      applicants: [],
      timestamp: Date.now()
    });
  } catch (err) {
    console.error("Firebase push error (opportunity): ", err);
  }
};

const applyToOpportunity = async (opportunityId, userId) => {
  // Guard: prevent duplicates by checking existing applications
  const alreadyApplied = applications.some(
    a => a.opportunityId === opportunityId && a.userId === userId
  );
  if (alreadyApplied) return;

  try {
    // 1. Write a full application document for persistence & querying
    await addDoc(collection(db, 'applications'), {
      userId,
      opportunityId,
      status: 'applied',
      appliedAt: Date.now()
    });

    // 2. Also union userId into the opportunity doc's applicants array
    //    so NGOs can see applicant count in-line
    await updateDoc(doc(db, 'opportunities', opportunityId), {
      applicants: arrayUnion(userId)
    });
  } catch (err) {
    console.error("Firebase error (applyToOpportunity): ", err);
  }
};

const inviteVolunteerToReport = async (reportId, volunteerId, volunteerName) => {
  try {
    const reportRef = doc(db, 'reports', reportId);
    await updateDoc(reportRef, {
      assignedVolunteers: arrayUnion({ volunteerId, name: volunteerName })
    });
  } catch (err) {
    console.error("Error inviting volunteer:", err);
  }
};

const assignVolunteer = async (opportunityId, applicationId, volunteerId) => {
  try {
    // Mark the application as assigned
    await updateDoc(doc(db, 'applications', applicationId), {
      status: 'assigned',
      assignedAt: Date.now()
    });
    // Record assigned volunteer on the opportunity doc
    await updateDoc(doc(db, 'opportunities', opportunityId), {
      assignedVolunteers: arrayUnion(volunteerId)
    });
  } catch (err) {
    console.error('Firebase error (assignVolunteer):', err);
  }
};

const updateProgress = async (schoolId, newProgress) => {
  // Clamp to valid range
  const clamped = Math.min(100, Math.max(0, Number(newProgress) || 0));

  let newStatus = 'in_progress';
  if (clamped >= 100) newStatus = 'completed';
  else if (clamped === 0) newStatus = 'open';

  const target = reportedSchools.find(s => s.firebaseId === schoolId);
  if (!target) return;

  const updateEntry = {
    date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    text: `NGO updated progress to ${clamped}%.`
  };

  try {
    await updateDoc(doc(db, 'reports', schoolId), {
      progress: clamped,
      status: newStatus,
      updates: [updateEntry, ...(target.updates || [])]
    });
  } catch (err) {
    console.error('Firebase error (updateProgress):', err);
  }
};

return (
  <AppContext.Provider value={{
    reportedSchools,
    allSchools,
    adoptedSchools,
    volunteerApplications,
    opportunities,
    applications,
    allVolunteers,
    allNgos,
    allUsers,
    firebaseError,
    addReportedSchool,
    addVolunteerApplication,
    adoptSchool,
    joinSchool,
    volunteerHelp,
    verifyAndTakeOwnership,
    addOpportunity,
    applyToOpportunity,
    assignVolunteer,
    updateProgress,
    getSuggestedVolunteers,
    inviteVolunteerToReport,
    language,
    changeLanguage,
    t,
    getText,
    calculatePriorityScore
  }}>
    {children}
  </AppContext.Provider>
);
};
