import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import studyApi from '../services/api';
import authService from '../services/auth';
import ProgressRing from '../components/ProgressRing';

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const user = authService.getCurrentUser();

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }

    const fetchStats = async () => {
      try {
        setLoading(true);
        setError('');
        const data = await studyApi.getDashboard(user.uid);
        setStats(data);
      } catch (err) {
        console.error("Dashboard error:", err);
        setError(err.message || 'Failed to retrieve dashboard insights.');
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, [user, navigate]);

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh', color: 'var(--text-secondary)' }}>
        <div className="animate-pulse">Loading dashboard insights...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center', background: 'rgba(244,63,94,0.05)', borderRadius: 'var(--border-radius-md)', color: 'var(--accent-rose)' }}>
        {error}
      </div>
    );
  }

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      {/* Welcome header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '1.8rem', fontWeight: '800', fontFamily: 'var(--font-heading)' }}>
            Welcome back, <span className="gradient-text">{user?.displayName || 'Student'}</span>!
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', marginTop: '0.2rem' }}>
            Here is your study summary for today. Let's make some progress!
          </p>
        </div>
        <Link to="/upload" className="btn-primary" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
          <svg style={{ width: '16px', height: '16px' }} fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4"></path>
          </svg>
          Add Study Material
        </Link>
      </div>

      {/* Grid of 4 numeric indicators */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        gap: '1.5rem'
      }}>
        {/* Streak card */}
        <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', fontWeight: '500' }}>Active Streak</p>
            <h3 style={{ fontSize: '2.2rem', fontWeight: '800', margin: '0.5rem 0 0.2rem 0', fontFamily: 'var(--font-heading)' }} className="gradient-text-emerald">
              {stats?.learningStreak || 0} Days
            </h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>Keep learning daily!</p>
          </div>
          <div style={{ background: 'rgba(16, 185, 129, 0.1)', padding: '12px', borderRadius: '12px', color: 'var(--accent-emerald)' }}>
            <svg style={{ width: '28px', height: '28px' }} fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
              <path fillRule="evenodd" d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z" clipRule="evenodd"></path>
            </svg>
          </div>
        </div>

        {/* Avg quiz score card */}
        <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', fontWeight: '500' }}>Avg Quiz Score</p>
            <h3 style={{ fontSize: '2.2rem', fontWeight: '800', margin: '0.5rem 0 0.2rem 0', fontFamily: 'var(--font-heading)' }} className="gradient-text">
              {stats?.averageQuizScore ? `${stats.averageQuizScore}%` : 'N/A'}
            </h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>Across {stats?.quizzesTaken || 0} sessions</p>
          </div>
          <div style={{ background: 'rgba(99, 102, 241, 0.1)', padding: '12px', borderRadius: '12px', color: 'var(--accent-indigo)' }}>
            <svg style={{ width: '28px', height: '28px' }} fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z"></path>
            </svg>
          </div>
        </div>

        {/* Total Documents */}
        <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', fontWeight: '500' }}>Study Guides</p>
            <h3 style={{ fontSize: '2.2rem', fontWeight: '800', margin: '0.5rem 0 0.2rem 0', fontFamily: 'var(--font-heading)' }}>
              {stats?.totalMaterials || 0} Files
            </h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>PDF, DOCX, TXT guides</p>
          </div>
          <div style={{ background: 'rgba(139, 92, 246, 0.1)', padding: '12px', borderRadius: '12px', color: 'var(--accent-violet)' }}>
            <svg style={{ width: '28px', height: '28px' }} fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"></path>
            </svg>
          </div>
        </div>

        {/* Schedule Progress Ring */}
        <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', fontWeight: '500' }}>Study Schedule</p>
            <h3 style={{ fontSize: '1.8rem', fontWeight: '800', margin: '0.5rem 0 0.2rem 0', fontFamily: 'var(--font-heading)' }}>
              {stats?.activeScheduleProgress || 0}% Done
            </h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>Active study plan</p>
          </div>
          <ProgressRing radius={36} stroke={4} progress={stats?.activeScheduleProgress || 0} color="var(--accent-indigo)" />
        </div>
      </div>

      {/* Main dashboard contents: Split panel */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '2rem', alignItems: 'start' }}>
        
        {/* Left Side: Recent Study Materials */}
        <div className="glass-panel" style={{ padding: '2rem', minHeight: '340px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <h4 style={{ fontSize: '1.25rem', fontWeight: '700' }}>Recent Materials</h4>
            <Link to="/upload" style={{ color: 'var(--accent-indigo)', textDecoration: 'none', fontSize: '0.85rem', fontWeight: '600' }}>
              View All
            </Link>
          </div>

          {!stats?.recentUploads || stats.recentUploads.length === 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '220px', gap: '1rem', border: '1px dashed var(--glass-border)', borderRadius: 'var(--border-radius-md)' }}>
              <p style={{ color: 'var(--text-secondary)' }}>You haven't uploaded any documents yet.</p>
              <Link to="/upload" className="btn-secondary" style={{ textDecoration: 'none', fontSize: '0.85rem' }}>
                Upload your first guide
              </Link>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--glass-border)' }}>
                    <th style={{ padding: '10px 8px', color: 'var(--text-muted)', fontSize: '0.8rem', textTransform: 'uppercase' }}>File Name</th>
                    <th style={{ padding: '10px 8px', color: 'var(--text-muted)', fontSize: '0.8rem', textTransform: 'uppercase' }}>Uploaded Date</th>
                    <th style={{ padding: '10px 8px', color: 'var(--text-muted)', fontSize: '0.8rem', textTransform: 'uppercase', textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.recentUploads.map((mat) => (
                    <tr key={mat.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                      <td style={{ padding: '12px 8px', fontWeight: '500', fontSize: '0.9rem' }}>{mat.fileName}</td>
                      <td style={{ padding: '12px 8px', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                        {new Date(mat.uploadedAt).toLocaleDateString()}
                      </td>
                      <td style={{ padding: '12px 8px', textAlign: 'right' }}>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                          <button
                            onClick={() => navigate('/summary', { state: { material: mat } })}
                            className="btn-secondary"
                            style={{ padding: '0.4rem 0.8rem', fontSize: '0.75rem', borderRadius: '4px' }}
                          >
                            Summarize
                          </button>
                          <button
                            onClick={() => navigate('/quiz', { state: { material: mat } })}
                            className="btn-primary"
                            style={{ padding: '0.4rem 0.8rem', fontSize: '0.75rem', borderRadius: '4px' }}
                          >
                            Generate Quiz
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Right Side: Quick Action Menu / Active Schedule */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2.5rem' }}>
          
          {/* Active Schedule checklist widget */}
          <div className="glass-panel" style={{ padding: '1.5rem' }}>
            <h4 style={{ fontSize: '1.1rem', fontWeight: '700', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <svg style={{ width: '18px', height: '18px', color: 'var(--accent-violet)' }} fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"></path>
              </svg>
              Today's Agenda
            </h4>

            {!stats?.activeSchedule ? (
              <div style={{ textAlign: 'center', padding: '1rem' }}>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '0.8rem' }}>No active study schedule.</p>
                <Link to="/schedule" style={{ fontSize: '0.85rem', fontWeight: '600', color: 'var(--accent-indigo)', textDecoration: 'none' }}>
                  Create Plan →
                </Link>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontStyle: 'italic', marginBottom: '4px' }}>
                  {stats.activeSchedule.weeklyGoal}
                </p>
                {stats.activeSchedule.dailyPlan.slice(0, 3).map((day) => (
                  <div key={day.day} style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '8px 12px',
                    background: 'rgba(255, 255, 255, 0.02)',
                    border: '1px solid var(--glass-border)',
                    borderRadius: 'var(--border-radius-sm)'
                  }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                      <span style={{ fontSize: '0.85rem', fontWeight: '600' }}>Day {day.day}: {day.topic}</span>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{day.estimatedMinutes} mins study</span>
                    </div>
                    {day.completed ? (
                      <span style={{ fontSize: '0.75rem', color: 'var(--accent-emerald)', fontWeight: 'bold' }}>✓ Done</span>
                    ) : (
                      <button
                        onClick={() => navigate('/schedule')}
                        style={{ background: 'transparent', color: 'var(--accent-indigo)', fontSize: '0.75rem', fontWeight: '600' }}
                      >
                        Start
                      </button>
                    )}
                  </div>
                ))}
                <Link to="/schedule" style={{ color: 'var(--accent-indigo)', textDecoration: 'none', fontSize: '0.8rem', fontWeight: '600', textAlign: 'right', marginTop: '4px' }}>
                  View Full Schedule
                </Link>
              </div>
            )}
          </div>

          {/* AI statistics card */}
          <div className="glass-panel" style={{ padding: '1.5rem', background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.05), rgba(139, 92, 246, 0.05))' }}>
            <h4 style={{ fontSize: '1.1rem', fontWeight: '700', marginBottom: '0.5rem' }}>Personal AI Coach</h4>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: '1.4' }}>
              "You are doing great! Your average quiz score is in the top bracket. Focus on reviewing your flashcards for 15 minutes today to strengthen cell division concepts."
            </p>
          </div>

        </div>
      </div>
    </div>
  );
};

export default Dashboard;
