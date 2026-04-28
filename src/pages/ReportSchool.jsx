import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle, Upload, Mic, MicOff } from 'lucide-react';
import { useAppContext } from '../context/AppContext';

const ReportSchool = () => {
  const { addReportedSchool, t, language } = useAppContext();
  const navigate = useNavigate();
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState(null);
  const [followUpQuestions, setFollowUpQuestions] = useState([]);
  const [answers, setAnswers] = useState([]);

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

  // eslint-disable-next-line no-unused-vars
  const generateQuestionnaire = async (_analysis) => {
    try {
      const API_KEY = import.meta.env.VITE_GEMINI_API_KEY;
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${API_KEY}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{
              parts: [{
                text: `Generate 3-5 short assessment questions to evaluate severity of this issue.
Use multiple choice style where possible.
Return ONLY JSON array.

USER:
Issue: ${formData.description}
Type: ${formData.issueType}

Example output:
[
{"question": "How many students are affected?", "type": "number"},
{"question": "How many teachers are available?", "type": "dropdown", "options": ["None","1-2","3+"]}
]`
              }]
            }],
            generationConfig: {
              temperature: 0.3,
              maxOutputTokens: 300
            }
          })
        }
      );

      const data = await response.json();
      console.log("Gemini raw response (questionnaire):", data);
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
      if (!text) {
        console.error("AI parse failed (empty text)");
        return;
      }
      
      const cleaned = text.replace(/```json|```/g, "").trim();
      const questions = JSON.parse(cleaned);
      setFollowUpQuestions(questions);
      setAnswers(new Array(questions.length).fill(""));

    } catch (error) {
      console.error("Questionnaire generation failed:", error);
    }
  };

  const analyzeWithAI = async () => {
    setIsAnalyzing(true);
    
    try {
      const API_KEY = import.meta.env.VITE_GEMINI_API_KEY;
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${API_KEY}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            contents: [{
              parts: [{
                text: `You are an expert in rural education assessment.
Return ONLY valid JSON. No text outside JSON.

{
"severity_score": number (0-100),
"urgency": "Low" | "Medium" | "High" | "Critical",
"structured_summary": "string",
"recommended_action": "string",
"estimated_students_at_risk": number
}

Report details:
Village: ${formData.village}
District: ${formData.district}
Description: ${formData.description}`
              }]
            }],
            generationConfig: {
              temperature: 0.1,
              maxOutputTokens: 500
            }
          })
        }
      );

      if (!response.ok) {
        console.error("API ERROR:", response.status);
        throw new Error("Gemini API failed");
      }

      let analysis;

      try {
        const data = await response.json();
        console.log("FULL GEMINI RESPONSE:", data);

        const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;

        if (!rawText) {
          throw new Error("Empty AI response");
        }

        console.log("RAW AI TEXT:", rawText);

        const cleaned = rawText
          .replace(/`json/g, "")
          .replace(/`/g, "")
          .trim();

        const start = cleaned.indexOf("{");
        const end = cleaned.lastIndexOf("}");

        if (start === -1 || end === -1) {
          throw new Error("No JSON found in response");
        }

        const jsonString = cleaned.slice(start, end + 1);
        analysis = JSON.parse(jsonString);

      } catch (parseErr) {
        console.error("AI parsing failed:", parseErr);
        // Parsing failed — do NOT silently fall back to fixed scores
        setIsAnalyzing(false);
        return;
      }

      setAiAnalysis(analysis);
      generateQuestionnaire(analysis);

    } catch (error) {
      console.error("Gemini analysis failed:", error);
      // ONLY trigger fallback IF the network/API call itself fails
      setAiAnalysis({
        severity_score: 55,
        urgency: "Medium",
        structured_summary: formData.description || "Issue reported",
        recommended_action: "Manual review required",
        estimated_students_at_risk: 10,
        issue_category: formData.issueType || "General"
      });
    } finally {
      setIsAnalyzing(false);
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
                background: '#fafafa'
              }}>
                <Upload size={24} color="#9ca3af" style={{ margin: '0 auto 0.5rem auto' }} />
                <p style={{ color: '#6b7280', fontSize: '0.9rem' }}>{t('report_img_text')}</p>
              </div>
            </div>

            <div style={{ marginBottom: '1.5rem' }}>
              <button 
                type="button" 
                onClick={analyzeWithAI} 
                disabled={isAnalyzing || !formData.description}
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  borderRadius: '8px',
                  border: '1px solid #1f2937',
                  background: 'white',
                  color: '#1f2937',
                  fontWeight: '600',
                  cursor: (isAnalyzing || !formData.description) ? 'not-allowed' : 'pointer',
                  opacity: (isAnalyzing || !formData.description) ? 0.7 : 1,
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}
              >
                {isAnalyzing ? "Analyzing ground situation..." : "Analyze with AI"}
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
                    ✅ AI Analysis Complete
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
              <div style={{ marginBottom: '2rem', padding: '1.5rem', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
                <h3 style={{ fontSize: '1.125rem', fontWeight: '600', marginBottom: '0.25rem', color: '#1f2937' }}>📋 Help us understand better</h3>
                <p style={{ color: '#6b7280', fontSize: '0.875rem', marginBottom: '1.5rem' }}>AI generated these questions based on your report</p>
                
                {followUpQuestions.map((q, idx) => (
                  <div key={idx} style={{ marginBottom: '1.5rem' }}>
                    <label style={{ display: 'block', fontWeight: '600', marginBottom: '0.5rem', color: '#374151' }}>{q.question || q}</label>
                    {q.type === 'dropdown' && q.options ? (
                      <select
                        value={answers[idx] || ''}
                        onChange={(e) => {
                          const newAnswers = [...answers];
                          newAnswers[idx] = e.target.value;
                          setAnswers(newAnswers);
                        }}
                        style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid #e5e7eb', fontSize: '0.95rem', outline: 'none', background: 'white' }}
                      >
                        <option value="">Select an option</option>
                        {q.options.map(opt => (
                          <option key={opt} value={opt}>{opt}</option>
                        ))}
                      </select>
                    ) : q.type === 'number' ? (
                      <input 
                        type="number"
                        value={answers[idx] || ''}
                        onChange={(e) => {
                          const newAnswers = [...answers];
                          newAnswers[idx] = e.target.value;
                          setAnswers(newAnswers);
                        }}
                        style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid #e5e7eb', fontSize: '0.95rem', outline: 'none' }}
                        placeholder="Number"
                      />
                    ) : (
                      <textarea 
                        rows={2}
                        value={answers[idx] || ''}
                        onChange={(e) => {
                          const newAnswers = [...answers];
                          newAnswers[idx] = e.target.value;
                          setAnswers(newAnswers);
                        }}
                        style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid #e5e7eb', fontSize: '0.95rem', outline: 'none', resize: 'vertical' }}
                        placeholder="Your answer (optional)"
                      />
                    )}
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
