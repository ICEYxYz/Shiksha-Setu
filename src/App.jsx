import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Home from './pages/Home';
import ReportSchool from './pages/ReportSchool';
import NgoVolunteer from './pages/NgoVolunteer';
import Dashboard from './pages/Dashboard';
import Impact from './pages/Impact';
import Login from './pages/Login';
import VolunteerSignup from './pages/VolunteerSignup';
import NgoSignup from './pages/NgoSignup';
import Opportunities from './pages/Opportunities';
import { AppProvider } from './context/AppContext';
import { AuthProvider } from './context/AuthContext';

function App() {
  return (
    <AuthProvider>
      <AppProvider>
        <Router>
          <Layout>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/login" element={<Login />} />
              <Route path="/volunteer-signup" element={<VolunteerSignup />} />
              <Route path="/ngo-signup" element={<NgoSignup />} />
              <Route path="/report" element={<ReportSchool />} />
              <Route path="/my-reports" element={<Navigate to="/dashboard" replace />} />
              <Route path="/opportunities" element={<Opportunities />} />
              <Route path="/connect" element={<NgoVolunteer />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/impact" element={<Impact />} />
            </Routes>
          </Layout>
        </Router>
      </AppProvider>
    </AuthProvider>
  );
}

export default App;
