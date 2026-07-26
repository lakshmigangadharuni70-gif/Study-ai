import React from 'react';
import { useLocation } from 'react-router-dom';

const Navbar = ({ toggleSidebar }) => {
  const location = useLocation();

  // Map pathnames to descriptive page titles
  const getPageTitle = () => {
    switch (location.pathname) {
      case '/':
        return 'Student Dashboard';
      case '/upload':
        return 'Upload Materials';
      case '/summary':
        return 'AI Summarizer';
      case '/flashcards':
        return 'Active Recall Flashcards';
      case '/quiz':
        return 'AI Quiz Generator';
      case '/schedule':
        return 'Adaptive Study Schedule';
      case '/analytics':
        return 'Performance Analytics';
      case '/profile':
        return 'Student Profile';
      default:
        return 'StudyAI';
    }
  };

  return (
    <header
      className="glass-panel"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0.8rem 1.8rem',
        borderRadius: 'var(--border-radius-md)',
        border: '1px solid var(--glass-border)',
        position: 'sticky',
        top: '24px',
        zIndex: 900,
        marginBottom: '1rem',
        background: 'var(--glass-bg)',
        backdropFilter: 'blur(16px)',
        boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.2)'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        {/* Mobile toggle button */}
        <button
          onClick={toggleSidebar}
          className="btn-secondary mobile-menu-btn"
          style={{
            display: 'none',
            padding: '0.5rem',
            borderRadius: 'var(--border-radius-sm)',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          <svg className="w-6 h-6 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16"></path>
          </svg>
        </button>

        <h1 style={{
          fontSize: '1.5rem',
          fontWeight: '700',
          fontFamily: 'var(--font-heading)',
          margin: 0
        }}>
          {getPageTitle()}
        </h1>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        {/* Date Display */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          padding: '0.4rem 0.8rem',
          background: 'rgba(255,255,255,0.03)',
          border: '1px solid var(--glass-border)',
          borderRadius: '20px',
          fontSize: '0.8rem',
          color: 'var(--text-secondary)'
        }}>
          <svg style={{ width: '14px', height: '14px', color: 'var(--accent-indigo)' }} fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 00-2 2z"></path>
          </svg>
          {new Date().toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
        </div>
      </div>
    </header>
  );
};

export default Navbar;
