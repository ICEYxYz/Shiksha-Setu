import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { User, Building2 } from 'lucide-react';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from "firebase/auth";
import { doc, setDoc } from "firebase/firestore";
import { auth, db } from '../firebase/config';

const Login = () => {
  const { loginWithGoogle, userRole, currentUser } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [needsRoleSelection, setNeedsRoleSelection] = useState(false);
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignup, setIsSignup] = useState(false);
  const [role, setRole] = useState(''); // mandatory
  const [location, setLocation] = useState('');

  // NGO Fields
  const [organizationName, setOrganizationName] = useState('');
  const [ngoType, setNgoType] = useState('');
  const [workingDuration, setWorkingDuration] = useState('');
  const [areaOfOperation, setAreaOfOperation] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [phone, setPhone] = useState('');
  const [description, setDescription] = useState('');

  // Volunteer Fields
  const [fullName, setFullName] = useState('');
  const [education, setEducation] = useState('');
  const [skills, setSkills] = useState(''); // Comma-separated
  const [workType, setWorkType] = useState('');
  const [availability, setAvailability] = useState('');
  const [timeAvailability, setTimeAvailability] = useState('');

  const handleGoogleLogin = async () => {
    try {
      await loginWithGoogle();
    } catch (err) {
      console.error(err);
      setError('Failed to login with Google.');
    }
  };

  const handleEmailLogin = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const userCred = await signInWithEmailAndPassword(auth, email, password);
      console.log("Logged in:", userCred.user);
    } catch (err) {
      console.error("Login failed:", err);
      setError('Failed to login with Email. Please check your credentials.');
    }
  };

  const handleEmailSignup = async (e) => {
    e.preventDefault();
    setError('');
    
    if (!role) {
      setError('Please select a role (NGO or Volunteer).');
      return;
    }

    try {
      const userCred = await createUserWithEmailAndPassword(auth, email, password);
      
      const skillsArray = skills.split(',').map(s => s.trim()).filter(Boolean);

      await setDoc(doc(db, "users", userCred.user.uid), {
        role: role,
        name: role === "ngo" ? organizationName : fullName,
        email: email,
        location: location || "",

        // NGO fields
        ngo_type: role === "ngo" ? ngoType : "",
        contact_person: role === "ngo" ? contactPerson : "",
        phone: role === "ngo" ? phone : "",
        org_description: role === "ngo" ? description : "",
        working_duration: role === "ngo" ? workingDuration : "",
        area_of_operation: role === "ngo" ? areaOfOperation : "",

        // Volunteer fields
        skills: role === "volunteer" ? skillsArray : [],
        availability: role === "volunteer" ? availability : "",
        preferred_work: role === "volunteer" ? workType : "",
        education: role === "volunteer" ? education : "",
        time_availability: role === "volunteer" ? timeAvailability : "",

        credibility_points: 0,
        issues_resolved: 0,
        students_impacted: 0,

        created_at: new Date()
      });

      // Also persist to legacy collections for robustness if needed by other components
      if (role === 'volunteer') {
        await setDoc(doc(db, 'volunteers', userCred.user.uid), {
          uid: userCred.user.uid,
          name: fullName,
          email: email,
          city: location,
          primarySkill: skillsArray[0] || ''
        });
      } else if (role === 'ngo') {
        await setDoc(doc(db, 'ngos', userCred.user.uid), {
          uid: userCred.user.uid,
          name: organizationName,
          email: email,
          city: location,
          orgType: ngoType
        });
      }

    } catch (err) {
      console.error("Signup failed:", err);
      setError('Failed to create account.');
    }
  };

  React.useEffect(() => {
    if (currentUser) {
      setTimeout(() => {
        if (userRole) {
          navigate('/dashboard'); 
        } else {
          setNeedsRoleSelection(true);
        }
      }, 1000);
    }
  }, [currentUser, userRole, navigate]);

  return (
    <section className="section" style={{ background: '#fcfcfc', minHeight: 'calc(100vh - 80px)', display: 'flex', alignItems: 'center', padding: '2rem 0' }}>
      <div className="container" style={{ maxWidth: '500px' }}>
        <div className="card" style={{ textAlign: 'center', padding: '3rem 2rem' }}>

          {needsRoleSelection ? (
            <>
              <h2 className="heading-md" style={{ marginBottom: '1rem' }}>Welcome!</h2>
              <p style={{ color: 'black', marginBottom: '2rem' }}>
                We couldn't find an existing profile. Please select how you'd like to join us to complete your registration:
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                <button onClick={() => navigate('/volunteer-signup')} className="btn btn-primary" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '1rem', padding: '1rem', fontSize: '1.15rem', fontWeight: 'bold' }}>
                  <User size={24} /> Complete Volunteer Profile
                </button>
                <button onClick={() => navigate('/ngo-signup')} className="btn btn-secondary" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '1rem', padding: '1rem', fontSize: '1.15rem', fontWeight: 'bold' }}>
                  <Building2 size={24} /> Complete NGO Profile
                </button>
              </div>
            </>
          ) : (
            <>
              <h1 className="heading-md" style={{ marginBottom: '1rem' }}>{isSignup ? 'Create Account' : 'Login'}</h1>
              <p style={{ color: 'black', marginBottom: '2rem' }}>
                {isSignup ? 'Join the Shiksha Setu platform.' : 'Sign in to your Shiksha Setu account.'}
              </p>

              {error && <p style={{ color: '#ef4444', marginBottom: '1rem' }}>{error}</p>}

              <form onSubmit={isSignup ? handleEmailSignup : handleEmailLogin} style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '1.5rem', textAlign: 'left' }}>
                
                {isSignup && (
                  <div style={{ display: 'flex', gap: '1rem', marginBottom: '0.5rem' }}>
                    <label style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', background: role === 'volunteer' ? '#dbeafe' : '#f3f4f6', padding: '0.75rem', borderRadius: '6px', border: role === 'volunteer' ? '1px solid #3b82f6' : '1px solid transparent' }}>
                      <input type="radio" name="role" value="volunteer" checked={role === 'volunteer'} onChange={() => setRole('volunteer')} />
                      Volunteer
                    </label>
                    <label style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', background: role === 'ngo' ? '#fef3c7' : '#f3f4f6', padding: '0.75rem', borderRadius: '6px', border: role === 'ngo' ? '1px solid #f59e0b' : '1px solid transparent' }}>
                      <input type="radio" name="role" value="ngo" checked={role === 'ngo'} onChange={() => setRole('ngo')} />
                      NGO
                    </label>
                  </div>
                )}

                {isSignup && role === 'ngo' && (
                  <>
                    <input type="text" placeholder="Organization Name" value={organizationName} onChange={(e) => setOrganizationName(e.target.value)} required style={{ padding: '0.75rem', borderRadius: '6px', border: '1px solid #d1d5db', width: '100%' }} />
                    <select value={ngoType} onChange={(e) => setNgoType(e.target.value)} required style={{ padding: '0.75rem', borderRadius: '6px', border: '1px solid #d1d5db', width: '100%' }}>
                      <option value="">Select NGO Type</option>
                      <option value="Education">Education</option>
                      <option value="Health">Health</option>
                      <option value="Infrastructure">Infrastructure</option>
                      <option value="Multi-sector">Multi-sector</option>
                      <option value="Other">Other</option>
                    </select>
                    <select value={workingDuration} onChange={(e) => setWorkingDuration(e.target.value)} required style={{ padding: '0.75rem', borderRadius: '6px', border: '1px solid #d1d5db', width: '100%' }}>
                      <option value="">How long has the NGO been working?</option>
                      <option value="0-2 years">0-2 years</option>
                      <option value="3-5 years">3-5 years</option>
                      <option value="5+ years">5+ years</option>
                    </select>
                    <input type="text" placeholder="Area of Operation (e.g. Gwalior, rural MP)" value={areaOfOperation} onChange={(e) => setAreaOfOperation(e.target.value)} required style={{ padding: '0.75rem', borderRadius: '6px', border: '1px solid #d1d5db', width: '100%' }} />
                    <input type="text" placeholder="Contact Person Name" value={contactPerson} onChange={(e) => setContactPerson(e.target.value)} required style={{ padding: '0.75rem', borderRadius: '6px', border: '1px solid #d1d5db', width: '100%' }} />
                    <input type="tel" placeholder="Contact Phone Number" value={phone} onChange={(e) => setPhone(e.target.value)} required style={{ padding: '0.75rem', borderRadius: '6px', border: '1px solid #d1d5db', width: '100%' }} />
                    <textarea placeholder="Description of Work (Optional)" value={description} onChange={(e) => setDescription(e.target.value)} style={{ padding: '0.75rem', borderRadius: '6px', border: '1px solid #d1d5db', width: '100%', resize: 'vertical' }} rows="3"></textarea>
                    
                    <div style={{ padding: '0.5rem 0' }}>
                      <label style={{ fontSize: '0.85rem', color: '#4b5563', marginBottom: '0.25rem', display: 'block' }}>Required Document (Optional for now)</label>
                      <input type="file" style={{ fontSize: '0.85rem' }} />
                    </div>
                  </>
                )}

                {isSignup && role === 'volunteer' && (
                  <>
                    <input type="text" placeholder="Full Name" value={fullName} onChange={(e) => setFullName(e.target.value)} required style={{ padding: '0.75rem', borderRadius: '6px', border: '1px solid #d1d5db', width: '100%' }} />
                    <input type="text" placeholder="Education Qualification" value={education} onChange={(e) => setEducation(e.target.value)} required style={{ padding: '0.75rem', borderRadius: '6px', border: '1px solid #d1d5db', width: '100%' }} />
                    <input type="text" placeholder="Skills (comma separated, e.g. Teaching, Tech)" value={skills} onChange={(e) => setSkills(e.target.value)} required style={{ padding: '0.75rem', borderRadius: '6px', border: '1px solid #d1d5db', width: '100%' }} />
                    <select value={workType} onChange={(e) => setWorkType(e.target.value)} required style={{ padding: '0.75rem', borderRadius: '6px', border: '1px solid #d1d5db', width: '100%' }}>
                      <option value="">Preferred Work Type</option>
                      <option value="Teaching">Teaching</option>
                      <option value="Field Work">Field Work</option>
                      <option value="Remote Support">Remote Support</option>
                      <option value="Any">Any</option>
                    </select>
                    <select value={availability} onChange={(e) => setAvailability(e.target.value)} required style={{ padding: '0.75rem', borderRadius: '6px', border: '1px solid #d1d5db', width: '100%' }}>
                      <option value="">Availability</option>
                      <option value="Weekends">Weekends</option>
                      <option value="Part-time">Part-time</option>
                      <option value="Full-time">Full-time</option>
                      <option value="Flexible">Flexible</option>
                      <option value="Custom">Custom Days</option>
                    </select>
                    <input type="text" placeholder="Time Availability (e.g. Evenings, 2-5 PM)" value={timeAvailability} onChange={(e) => setTimeAvailability(e.target.value)} required style={{ padding: '0.75rem', borderRadius: '6px', border: '1px solid #d1d5db', width: '100%' }} />
                    <input type="text" placeholder="Location of Volunteer" value={location} onChange={(e) => setLocation(e.target.value)} required style={{ padding: '0.75rem', borderRadius: '6px', border: '1px solid #d1d5db', width: '100%' }} />
                    
                    <div style={{ padding: '0.5rem 0' }}>
                      <label style={{ fontSize: '0.85rem', color: '#4b5563', marginBottom: '0.25rem', display: 'block' }}>Profile Image (Optional for now)</label>
                      <input type="file" style={{ fontSize: '0.85rem', marginBottom: '0.5rem' }} />
                      <label style={{ fontSize: '0.85rem', color: '#4b5563', marginBottom: '0.25rem', display: 'block' }}>Verification Document (Optional for now)</label>
                      <input type="file" style={{ fontSize: '0.85rem' }} />
                    </div>
                  </>
                )}

                {isSignup && role === '' && (
                  <p style={{ fontSize: '0.9rem', color: '#f59e0b', margin: 0, textAlign: 'center' }}>Please select a role above to proceed.</p>
                )}

                <input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required style={{ padding: '0.75rem', borderRadius: '6px', border: '1px solid #d1d5db', width: '100%' }} />
                <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required style={{ padding: '0.75rem', borderRadius: '6px', border: '1px solid #d1d5db', width: '100%' }} />
                
                <button type="submit" disabled={isSignup && !role} className="btn btn-primary" style={{ padding: '0.75rem', fontWeight: 'bold', opacity: (isSignup && !role) ? 0.5 : 1 }}>
                  {isSignup ? 'Create Account' : 'Login with Email'}
                </button>
              </form>
              
              <div style={{ marginBottom: '1.5rem', fontSize: '0.9rem', color: 'var(--text-gray)' }}>
                {isSignup ? (
                  <>Already have an account? <button type="button" onClick={() => setIsSignup(false)} style={{ background: 'none', border: 'none', color: 'var(--primary-text)', fontWeight: '600', cursor: 'pointer', padding: 0 }}>Login</button></>
                ) : (
                  <>Don't have an account? <button type="button" onClick={() => setIsSignup(true)} style={{ background: 'none', border: 'none', color: 'var(--primary-text)', fontWeight: '600', cursor: 'pointer', padding: 0 }}>Create Account</button></>
                )}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', margin: '1rem 0' }}>
                <div style={{ flex: 1, height: '1px', background: '#e5e7eb' }}></div>
                <span style={{ padding: '0 1rem', color: '#9ca3af', fontSize: '0.85rem' }}>OR</span>
                <div style={{ flex: 1, height: '1px', background: '#e5e7eb' }}></div>
              </div>

              <button
                onClick={handleGoogleLogin}
                className="btn btn-secondary"
                style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '1rem', background: 'white', border: '1px solid #e5e7eb' }}
              >
                <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" style={{ width: '24px' }} />
                Continue with Google
              </button>

            </>
          )}

        </div>
      </div>
    </section>
  );
};

export default Login;
