import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import authService from './services/auth';

// Pages
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Upload from './pages/Upload';
import Summary from './pages/Summary';
import Flashcards from './pages/Flashcards';
import Quiz from './pages/Quiz';
import Schedule from './pages/Schedule';
import Analytics from './pages/Analytics';
import Profile from './pages/Profile';

// Layout Components
import Sidebar from './components/Sidebar';
import Navbar from './components/Navbar';

function App() {
  const [currentUser, setCurrentUser] = useState(undefined);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  useEffect(() => {
    // Listen to user logins/logouts
    const unsubscribe = authService.onAuthStateChanged((user) => {
      setCurrentUser(user);
    });
    return () => unsubscribe();
  }, []);

  const toggleMobileSidebar = () => {
    setIsMobileSidebarOpen(!isMobileSidebarOpen);
  };

  // While checking initial loading state, render a dark screen
  if (currentUser === undefined) {
    return <div style={{ background: '#0a0b0d', minHeight: '100vh' }}></div>;
  }

  // Wrapper for private dashboards
  const PrivateRoute = ({ children }) => {
    return currentUser ? children : <Navigate to="/login" replace />;
  };

  return (
    <BrowserRouter>
      {currentUser ? (
        <div className="app-container">
          
          {/* Main Sidebar */}
          <Sidebar 
            isMobileOpen={isMobileSidebarOpen} 
            toggleSidebar={toggleMobileSidebar} 
          />

          {/* Overlay mask for mobile layout */}
          {isMobileSidebarOpen && (
            <div 
              onClick={toggleMobileSidebar}
              style={{
                position: 'fixed',
                top: 0,
                bottom: 0,
                left: 0,
                right: 0,
                background: 'rgba(0,0,0,0.5)',
                backdropFilter: 'blur(4px)',
                zIndex: 950
              }}
            ></div>
          )}

          {/* Main Dashboard Frame */}
          <div className="main-content">
            
            {/* Header Navbar */}
            <Navbar toggleSidebar={toggleMobileSidebar} />
            
            {/* Inner Dashboard router */}
            <Routes>
              <Route path="/" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
              <Route path="/upload" element={<PrivateRoute><Upload /></PrivateRoute>} />
              <Route path="/summary" element={<PrivateRoute><Summary /></PrivateRoute>} />
              <Route path="/flashcards" element={<PrivateRoute><Flashcards /></PrivateRoute>} />
              <Route path="/quiz" element={<PrivateRoute><Quiz /></PrivateRoute>} />
              <Route path="/schedule" element={<PrivateRoute><Schedule /></PrivateRoute>} />
              <Route path="/analytics" element={<PrivateRoute><Analytics /></PrivateRoute>} />
              <Route path="/profile" element={<PrivateRoute><Profile /></PrivateRoute>} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>

          </div>
        </div>
      ) : (
        // Public gateway routers
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      )}
    </BrowserRouter>
  );
}

export default App;
