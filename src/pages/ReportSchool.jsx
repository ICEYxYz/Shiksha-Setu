import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle, Upload, Mic, MicOff } from 'lucide-react';
import { useAppContext } from '../context/AppContext';

const ReportSchool = () => {
  const { addReportedSchool, t, language } = useAppContext();
  const navigate = useNavigate();
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState(null);
  const [followUpQuestions, setFollowUpQuestions] = useState([]);
  const [answers, setAnswers] = useState([]);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [detectedCategory, setDetectedCategory] = useState('');
  const [formData, setFormData] = useState({
    reporterName: localStorage.getItem('edu_user_name') || '',
    phone: '',
    name: '',
    village: '',
    city: '',
    district: '',
    state: 'Madhya Pradesh',
    issueType: '',
    description: ''
  });

  const categoryQuestions = {
    teaching: [
      "How would you rate the availability of teachers? (1-10)",
      "How would you rate the quality of teaching? (1-10)",
      "How would you rate students' understanding? (1-10)"
    ],
    infrastructure: [
      "What is the condition of the classrooms? (1-10)",
      "How would you rate the condition of the toilets? (1-10)",
      "How reliable is the electricity/water supply? (1-10)"
    ],
    environment: [
      "How would you rate the cleanliness? (1-10)",
      "How safe is the school environment? (1-10)",
      "How is the overall atmosphere? (1-10)"
    ],
    general: [
      "How would you rate the overall condition? (1-10)",
      "How well is the situation being managed currently? (1-10)"
    ]
  };

  const detectCategory = (desc) => {
    const lowerDesc = desc.toLowerCase();
    if (/(teacher|teach|study|student|learn|class|book)/.test(lowerDesc)) return 'teaching';
    if (/(toilet|water|electricity|building|roof|wall|desk|infrastructure)/.test(lowerDesc)) return 'infrastructure';
    if (/(clean|dirty|safe|atmosphere|environment|garbage|pollution)/.test(lowerDesc)) return 'environment';
    return 'general';
  };

  const handleAnalyzeClick = () => {
    const cat = detectCategory(formData.description);
    setDetectedCategory(cat);
    setFollowUpQuestions(categoryQuestions[cat]);
    setAnswers(new Array(categoryQuestions[cat].length).fill(''));
    setAiAnalysis(null);
  };

  useEffect(() => {
    if (followUpQuestions.length > 0 && answers.every(a => a !== '')) {
      const validAnswers = answers.map(Number).filter(n => !isNaN(n));
      if (validAnswers.length > 0) {
        const avg = validAnswers.reduce((a, b) => a + b, 0) / validAnswers.length;
        const severityScore = Math.max(0, Math.min(10, Math.round(10 - avg)));
        
        let urgency = 'Low';
        if (severityScore >= 7) urgency = 'High';
        else if (severityScore >= 4) urgency = 'Medium';
        
        let summary = '';
        if (detectedCategory === 'teaching') summary = 'Issues reported with teaching staff and academic quality.';
        else if (detectedCategory === 'infrastructure') summary = 'Physical infrastructure and facilities require attention.';
        else if (detectedCategory === 'environment') summary = 'School environment, safety, or cleanliness concerns reported.';
        else summary = 'General school operational issues reported.';

        setAiAnalysis({
          severity_score: severityScore * 10,
          urgency,
          structured_summary: summary,
          recommended_action: urgency === 'High' ? 'Immediate intervention required.' : urgency === 'Medium' ? 'Review and plan improvements.' : 'Monitor the situation.',
          issue_category: detectedCategory
        });
      }
    } else {
      setAiAnalysis(null);
    }
  }, [answers, followUpQuestions, detectedCategory]);

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const toggleListening = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert(language === 'hi' ? "आपका ब्राउज़र स्पीच सपोर्ट नहीं करता है।" : "Your browser does not support Speech Recognition.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = language === 'hi' ? 'hi-IN' : 'en-US';
    recognition.interimResults = false;

    recognition.onstart = () => setIsListening(true);
    
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setFormData(prev => ({
        ...prev,
        description: prev.description ? prev.description + ' ' + transcript : transcript
      }));
    };

    recognition.onend = () => setIsListening(false);
    recognition.onerror = () => setIsListening(false);

    recognition.start();
  };

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = (e) => {
    e.preventDefault();
    setErrorMsg('');

    const trimmedName = formData.name.trim();

    if (!trimmedName && !formData.village) {
      setErrorMsg(language === 'hi' 
        ? 'कृपया स्कूल का नाम या कम से कम गाँव प्रदान करें।' 
        : 'Please provide either a school name or village location.');
      return;
    }

    let finalNameEn = trimmedName;
    let finalNameHi = trimmedName;

    if (!trimmedName && formData.village) {
      finalNameEn = `Unnamed School - ${formData.village}`;
      finalNameHi = `अनाम स्कूल - ${formData.village}`;
    }

    localStorage.setItem('edu_user_name', formData.reporterName);
    
    const computedLocation = `${formData.village}, ${formData.district}`;

    const newSchool = {
      // Backwards-compatible legacy fields
      schoolName: { 
        en: finalNameEn, 
        hi: finalNameHi 
      },
      location: {
        en: computedLocation,
        hi: computedLocation
      },
      issue: formData.description,
      reportedBy: formData.reporterName,
      timestamp: Date.now(),
      
      // Structured fields
      village: formData.village,
      city: formData.city,
      district: formData.district,
      state: formData.state,
      issue_type: formData.issueType || aiAnalysis?.issue_category || 'General',
      description: formData.description,
      reporterName: formData.reporterName,
      reporterPhone: formData.phone,
      createdAt: Date.now(),
      status: 'open',
      assignedNGO: null,
      ngo: null,
      interestedVolunteers: [],
      
      ai_analysis: aiAnalysis || null,
      assessment_answers: followUpQuestions.length > 0 ? followUpQuestions.map((q, idx) => ({
        question: q.question || q,
        answer: answers[idx] || ""
      })) : []
    };

    addReportedSchool(newSchool);
    setSubmitted(true);
    
    setTimeout(() => {
      navigate('/dashboard');
    }, 2000);
  };

  return (
    <section className="section" style={{ background: '#fcfcfc', minHeight: 'calc(100vh - 80px)' }}>
      <div className="container" style={{ maxWidth: '600px' }}>
        <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
          <h1 className="heading-md">Assessment Submission</h1>
          <p className="text-lead">{t('report_sub')}</p>
        </div>

        {submitted ? (
          <div className="card" style={{ textAlign: 'center', padding: '4rem 2rem' }}>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1.5rem' }}>
              <CheckCircle size={64} color="var(--accent-color)" />
            </div>
            <h2 className="heading-md">{t('report_success_title')}</h2>
            <p className="text-lead" style={{ marginBottom: '2rem' }}>
              {t('report_success_sub')}
            </p>
          </div>
        ) : (
          <form className="card" onSubmit={handleSubmit}>
            {errorMsg && (
              <div style={{ padding: '1rem', background: '#fee2e2', color: '#991b1b', borderRadius: '8px', marginBottom: '1.5rem', fontWeight: '500' }}>
                {errorMsg}
              </div>
            )}
            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', fontWeight: '500', marginBottom: '0.5rem' }}>{t('report_label_name')}</label>
              <input 
                required 
                name="reporterName"
                value={formData.reporterName}
                onChange={handleChange}
                type="text" 
                placeholder={t('report_placeholder_name')}
                style={{ width: '100%', padding: '1rem', borderRadius: '8px', border: '1px solid #e5e7eb', fontSize: '1rem', outline: 'none' }}
              />
            </div>
            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', fontWeight: '500', marginBottom: '0.5rem' }}>
                {language === 'hi' ? 'फ़ोन नंबर *' : 'Phone Number *'}
              </label>
              <input 
                required 
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                type="tel" 
                placeholder="e.g. 9876543210"
                style={{ width: '100%', padding: '1rem', borderRadius: '8px', border: '1px solid #e5e7eb', fontSize: '1rem', outline: 'none' }}
              />
            </div>
            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', fontWeight: '500', marginBottom: '0.5rem' }}>
                {t('report_label_sname')} <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <input 
                name="name"
                value={formData.name}
                onChange={handleChange}
                type="text" 
                placeholder={t('report_placeholder_sname')}
                style={{ width: '100%', padding: '1rem', borderRadius: '8px', border: '1px solid #e5e7eb', fontSize: '1rem', outline: 'none' }}
              />
              <p style={{ fontSize: '0.8rem', color: 'var(--text-light)', marginTop: '6px' }}>
                {language === 'hi' ? 'यदि नाम ज्ञात नहीं है, तो कृपया नीचे स्थान अवश्य दें।' : 'Provide a school name, or at least a location to help us identify it.'}
              </p>
            </div>
            {/* Structured Location Fields */}
            <div style={{ marginBottom: '1.5rem', display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
              <div style={{ flex: '1 1 45%' }}>
                <label style={{ display: 'block', fontWeight: '500', marginBottom: '0.5rem' }}>
                  {language === 'hi' ? 'गाँव *' : 'Village *'}
                </label>
                <input 
                  required 
                  name="village"
                  value={formData.village}
                  onChange={handleChange}
                  type="text" 
                  placeholder={language === 'hi' ? 'गाँव का नाम' : 'Village Name'}
                  style={{ width: '100%', padding: '1rem', borderRadius: '8px', border: '1px solid #e5e7eb', fontSize: '1rem', outline: 'none' }}
                />
              </div>
              <div style={{ flex: '1 1 45%' }}>
                <label style={{ display: 'block', fontWeight: '500', marginBottom: '0.5rem' }}>
                  {language === 'hi' ? 'शहर/कस्बा' : 'City/Town'}
                </label>
                <input 
                  name="city"
                  value={formData.city}
                  onChange={handleChange}
                  type="text" 
                  placeholder={language === 'hi' ? 'वैकल्पिक' : 'Optional'}
                  style={{ width: '100%', padding: '1rem', borderRadius: '8px', border: '1px solid #e5e7eb', fontSize: '1rem', outline: 'none' }}
                />
              </div>
            </div>

            <div style={{ marginBottom: '1.5rem', display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
              <div style={{ flex: '1 1 45%' }}>
                <label style={{ display: 'block', fontWeight: '500', marginBottom: '0.5rem' }}>
                  {language === 'hi' ? 'ज़िला *' : 'District *'}
                </label>
                <select
                  required
                  name="district"
                  value={formData.district}
                  onChange={handleChange}
                  style={{ width: '100%', padding: '1rem', borderRadius: '8px', border: '1px solid #e5e7eb', fontSize: '1rem', outline: 'none', background: 'white' }}
                >
                  <option value="">{language === 'hi' ? 'ज़िला चुनें' : 'Select a district'}</option>
                  {["Bhopal", "Indore", "Jabalpur", "Gwalior", "Ujjain", "Sagar", "Rewa", "Satna"].map(d => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
              <div style={{ flex: '1 1 45%' }}>
                <label style={{ display: 'block', fontWeight: '500', marginBottom: '0.5rem' }}>
                  {language === 'hi' ? 'राज्य' : 'State'}
                </label>
                <input 
                  readOnly
                  name="state"
                  value={formData.state}
                  type="text" 
                  style={{ width: '100%', padding: '1rem', borderRadius: '8px', border: '1px solid #e5e7eb', fontSize: '1rem', outline: 'none', background: '#f9fafb', color: '#6b7280' }}
                />
              </div>
            </div>
            {/* Issue Type */}
            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', fontWeight: '500', marginBottom: '0.5rem' }}>
                {language === 'hi' ? 'समस्या का प्रकार (वैकल्पिक)' : 'Issue Type (Optional)'}
              </label>
              <select
                name="issueType"
                value={formData.issueType}
                onChange={handleChange}
                style={{ width: '100%', padding: '1rem', borderRadius: '8px', border: '1px solid #e5e7eb', fontSize: '1rem', outline: 'none', background: 'white' }}
              >
                <option value="">{language === 'hi' ? 'प्रकार चुनें' : 'Select issue type'}</option>
                <option value="Teaching">Teaching / Academics</option>
                <option value="Infrastructure">Infrastructure / Facilities</option>
                <option value="Tech/Digital">Tech / Digital Literacy</option>
                <option value="Mentoring">Mentoring / Counselling</option>
                <option value="Arts/Sports">Arts / Sports</option>
                <option value="General">General / Other</option>
              </select>
            </div>

            {/* Description */}
            <div style={{ marginBottom: '1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                <label style={{ fontWeight: '500' }}>{t('report_label_desc')}</label>
                <button 
                  type="button" 
                  onClick={toggleListening}
                  style={{ 
                    background: isListening ? '#fee2e2' : '#f3f4f6', 
                    border: 'none', 
                    borderRadius: '50%', 
                    width: '36px', 
                    height: '36px', 
                    display: 'flex', 
                    alignItems: 'center', 
                    justifyContent: 'center',
                    cursor: 'pointer',
                    color: isListening ? '#ef4444' : '#4b5563',
                    transition: 'all 0.2s'
                  }}
                  title={isListening ? "Listening..." : "Click to speak"}
                >
                  {isListening ? <MicOff size={18} /> : <Mic size={18} />}
                </button>
              </div>
              <textarea 
                required 
                name="description"
                value={formData.description}
                onChange={handleChange}
                rows={4}
                placeholder={isListening ? (language === 'hi' ? 'सुन रहा है...' : 'Listening...') : t('report_placeholder_desc')}
                style={{ width: '100%', padding: '1rem', borderRadius: '8px', border: '1px solid #e5e7eb', fontSize: '1rem', outline: 'none', resize: 'vertical' }}
              />
            </div>

            <div style={{ marginBottom: '2rem' }}>
              <label style={{ display: 'block', fontWeight: '500', marginBottom: '0.5rem' }}>{t('report_label_img')}</label>
              <div style={{ 
                border: '2px dashed #e5e7eb', 
                borderRadius: '8px', 
                padding: '2rem', 
                textAlign: 'center',
                cursor: 'pointer',
                background: '#fafafa',
                position: 'relative'
              }}>
                <input 
                  type="file" 
                  accept="image/*" 
                  onChange={handleImageChange}
                  style={{
                    position: 'absolute',
                    top: 0, left: 0, width: '100%', height: '100%',
                    opacity: 0, cursor: 'pointer', zIndex: 10
                  }}
                />
                {imagePreview ? (
                  <img src={imagePreview} alt="Preview" style={{ maxHeight: '150px', borderRadius: '8px', margin: '0 auto' }} />
                ) : (
                  <>
                    <Upload size={24} color="#9ca3af" style={{ margin: '0 auto 0.5rem auto' }} />
                    <p style={{ color: '#6b7280', fontSize: '0.9rem' }}>{t('report_img_text')}</p>
                  </>
                )}
              </div>
            </div>

            <div style={{ marginBottom: '1.5rem' }}>
              <button 
                type="button" 
                onClick={handleAnalyzeClick} 
                disabled={!formData.description}
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  borderRadius: '8px',
                  border: '1px solid #1f2937',
                  background: 'white',
                  color: '#1f2937',
                  fontWeight: '600',
                  cursor: !formData.description ? 'not-allowed' : 'pointer',
                  opacity: !formData.description ? 0.7 : 1,
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}
              >
                Generate Assessment Questionnaire
              </button>
            </div>

            {aiAnalysis && (
              <div style={{
                marginBottom: '2rem',
                padding: '1.5rem',
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: '8px'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                  <span style={{ fontWeight: '600', color: '#16a34a', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    ✅ Assessment Results
                  </span>
                  <span style={{
                    padding: '0.25rem 0.75rem',
                    borderRadius: '999px',
                    fontSize: '0.875rem',
                    fontWeight: '600',
                    background: aiAnalysis.urgency === 'Critical' ? '#fee2e2' : 
                                aiAnalysis.urgency === 'High' ? '#ffedd5' :
                                aiAnalysis.urgency === 'Medium' ? '#fef9c3' : '#dcfce7',
                    color: aiAnalysis.urgency === 'Critical' ? '#991b1b' : 
                           aiAnalysis.urgency === 'High' ? '#c2410c' :
                           aiAnalysis.urgency === 'Medium' ? '#854d0e' : '#166534'
                  }}>
                    {aiAnalysis.urgency} Urgency
                  </span>
                </div>
                
                <div style={{ marginBottom: '1rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem', marginBottom: '0.25rem', color: '#4b5563' }}>
                    <span>Severity Score</span>
                    <span>{aiAnalysis.severity_score}/100</span>
                  </div>
                  <div style={{ width: '100%', height: '8px', background: '#e5e7eb', borderRadius: '4px', overflow: 'hidden' }}>
                    <div style={{ 
                      height: '100%', 
                      width: `${aiAnalysis.severity_score}%`,
                      background: aiAnalysis.severity_score > 75 ? '#ef4444' : 
                                  aiAnalysis.severity_score > 50 ? '#f97316' : 
                                  aiAnalysis.severity_score > 25 ? '#eab308' : '#22c55e'
                    }} />
                  </div>
                </div>

                <div style={{ marginBottom: '0.75rem' }}>
                  <strong style={{ display: 'block', marginBottom: '0.25rem', color: '#1f2937' }}>Summary</strong>
                  <p style={{ margin: 0, color: '#4b5563', fontSize: '0.95rem' }}>{aiAnalysis.structured_summary}</p>
                </div>

                <div>
                  <strong style={{ display: 'block', marginBottom: '0.25rem', color: '#1f2937' }}>Recommended Action</strong>
                  <p style={{ margin: 0, color: '#6b7280', fontStyle: 'italic', fontSize: '0.95rem' }}>{aiAnalysis.recommended_action}</p>
                </div>
              </div>
            )}

            {followUpQuestions.length > 0 && (
              <div style={{ 
                marginBottom: '2rem', padding: '1.5rem', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px',
                transition: 'opacity 0.5s ease-in-out', opacity: 1 
              }}>
                <h3 style={{ fontSize: '1.125rem', fontWeight: '600', marginBottom: '0.25rem', color: '#1f2937' }}>📋 Help us assess the severity</h3>
                <p style={{ color: '#6b7280', fontSize: '0.875rem', marginBottom: '1.5rem' }}>Please rate the following on a scale of 1-10</p>
                
                {followUpQuestions.map((q, idx) => (
                  <div key={idx} style={{ marginBottom: '1.5rem' }}>
                    <label style={{ display: 'block', fontWeight: '600', marginBottom: '0.5rem', color: '#374151' }}>{q}</label>
                    <input 
                      type="number"
                      min="1"
                      max="10"
                      value={answers[idx] || ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val === '' || (Number(val) >= 1 && Number(val) <= 10)) {
                          const newAnswers = [...answers];
                          newAnswers[idx] = val;
                          setAnswers(newAnswers);
                        }
                      }}
                      style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid #e5e7eb', fontSize: '0.95rem', outline: 'none' }}
                      placeholder="Rate 1 to 10"
                    />
                  </div>
                ))}
              </div>
            )}

            <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
              {t('report_btn_submit')}
            </button>
          </form>
        )}
      </div>
    </section>
  );
};

export default ReportSchool;
