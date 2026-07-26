import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import studyApi from '../services/api';
import authService from '../services/auth';

const Summary = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const user = authService.getCurrentUser();

  const [materials, setMaterials] = useState([]);
  const [selectedMaterial, setSelectedMaterial] = useState(null);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('short'); // short, medium, detailed, concepts

  // Get passed material from router state, if any
  const passedMaterial = location.state?.material;

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    loadMaterials();
  }, [user, navigate]);

  const loadMaterials = async () => {
    try {
      const data = await studyApi.getProgress(user.uid);
      const list = data.materials || [];
      setMaterials(list);
      
      // Auto-select passed or first material
      if (passedMaterial) {
        setSelectedMaterial(passedMaterial);
        generateSummary(passedMaterial);
      } else if (list.length > 0) {
        setSelectedMaterial(list[0]);
        generateSummary(list[0]);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleMaterialChange = (e) => {
    const matId = e.target.value;
    const mat = materials.find(m => m.id === matId);
    setSelectedMaterial(mat);
    setSummary(null);
    setError('');
    if (mat) {
      generateSummary(mat);
    }
  };

  const generateSummary = async (material) => {
    try {
      setLoading(true);
      setError('');
      const response = await studyApi.generateSummary(material.id, material.extractedText, user.uid);
      setSummary(response.summary);
    } catch (err) {
      setError(err.message || 'Error generating AI summary.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      
      {/* Selection Control Panel */}
      <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', flex: '1', minWidth: '240px' }}>
          <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: '600' }}>Active Document</label>
          <select 
            value={selectedMaterial?.id || ''} 
            onChange={handleMaterialChange}
            style={{ width: '100%' }}
          >
            {materials.length === 0 && <option value="">No files uploaded yet</option>}
            {materials.map(m => (
              <option key={m.id} value={m.id}>{m.fileName}</option>
            ))}
          </select>
        </div>

        {selectedMaterial && (
          <div style={{ alignSelf: 'flex-end' }}>
            <button
              onClick={() => generateSummary(selectedMaterial)}
              className="btn-secondary"
              disabled={loading}
              style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
            >
              <svg style={{ width: '16px', height: '16px' }} fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 1121.21 8H18.5"></path>
              </svg>
              Regenerate
            </button>
          </div>
        )}
      </div>

      {loading && (
        <div className="glass-panel" style={{ padding: '4rem 2rem', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
          <div style={{
            width: '40px',
            height: '40px',
            border: '3px solid rgba(99, 102, 241, 0.1)',
            borderTop: '3px solid var(--accent-indigo)',
            borderRadius: '50%',
            animation: 'pulseGlow 1s linear infinite'
          }}></div>
          <p style={{ fontWeight: '500' }}>StudyAI is reading your document and synthesizing major topics...</p>
          <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>Using Groq Llama 3.3 70B Versatile</span>
        </div>
      )}

      {error && (
        <div style={{ padding: '2rem', textAlign: 'center', background: 'rgba(244,63,94,0.05)', borderRadius: 'var(--border-radius-md)', color: 'var(--accent-rose)' }}>
          {error}
        </div>
      )}

      {materials.length === 0 && !loading && (
        <div className="glass-panel" style={{ padding: '3rem 2rem', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
          <p style={{ color: 'var(--text-secondary)' }}>You must upload a document file before AI summary generation.</p>
          <button onClick={() => navigate('/upload')} className="btn-primary">Go to Upload Panel</button>
        </div>
      )}

      {summary && !loading && (
        <div className="glass-panel" style={{ padding: '2rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Tabs bar */}
          <div style={{ 
            display: 'flex', 
            borderBottom: '1px solid var(--glass-border)', 
            gap: '12px',
            overflowX: 'auto',
            paddingBottom: '2px'
          }}>
            {[
              { id: 'short', name: 'Short Summary' },
              { id: 'medium', name: 'Medium Outline' },
              { id: 'detailed', name: 'Detailed Analysis' },
              { id: 'concepts', name: 'Key Concepts' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  background: 'transparent',
                  padding: '0.8rem 1.2rem',
                  fontSize: '0.9rem',
                  fontWeight: '600',
                  color: activeTab === tab.id ? 'var(--accent-indigo)' : 'var(--text-secondary)',
                  borderBottom: activeTab === tab.id ? '2px solid var(--accent-indigo)' : '2px solid transparent',
                  whiteSpace: 'nowrap'
                }}
              >
                {tab.name}
              </button>
            ))}
          </div>

          {/* Active Tab Contents */}
          <div className="animate-fade-in" style={{ minHeight: '220px', lineHeight: '1.6', fontSize: '0.95rem' }}>
            {activeTab === 'short' && (
              <div style={{ background: 'rgba(255,255,255,0.01)', padding: '1.5rem', borderRadius: 'var(--border-radius-sm)', borderLeft: '4px solid var(--accent-indigo)' }}>
                <p style={{ fontWeight: '500', color: '#fff', fontSize: '1.05rem' }}>{summary.shortSummary}</p>
              </div>
            )}

            {activeTab === 'medium' && (
              <div>
                <p style={{ color: 'var(--text-secondary)' }}>{summary.mediumSummary}</p>
              </div>
            )}

            {activeTab === 'detailed' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <p style={{ color: 'var(--text-secondary)' }}>{summary.detailedSummary}</p>
                
                {summary.bullets && summary.bullets.length > 0 && (
                  <div style={{ marginTop: '1rem' }}>
                    <h5 style={{ fontSize: '1rem', fontWeight: '700', marginBottom: '8px' }}>Key Takeaways</h5>
                    <ul style={{ paddingLeft: '1.2rem', display: 'flex', flexDirection: 'column', gap: '6px', color: 'var(--text-secondary)' }}>
                      {summary.bullets.map((b, i) => (
                        <li key={i}>{b}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'concepts' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                
                {/* Concepts list cards */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem' }}>
                  {summary.keyConcepts?.map((c, i) => (
                    <div key={i} className="glass-panel" style={{ padding: '1.2rem', background: 'rgba(255, 255, 255, 0.02)' }}>
                      <h6 style={{ fontSize: '1rem', fontWeight: '700', color: 'var(--accent-indigo)', marginBottom: '6px' }}>{c.concept}</h6>
                      <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: '1.5' }}>{c.description}</p>
                    </div>
                  ))}
                  {(!summary.keyConcepts || summary.keyConcepts.length === 0) && (
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>No key concepts found.</p>
                  )}
                </div>

                {/* Important Topics */}
                {summary.importantTopics && summary.importantTopics.length > 0 && (
                  <div style={{ borderTop: '1px solid var(--glass-border)', paddingTop: '1.2rem' }}>
                    <h5 style={{ fontSize: '1rem', fontWeight: '700', marginBottom: '10px' }}>Important Examination Topics</h5>
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      {summary.importantTopics.map((topic, idx) => (
                        <span key={idx} style={{
                          fontSize: '0.75rem',
                          background: 'rgba(99, 102, 241, 0.1)',
                          color: 'var(--accent-indigo)',
                          padding: '0.4rem 0.8rem',
                          borderRadius: '20px',
                          border: '1px solid rgba(99, 102, 241, 0.2)',
                          fontWeight: '600'
                        }}>
                          {topic}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Quick links to Flashcards/Quizzes */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderTop: '1px solid var(--glass-border)',
            paddingTop: '1.5rem',
            marginTop: '1rem',
            flexWrap: 'wrap',
            gap: '1rem'
          }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              Ready to test your memory?
            </span>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button 
                onClick={() => navigate('/flashcards', { state: { material: selectedMaterial } })} 
                className="btn-secondary"
                style={{ fontSize: '0.85rem' }}
              >
                Go to Flashcards
              </button>
              <button 
                onClick={() => navigate('/quiz', { state: { material: selectedMaterial } })} 
                className="btn-primary"
                style={{ fontSize: '0.85rem' }}
              >
                Start Practice Quiz
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Summary;
