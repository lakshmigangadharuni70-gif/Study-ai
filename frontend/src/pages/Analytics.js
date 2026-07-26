import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import studyApi from '../services/api';
import authService from '../services/auth';

const Analytics = () => {
  const navigate = useNavigate();
  const user = authService.getCurrentUser();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    fetchAnalytics();
  }, [user, navigate]);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await studyApi.getAnalytics(user.uid);
      setData(response);
    } catch (err) {
      console.error(err);
      setError(err.message || 'Error compiling performance statistics.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh', color: 'var(--text-secondary)' }}>
        <div className="animate-pulse">Compiling study statistics...</div>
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

  const { quizTrend, topicsPerformance, weeklyDurations, summaryMetrics } = data || {};

  // HELPER SVG CALCULATORS
  
  // 1. Line Chart coordinates calculator
  const getLineCoordinates = (scores) => {
    if (!scores || scores.length === 0) return '';
    const width = 450;
    const height = 150;
    const padding = 20;
    
    const points = scores.map((val, idx) => {
      const x = padding + (idx / (scores.length - 1 || 1)) * (width - padding * 2);
      // invert y since 0 is at top
      const y = height - padding - (val / 100) * (height - padding * 2);
      return { x, y };
    });

    return points;
  };

  const linePoints = getLineCoordinates(quizTrend?.data);
  const linePath = linePoints.length > 0
    ? `M ${linePoints[0].x} ${linePoints[0].y} ` + linePoints.slice(1).map(p => `L ${p.x} ${p.y}`).join(' ')
    : '';

  // 2. Bar Chart heights calculator
  const maxMins = Math.max(...(weeklyDurations?.minutes || [60]));

  // 3. Polar Radar coordinates calculator
  const getRadarPoints = (freq) => {
    if (!freq || freq.length === 0) return '';
    const cx = 100;
    const cy = 100;
    const rMax = 70;
    const maxVal = Math.max(...freq, 1);
    
    const points = freq.map((val, idx) => {
      const angle = (idx / freq.length) * Math.PI * 2 - Math.PI / 2;
      const dist = (val / maxVal) * rMax;
      const x = cx + Math.cos(angle) * dist;
      const y = cy + Math.sin(angle) * dist;
      return `${x},${y}`;
    });
    return points.join(' ');
  };

  const radarPointsString = getRadarPoints(topicsPerformance?.frequency);

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      
      {/* 4 Stats Panel row */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '1.5rem'
      }}>
        {[
          { label: 'Accuracy Percentage', val: `${summaryMetrics?.accuracy || 0}%`, color: 'var(--accent-indigo)', sub: 'Across mock exams' },
          { label: 'Streaks Active', val: `${summaryMetrics?.streak || 0} Days`, color: 'var(--accent-emerald)', sub: 'Learning milestone' },
          { label: 'Quizzes Taken', val: `${summaryMetrics?.quizzesCompleted || 0} Sets`, color: 'var(--accent-violet)', sub: 'Evaluations taken' },
          { label: 'Flashcards Reviewed', val: `${summaryMetrics?.flashcardsReviewed || 0} Cards`, color: 'var(--accent-amber)', sub: 'Repetitions done' }
        ].map((item, i) => (
          <div key={i} className="glass-panel" style={{ padding: '1.25rem' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: '600', textTransform: 'uppercase' }}>{item.label}</span>
            <h3 style={{ fontSize: '2rem', fontWeight: '800', margin: '4px 0', color: item.color, fontFamily: 'var(--font-heading)' }}>{item.val}</h3>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{item.sub}</span>
          </div>
        ))}
      </div>

      {/* Main Charts Row */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
        gap: '2rem'
      }}>
        
        {/* Line Chart: Quiz Scores Trend */}
        <div className="glass-panel" style={{ padding: '1.8rem' }}>
          <h4 style={{ fontSize: '1.1rem', fontWeight: '700', marginBottom: '1.2rem', fontFamily: 'var(--font-heading)' }}>
            Quiz Scores Trend (%)
          </h4>
          
          <div style={{ position: 'relative', width: '100%', height: '180px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg viewBox="0 0 450 150" width="100%" height="100%">
              {/* Grid Lines */}
              <line x1="20" y1="20" x2="430" y2="20" stroke="rgba(255,255,255,0.03)" strokeWidth="1" />
              <line x1="20" y1="75" x2="430" y2="75" stroke="rgba(255,255,255,0.03)" strokeWidth="1" />
              <line x1="20" y1="130" x2="430" y2="130" stroke="rgba(255,255,255,0.03)" strokeWidth="1" />
              
              {/* Path Line */}
              {linePath && (
                <path
                  d={linePath}
                  fill="none"
                  stroke="var(--accent-indigo)"
                  strokeWidth="3"
                  strokeLinecap="round"
                  style={{ filter: 'drop-shadow(var(--glow-indigo))' }}
                />
              )}

              {/* Data points */}
              {linePoints.map((p, idx) => (
                <circle
                  key={idx}
                  cx={p.x}
                  cy={p.y}
                  r="4"
                  fill="#fff"
                  stroke="var(--accent-indigo)"
                  strokeWidth="2"
                />
              ))}
            </svg>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-secondary)', padding: '0 5px' }}>
            {quizTrend?.labels.map((lbl, idx) => (
              <span key={idx} style={{ maxWidth: '65px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {lbl.split(' ')[0]}
              </span>
            ))}
          </div>
        </div>

        {/* Bar Chart: Weekly Study Minutes */}
        <div className="glass-panel" style={{ padding: '1.8rem' }}>
          <h4 style={{ fontSize: '1.1rem', fontWeight: '700', marginBottom: '1.2rem', fontFamily: 'var(--font-heading)' }}>
            Weekly Activity (Minutes)
          </h4>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'end', height: '180px', padding: '0 10px', gap: '8px' }}>
            {weeklyDurations?.minutes.map((mins, idx) => {
              const heightPct = maxMins > 0 ? (mins / maxMins) * 100 : 0;
              return (
                <div key={idx} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: '1', gap: '8px' }}>
                  <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>{mins}m</span>
                  <div style={{
                    width: '100%',
                    maxWidth: '24px',
                    height: `${Math.max(heightPct, 6)}%`,
                    background: 'linear-gradient(to top, var(--accent-indigo), var(--accent-violet))',
                    borderRadius: '4px 4px 0 0',
                    boxShadow: 'var(--glow-indigo)',
                    transition: 'height 0.5s ease-in-out'
                  }}></div>
                  <span style={{ fontSize: '0.75rem', fontWeight: '600', color: 'var(--text-muted)' }}>
                    {weeklyDurations.labels[idx]}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

      </div>

      {/* Topics radar */}
      <div className="glass-panel" style={{ padding: '2rem', display: 'flex', flexDirection: 'column', gap: '1.5rem', maxWidth: '520px', margin: '0 auto', width: '100%' }}>
        <h4 style={{ fontSize: '1.1rem', fontWeight: '700', textCentering: 'center', fontFamily: 'var(--font-heading)' }}>
          Weak Topic Distribution (Mistakes Frequency)
        </h4>

        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '220px' }}>
          <svg width="200" height="200" viewBox="0 0 200 200">
            {/* Grid concentric circles */}
            <circle cx="100" cy="100" r="70" fill="none" stroke="rgba(255,255,255,0.03)" strokeWidth="1" />
            <circle cx="100" cy="100" r="45" fill="none" stroke="rgba(255,255,255,0.03)" strokeWidth="1" />
            <circle cx="100" cy="100" r="20" fill="none" stroke="rgba(255,255,255,0.03)" strokeWidth="1" />

            {/* Radar Lines */}
            {topicsPerformance?.labels.map((lbl, idx) => {
              const angle = (idx / topicsPerformance.labels.length) * Math.PI * 2 - Math.PI / 2;
              const x = 100 + Math.cos(angle) * 70;
              const y = 100 + Math.sin(angle) * 70;
              return (
                <line key={idx} x1="100" y1="100" x2={x} y2={y} stroke="rgba(255,255,255,0.04)" strokeWidth="1" />
              );
            })}

            {/* Filled Radar Area */}
            {radarPointsString && (
              <polygon
                points={radarPointsString}
                fill="rgba(139, 92, 246, 0.15)"
                stroke="var(--accent-violet)"
                strokeWidth="2"
              />
            )}
          </svg>
        </div>

        {/* Labels legend */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', justifyContent: 'center' }}>
          {topicsPerformance?.labels.map((lbl, idx) => (
            <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <div style={{
                width: '10px',
                height: '10px',
                borderRadius: '50%',
                background: 'var(--accent-violet)'
              }}></div>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                {lbl} ({topicsPerformance.frequency[idx]} count)
              </span>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
};

export default Analytics;
