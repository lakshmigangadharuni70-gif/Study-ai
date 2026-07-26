import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import studyApi from '../services/api';
import authService from '../services/auth';

const Profile = () => {
  const navigate = useNavigate();
  const user = authService.getCurrentUser();

  const [displayName, setDisplayName] = useState('');
  const [weeklyGoal, setWeeklyGoal] = useState(180);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    loadProfile();
  }, [user, navigate]);

  const loadProfile = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await studyApi.getProfile(user.uid);
      setDisplayName(data.displayName || '');
      setWeeklyGoal(data.settings?.weeklyGoalMinutes || 180);
    } catch (err) {
      console.error(err);
      setError('Failed to fetch user settings.');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!displayName) {
      return setError('Please enter a display name.');
    }

    try {
      setSaving(true);
      setError('');
      
      const payload = {
        displayName,
        settings: {
          weeklyGoalMinutes: Number(weeklyGoal)
        }
      };

      const response = await studyApi.updateProfile(user.uid, payload);
      if (response.success) {
        // Sync local auth user profile name
        localStorage.setItem('study_ai_user_name', displayName);
        // Refresh local auth memory reference
        if (authService.currentUser) {
          authService.currentUser.displayName = displayName;
        }
        setToast('Profile settings saved successfully!');
      }
    } catch (err) {
      setError(err.message || 'Error saving profile adjustments.');
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(''), 2500);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh', color: 'var(--text-secondary)' }}>
        <div className="animate-pulse">Loading profile settings...</div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '2rem', maxWidth: '580px', margin: '0 auto', width: '100%' }}>
      
      {toast && (
        <div className="toast-container">
          <div className="toast toast-success">
            <span>✓</span> {toast}
          </div>
        </div>
      )}

      <div className="glass-panel" style={{ padding: '2.5rem' }}>
        <h3 style={{ fontSize: '1.5rem', fontWeight: '700', marginBottom: '1.2rem', fontFamily: 'var(--font-heading)' }}>
          Profile Settings
        </h3>

        {error && (
          <div style={{
            background: 'rgba(244, 63, 94, 0.1)',
            border: '1px solid var(--accent-rose)',
            color: 'var(--accent-rose)',
            padding: '0.8rem',
            borderRadius: 'var(--border-radius-sm)',
            fontSize: '0.85rem',
            marginBottom: '1.2rem',
            textAlign: 'center'
          }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSaveProfile} style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: '600' }}>Account Email</label>
            <input
              type="text"
              value={user?.email || ''}
              disabled
              style={{ background: 'rgba(255,255,255,0.02)', color: 'var(--text-muted)', cursor: 'not-allowed' }}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: '600' }}>Display Name</label>
            <input
              type="text"
              placeholder="e.g. Jane Doe"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              required
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: '600' }}>Weekly Study Goal (Minutes)</label>
            <select value={weeklyGoal} onChange={(e) => setWeeklyGoal(Number(e.target.value))}>
              <option value={60}>60 Minutes (1 Hour / Week)</option>
              <option value={180}>180 Minutes (3 Hours / Week)</option>
              <option value={300}>300 Minutes (5 Hours / Week)</option>
              <option value={600}>600 Minutes (10 Hours / Week)</option>
            </select>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '2px' }}>
              We'll compare your dashboard activity logs against this value.
            </span>
          </div>

          <button
            type="submit"
            className="btn-primary"
            disabled={saving}
            style={{ width: '100%', padding: '0.9rem', marginTop: '0.5rem' }}
          >
            {saving ? 'Saving Adjustments...' : 'Save Profile Changes'}
          </button>
        </form>
      </div>

      {/* Database sync properties */}
      <div className="glass-panel" style={{ padding: '1.5rem', background: 'rgba(255,255,255,0.01)', border: '1px solid var(--glass-border)' }}>
        <h5 style={{ fontSize: '0.95rem', fontWeight: '700', marginBottom: '8px' }}>Security & Credentials</h5>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
          <span>Database Mode: <strong>Firebase Cloud / Local JSON Fallback</strong></span>
          <span>Authentication ID: <code style={{ color: 'var(--accent-indigo)' }}>{user?.uid}</code></span>
        </div>
      </div>

    </div>
  );
};

export default Profile;
