import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import studyApi from '../services/api';
import authService from '../services/auth';

const Schedule = () => {
  const navigate = useNavigate();
  const user = authService.getCurrentUser();

  const [topics, setTopics] = useState('');
  const [daysRemaining, setDaysRemaining] = useState(7);
  const [schedule, setSchedule] = useState(null);
  const [loading, setLoading] = useState(false);
  const [updatingDay, setUpdatingDay] = useState(null);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    loadCurrentSchedule();
  }, [user, navigate]);

  const loadCurrentSchedule = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await studyApi.getDashboard(user.uid);
      if (data.activeSchedule) {
        setSchedule(data.activeSchedule);
      }
    } catch (err) {
      console.error("Error loading schedule:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSchedule = async (e) => {
    e.preventDefault();
    if (!topics) {
      return setError('Please enter your study topics or exam title.');
    }

    try {
      setLoading(true);
      setError('');
      const response = await studyApi.generateSchedule(user.uid, topics, daysRemaining);
      setSchedule(response.schedule);
      setToast('Study schedule generated successfully!');
    } catch (err) {
      setError(err.message || 'Error generating study schedule.');
    } finally {
      setLoading(false);
    }
  };

  const toggleDayCompletion = async (dayNum, currentStatus) => {
    if (!schedule) return;
    
    try {
      setUpdatingDay(dayNum);
      const response = await studyApi.completeScheduleDay(schedule.id, dayNum, !currentStatus);
      if (response.success) {
        setSchedule(response.schedule);
        setToast(`Day ${dayNum} marked as ${!currentStatus ? 'completed' : 'incomplete'}!`);
      }
    } catch (err) {
      console.error("Error toggling day completion:", err);
      setError('Could not update task status.');
    } finally {
      setUpdatingDay(null);
    }
  };

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(''), 2500);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      
      {toast && (
        <div className="toast-container">
          <div className="toast toast-success">
            <span>✓</span> {toast}
          </div>
        </div>
      )}

      {error && (
        <div style={{ padding: '2rem', textAlign: 'center', background: 'rgba(244,63,94,0.05)', borderRadius: 'var(--border-radius-md)', color: 'var(--accent-rose)' }}>
          {error}
        </div>
      )}

      {/* Inputs Form if no schedule exists */}
      {!schedule && !loading && (
        <div className="glass-panel" style={{ padding: '2.5rem', maxWidth: '640px', margin: '0 auto', width: '100%' }}>
          <h3 style={{ fontSize: '1.5rem', fontWeight: '700', marginBottom: '1rem', fontFamily: 'var(--font-heading)' }}>
            Generate Adaptive Study Schedule
          </h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginBottom: '1.5rem', lineHeight: '1.5' }}>
            Enter your upcoming exam targets and remaining preparation window. Our AI synthesizes your weak topics, quiz performance histories, and generates a personalized revision and calendar checklist.
          </p>

          <form onSubmit={handleCreateSchedule} style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: '600' }}>Study Targets / Course Syllabus</label>
              <textarea
                rows={3}
                placeholder="e.g. Biology Semester Exam on Cell Biology, Mitosis, and Genetics."
                value={topics}
                onChange={(e) => setTopics(e.target.value)}
                required
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: '600' }}>Preparation Window (Days Remaining)</label>
              <select value={daysRemaining} onChange={(e) => setDaysRemaining(Number(e.target.value))}>
                <option value={3}>3 Days (Crash Course)</option>
                <option value={7}>7 Days (1 Week Blueprint)</option>
                <option value={14}>14 Days (2 Weeks Plan)</option>
                <option value={30}>30 Days (1 Month Syllabus)</option>
              </select>
            </div>

            <button type="submit" className="btn-primary" style={{ width: '100%', padding: '0.9rem', marginTop: '0.5rem' }}>
              Generate Study Schedule
            </button>
          </form>
        </div>
      )}

      {/* Loading view */}
      {loading && (
        <div className="glass-panel" style={{ padding: '6rem 2rem', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem', maxWidth: '640px', margin: '0 auto', width: '100%' }}>
          <div style={{
            width: '40px',
            height: '40px',
            border: '3px solid rgba(99, 102, 241, 0.1)',
            borderTop: '3px solid var(--accent-indigo)',
            borderRadius: '50%',
            animation: 'pulseGlow 1s linear infinite'
          }}></div>
          <p style={{ fontWeight: '500' }}>Structuring adaptive checklist and study goals...</p>
          <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>Llama 3.3 is mapping topics and practice questions</span>
        </div>
      )}

      {/* SCHEDULE CHECKLIST VIEWS */}
      {schedule && !loading && (
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '2rem', alignItems: 'start' }}>
          
          {/* Daily Checklist Plan */}
          <div className="glass-panel" style={{ padding: '2rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '10px' }}>
              <div>
                <h4 style={{ fontSize: '1.25rem', fontWeight: '700' }}>Day-by-Day Checklist</h4>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '2px' }}>Check off tasks as you complete them.</p>
              </div>
              <button 
                onClick={() => setSchedule(null)} 
                className="btn-secondary"
                style={{ padding: '0.5rem 1rem', fontSize: '0.8rem' }}
              >
                Reset Planner
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {schedule.dailyPlan?.map((plan) => (
                <div 
                  key={plan.day} 
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '12px',
                    padding: '1.2rem',
                    background: plan.completed ? 'rgba(16, 185, 129, 0.02)' : 'rgba(255,255,255,0.01)',
                    border: plan.completed ? '1px solid rgba(16, 185, 129, 0.15)' : '1px solid var(--glass-border)',
                    borderRadius: 'var(--border-radius-md)',
                    transition: 'var(--transition-smooth)'
                  }}
                >
                  <input
                    type="checkbox"
                    checked={plan.completed}
                    disabled={updatingDay === plan.day}
                    onChange={() => toggleDayCompletion(plan.day, plan.completed)}
                    style={{
                      width: '20px',
                      height: '20px',
                      cursor: 'pointer',
                      marginTop: '2px',
                      accentColor: 'var(--accent-emerald)'
                    }}
                  />
                  <div style={{ flex: '1', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <span style={{
                      fontWeight: '700',
                      fontSize: '1rem',
                      color: plan.completed ? 'var(--text-muted)' : '#fff',
                      textDecoration: plan.completed ? 'line-through' : 'none'
                    }}>
                      Day {plan.day}: {plan.topic}
                    </span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--accent-indigo)' }}>
                      Duration estimate: {plan.estimatedMinutes} minutes
                    </span>
                    
                    {plan.activities && (
                      <ul style={{
                        paddingLeft: '1.2rem',
                        fontSize: '0.85rem',
                        color: plan.completed ? 'var(--text-muted)' : 'var(--text-secondary)',
                        marginTop: '8px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '4px'
                      }}>
                        {plan.activities.map((act, i) => (
                          <li key={i}>{act}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Goals & revision column */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            
            {/* Weekly Target Goal */}
            <div className="glass-panel" style={{ padding: '1.5rem', background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.05), rgba(99, 102, 241, 0.05))', border: '1px solid rgba(139, 92, 246, 0.15)' }}>
              <h5 style={{ fontSize: '1rem', fontWeight: '700', marginBottom: '8px' }}>Milestone Target</h5>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: '1.5' }}>
                {schedule.weeklyGoal}
              </p>
            </div>

            {/* Revision Sessions */}
            {schedule.revisionSessions && schedule.revisionSessions.length > 0 && (
              <div className="glass-panel" style={{ padding: '1.5rem' }}>
                <h5 style={{ fontSize: '1rem', fontWeight: '700', marginBottom: '10px' }}>Revision Sessions</h5>
                <ul style={{ paddingLeft: '1rem', color: 'var(--text-secondary)', fontSize: '0.825rem', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {schedule.revisionSessions.map((rev, i) => (
                    <li key={i}>{rev}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Practice Tests */}
            {schedule.practiceTests && schedule.practiceTests.length > 0 && (
              <div className="glass-panel" style={{ padding: '1.5rem' }}>
                <h5 style={{ fontSize: '1rem', fontWeight: '700', marginBottom: '10px' }}>Practice Exams</h5>
                <ul style={{ paddingLeft: '1rem', color: 'var(--text-secondary)', fontSize: '0.825rem', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {schedule.practiceTests.map((pt, i) => (
                    <li key={i}>{pt}</li>
                  ))}
                </ul>
              </div>
            )}

          </div>
        </div>
      )}

    </div>
  );
};

export default Schedule;
