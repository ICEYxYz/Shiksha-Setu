import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { ref as storageRef, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from '../firebase/config';
import { CheckCircle, Upload } from 'lucide-react';

const mpDistricts = ["Bhopal", "Indore", "Jabalpur", "Gwalior", "Ujjain", "Sagar", "Rewa", "Satna"];

const NgoSignup = () => {
  const { loginWithGoogle, currentUser } = useAuth();
  const navigate = useNavigate();
  
  const [formData, setFormData] = useState({
    ngoName: '',
    contactPerson: '',
    phone: '',
    email: '',
    district: '',
    focusArea: 'Education',
    yearsOperation: '1-3 Years',
    website: ''
  });
  
  const [documentFile, setDocumentFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (currentUser) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setFormData(prev => ({
        ...prev,
        email: currentUser.email || prev.email,
        contactPerson: prev.contactPerson || currentUser.displayName || ''
      }));
    }
  }, [currentUser]);

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });
  const handleFileChange = (e) => {
    if (e.target.files[0]) {
      setDocumentFile(e.target.files[0]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    try {
      let activeUser = currentUser;
      
      if (!activeUser) {
        const result = await loginWithGoogle();
        activeUser = result.user;
      }

      setUploading(true);
      let documentUrl = '';

      if (documentFile) {
        const fileRef = storageRef(storage, `ngo_documents/${activeUser.uid}_${documentFile.name}`);
        await uploadBytes(fileRef, documentFile);
        documentUrl = await getDownloadURL(fileRef);
      }

      const ngoDoc = {
        name: formData.ngoName,
        ngoName: formData.ngoName,
        contactPerson: formData.contactPerson,
        phone: formData.phone,
        district: formData.district,
        focusArea: formData.focusArea,
        yearsOperation: formData.yearsOperation,
        website: formData.website,
        documentUrl: documentUrl,
        role: 'ngo',
        updatedAt: serverTimestamp()
      };

      console.log("Saving user profile:", activeUser.uid, ngoDoc);

      await updateDoc(doc(db, 'users', activeUser.uid), ngoDoc);

      console.log("User profile saved successfully");

      setUploading(false);
      setSubmitted(true);
      setTimeout(() => navigate('/dashboard'), 2000);

    } catch (err) {
      console.error(err);
      setUploading(false);
      setErrorMsg('Failed to complete signup. Please try again.');
    }
  };

  return (
    <section className="section" style={{ background: '#fcfcfc', minHeight: 'calc(100vh - 80px)' }}>
      <div className="container" style={{ maxWidth: '600px' }}>
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <h1 className="heading-md">Register as an NGO</h1>
          <p className="text-lead">Partner with us to transform education.</p>
          <div style={{ marginTop: '1rem' }}>
            <Link to="/login" style={{ color: 'var(--primary-text)', fontWeight: '600' }}>Already registered? Login</Link>
          </div>
        </div>

        {submitted ? (
          <div className="card" style={{ textAlign: 'center', padding: '4rem 2rem' }}>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1.5rem' }}>
              <CheckCircle size={64} color="var(--accent-color)" />
            </div>
            <h2 className="heading-md">Registration Successful!</h2>
            <p className="text-lead" style={{ marginBottom: '2rem' }}>
              Your NGO profile has been created. Redirecting...
            </p>
          </div>
        ) : (
          <form className="card" onSubmit={handleSubmit}>
            {!currentUser && (
              <div style={{ marginBottom: '1.5rem', textAlign: 'center' }}>
                <button type="button" onClick={loginWithGoogle} className="btn btn-secondary" style={{ width: '100%', display: 'flex', alignItems: 'center', justifyItems: 'center', gap: '0.5rem', background: 'white', border: '1px solid #e5e7eb', justifyContent: 'center' }}>
                   <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" style={{ width: '24px' }} />
                   Connect with Google to auto-fill
                </button>
                <p style={{ fontSize: '0.8rem', color: '#6b7280', marginTop: '0.5rem' }}>You will need to sign in to submit.</p>
              </div>
            )}

            {errorMsg && (
              <div style={{ padding: '1rem', background: '#fee2e2', color: '#991b1b', borderRadius: '8px', marginBottom: '1.5rem', fontWeight: '500' }}>
                {errorMsg}
              </div>
            )}

            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', fontWeight: '500', marginBottom: '0.5rem' }}>NGO Name *</label>
              <input required name="ngoName" value={formData.ngoName} onChange={handleChange} type="text"
                style={{ width: '100%', padding: '1rem', borderRadius: '8px', border: '1px solid #e5e7eb', fontSize: '1rem', outline: 'none' }} />
            </div>

            <div style={{ marginBottom: '1.5rem', display: 'flex', gap: '1rem' }}>
              <div style={{ flex: 1 }}>
                <label style={{ display: 'block', fontWeight: '500', marginBottom: '0.5rem' }}>Contact Person Name *</label>
                <input required name="contactPerson" value={formData.contactPerson} onChange={handleChange} type="text"
                  style={{ width: '100%', padding: '1rem', borderRadius: '8px', border: '1px solid #e5e7eb', fontSize: '1rem', outline: 'none' }} />
              </div>
              <div style={{ flex: 1 }}>
                <label style={{ display: 'block', fontWeight: '500', marginBottom: '0.5rem' }}>Email *</label>
                <input required name="email" value={formData.email} type="email" disabled={!!currentUser} onChange={handleChange}
                  style={{ width: '100%', padding: '1rem', borderRadius: '8px', border: '1px solid #e5e7eb', fontSize: '1rem', outline: 'none', background: currentUser ? '#f3f4f6' : 'white' }} />
              </div>
            </div>

            <div style={{ marginBottom: '1.5rem', display: 'flex', gap: '1rem' }}>
              <div style={{ flex: 1 }}>
                <label style={{ display: 'block', fontWeight: '500', marginBottom: '0.5rem' }}>Phone Number *</label>
                <input required name="phone" value={formData.phone} onChange={handleChange} type="tel"
                  style={{ width: '100%', padding: '1rem', borderRadius: '8px', border: '1px solid #e5e7eb', fontSize: '1rem', outline: 'none' }} />
              </div>
              <div style={{ flex: 1 }}>
                <label style={{ display: 'block', fontWeight: '500', marginBottom: '0.5rem' }}>District (MP) *</label>
                <select required name="district" value={formData.district} onChange={handleChange}
                  style={{ width: '100%', padding: '1rem', borderRadius: '8px', border: '1px solid #e5e7eb', fontSize: '1rem', outline: 'none', background: 'white' }}>
                  <option value="">Select a district</option>
                  {mpDistricts.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
            </div>

            <div style={{ marginBottom: '1.5rem', display: 'flex', gap: '1rem' }}>
              <div style={{ flex: 1 }}>
                <label style={{ display: 'block', fontWeight: '500', marginBottom: '0.5rem' }}>Focus Area *</label>
                <select required name="focusArea" value={formData.focusArea} onChange={handleChange}
                  style={{ width: '100%', padding: '1rem', borderRadius: '8px', border: '1px solid #e5e7eb', fontSize: '1rem', outline: 'none', background: 'white' }}>
                  <option value="Education">Education</option>
                  <option value="Infrastructure">Infrastructure</option>
                  <option value="Health">Health</option>
                  <option value="Community">Community Development</option>
                </select>
              </div>
              <div style={{ flex: 1 }}>
                <label style={{ display: 'block', fontWeight: '500', marginBottom: '0.5rem' }}>Years of Operation *</label>
                <select required name="yearsOperation" value={formData.yearsOperation} onChange={handleChange}
                  style={{ width: '100%', padding: '1rem', borderRadius: '8px', border: '1px solid #e5e7eb', fontSize: '1rem', outline: 'none', background: 'white' }}>
                  <option value="Less than 1 Year">Less than 1 Year</option>
                  <option value="1-3 Years">1-3 Years</option>
                  <option value="3-5 Years">3-5 Years</option>
                  <option value="5+ Years">5+ Years</option>
                </select>
              </div>
            </div>

            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', fontWeight: '500', marginBottom: '0.5rem' }}>Website/Social Link (Optional)</label>
              <input name="website" value={formData.website} onChange={handleChange} type="url" placeholder="https://"
                style={{ width: '100%', padding: '1rem', borderRadius: '8px', border: '1px solid #e5e7eb', fontSize: '1rem', outline: 'none' }} />
            </div>

            <div style={{ marginBottom: '2rem' }}>
              <label style={{ display: 'block', fontWeight: '500', marginBottom: '0.5rem' }}>Upload Document (Optional)</label>
              <p style={{ fontSize: '0.8rem', color: '#6b7280', marginBottom: '0.5rem' }}>Official certification or registration proof.</p>
              
              <label style={{ 
                border: '2px dashed #e5e7eb', 
                borderRadius: '8px', 
                padding: '2rem', 
                textAlign: 'center',
                cursor: 'pointer',
                background: '#fafafa',
                display: 'block'
              }}>
                <input type="file" onChange={handleFileChange} style={{ display: 'none' }} accept=".pdf,.png,.jpg,.jpeg" />
                <Upload size={24} color="#9ca3af" style={{ margin: '0 auto 0.5rem auto' }} />
                <p style={{ color: '#6b7280', fontSize: '0.9rem' }}>
                  {documentFile ? documentFile.name : "Click to select file"}
                </p>
              </label>
            </div>

            <button type="submit" disabled={uploading} className="btn btn-primary" style={{ width: '100%' }}>
              {uploading ? 'Completing Registration & Uploading...' : 'Complete Registration'}
            </button>
          </form>
        )}
      </div>
    </section>
  );
};

export default NgoSignup;
