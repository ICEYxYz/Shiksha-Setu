export const demoVolunteers = [
  { uid: 'demo-v1', name: 'Rahul Sharma', district: 'Bhopal', skills: ['Teaching', 'Mentoring'], availability: 'Weekends' },
  { uid: 'demo-v2', name: 'Priya Singh', district: 'Indore', skills: ['Tech/Digital', 'General'], availability: 'Flexible' },
  { uid: 'demo-v3', name: 'Amit Kumar', district: 'Jabalpur', skills: ['Arts/Sports', 'Mentoring'], availability: 'Weekdays' },
  { uid: 'demo-v4', name: 'Neha Gupta', district: 'Gwalior', skills: ['Teaching'], availability: 'Flexible' },
  { uid: 'demo-v5', name: 'Vikas Patel', district: 'Sagar', skills: ['Infrastructure', 'General'], availability: 'Weekends' },
  { uid: 'demo-v6', name: 'Anjali Verma', district: 'Bhopal', skills: ['Teaching', 'Arts/Sports'], availability: 'Weekdays' },
  { uid: 'demo-v7', name: 'Sanjay Mishra', district: 'Rewa', skills: ['Mentoring', 'General'], availability: 'Flexible' },
  { uid: 'demo-v8', name: 'Pooja Tiwari', district: 'Satna', skills: ['Teaching', 'Tech/Digital'], availability: 'Weekends' }
];

export const demoNgos = [
  { uid: 'demo-n1', ngoName: 'EduCare Foundation', district: 'Bhopal', focusArea: 'Teaching Support' },
  { uid: 'demo-n2', ngoName: 'Rural Tech Initiative', district: 'Indore', focusArea: 'Tech/Digital Literacy' },
  { uid: 'demo-n3', ngoName: 'Sports for All', district: 'Jabalpur', focusArea: 'Arts/Sports Development' },
  { uid: 'demo-n4', ngoName: 'Vidya Mandir Trust', district: 'Gwalior', focusArea: 'Infrastructure' },
  { uid: 'demo-n5', ngoName: 'Bright Future NGO', district: 'Sagar', focusArea: 'Mentoring & Counselling' },
  { uid: 'demo-n6', ngoName: 'Women Empowerment Cell', district: 'Bhopal', focusArea: 'General Support' },
  { uid: 'demo-n7', ngoName: 'Kaveri Sankalp', district: 'Rewa', focusArea: 'General' }
];

export const demoReports = [
  {
    firebaseId: 'demo-report-1',
    schoolName: { en: "Govt School Sarnagat", hi: "Govt School Sarnagat" },
    village: "Sarnagat",
    district: "Gwalior",
    issue_type: "Teaching",
    description: "Students cannot read basic Hindi or identify colors",
    status: "open",
    timestamp: Date.now() - 100000,
    ai_analysis: {
      severity_score: 85,
      urgency: "Critical",
      estimated_students_at_risk: 120,
      structured_summary: "Severe learning deficit in basic language and cognition.",
      recommended_action: "Immediate foundational literacy program required."
    }
  },
  {
    firebaseId: 'demo-report-2',
    schoolName: { en: "Primary School Dabra", hi: "Primary School Dabra" },
    village: "Dabra",
    district: "Gwalior",
    issue_type: "Infrastructure",
    description: "Broken classrooms and no electricity",
    status: "open",
    timestamp: Date.now() - 200000,
    ai_analysis: {
      severity_score: 70,
      urgency: "High",
      estimated_students_at_risk: 80,
      structured_summary: "Classrooms are unsafe and lack basic utilities.",
      recommended_action: "Urgent infrastructure repair and electrification."
    }
  },
  {
    firebaseId: 'demo-report-3',
    schoolName: { en: "Village School Morar", hi: "Village School Morar" },
    village: "Morar",
    district: "Gwalior",
    issue_type: "Digital",
    description: "No access to computers or digital learning",
    status: "open",
    timestamp: Date.now() - 300000,
    ai_analysis: {
      severity_score: 45,
      urgency: "Medium",
      estimated_students_at_risk: 60,
      structured_summary: "Lack of digital infrastructure hindering modern education.",
      recommended_action: "Provide basic computing resources."
    }
  }
];
