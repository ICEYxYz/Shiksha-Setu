import React, { createContext, useContext, useState, useEffect } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, googleProvider, db } from '../firebase/config';

const AuthContext = createContext();

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      if (user) {
        // Fetch core user doc (role + name)
        const userRef = doc(db, 'users', user.uid);
        const snapshot = await getDoc(userRef);
        if (snapshot.exists()) {
          const data = snapshot.data();
          setUserRole(data.role);

          // Attempt to fetch extended profile (volunteer skills/location)
          let extended = {};
          if (data.role === 'volunteer') {
            const volSnap = await getDoc(doc(db, 'volunteers', user.uid));
            if (volSnap.exists()) extended = volSnap.data();
          } else if (data.role === 'ngo') {
            const ngoSnap = await getDoc(doc(db, 'ngos', user.uid));
            if (ngoSnap.exists()) extended = ngoSnap.data();
          }

          setUserProfile({
            name: data.name || user.displayName || 'User',
            email: data.email || user.email,
            role: data.role,
            district: extended.district || extended.city || '',
            skills: extended.primarySkill
              ? [extended.primarySkill, ...(extended.additionalSkills ? extended.additionalSkills.split(',').map(s => s.trim()).filter(Boolean) : [])]
              : [],
            focusArea: extended.focusArea || ''
          });
        } else {
          setUserRole(null);
          setUserProfile(null);
        }
      } else {
        setUserRole(null);
        setUserProfile(null);
      }
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const loginWithGoogle = async () => {
    const result = await signInWithPopup(auth, googleProvider);
    const user = result.user;

    const userRef = doc(db, "users", user.uid);
    const userDoc = await getDoc(userRef);
    
    if (!userDoc.exists()) {
      await setDoc(userRef, {
        name: user.displayName || "",
        email: user.email,
        role: null,
        createdAt: serverTimestamp()
      });
      console.log("Saving user profile:", user.uid, { name: user.displayName, email: user.email });
      console.log("User profile saved successfully");
    }

    return result;
  };

  const logout = () => {
    return signOut(auth);
  };

  // Helper to save new user to database
  const saveUserToDb = async (uid, name, email, role) => {
    const userRef = doc(db, 'users', uid);
    await setDoc(userRef, {
      uid,
      name,
      email,
      role,
      createdAt: Date.now()
    });
    setUserRole(role);
  };

  return (
    <AuthContext.Provider value={{ currentUser, userRole, userProfile, loading, loginWithGoogle, logout, saveUserToDb, setUserRole }}>
      {!loading && children}
    </AuthContext.Provider>
  );
};
