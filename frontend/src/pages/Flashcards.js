import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import studyApi from '../services/api';
import authService from '../services/auth';

const Flashcards = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const user = authService.getCurrentUser();

  const [materials, setMaterials] = useState([]);
  const [selectedMaterial, setSelectedMaterial] = useState(null);
  const [cards, setCards] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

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

      if (passedMaterial) {
        setSelectedMaterial(passedMaterial);
        generateCards(passedMaterial);
      } else if (list.length > 0) {
        setSelectedMaterial(list[0]);
        generateCards(list[0]);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleMaterialChange = (e) => {
    const matId = e.target.value;
    const mat = materials.find(m => m.id === matId);
    setSelectedMaterial(mat);
    setCards([]);
    setError('');
    setCurrentIndex(0);
    setIsFlipped(false);
    if (mat) {
      generateCards(mat);
    }
  };

  const generateCards = async (material) => {
    try {
      setLoading(true);
      setError('');
      const response = await studyApi.generateFlashcards(material.id, material.extractedText, user.uid);
      setCards(response.flashcard?.cards || []);
      setCurrentIndex(0);
      setIsFlipped(false);
    } catch (err) {
      setError(err.message || 'Error generating flashcards.');
    } finally {
      setLoading(false);
    }
  };

  const handleNext = () => {
    if (currentIndex < cards.length - 1) {
      setIsFlipped(false);
      setTimeout(() => {
        setCurrentIndex(prev => prev + 1);
      }, 150);
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setIsFlipped(false);
      setTimeout(() => {
        setCurrentIndex(prev => prev - 1);
      }, 150);
    }
  };

  const toggleFlip = () => {
    setIsFlipped(!isFlipped);
  };

  const markLearned = () => {
    const updated = [...cards];
    updated[currentIndex].learned = !updated[currentIndex].learned;
    setCards(updated);
    if (updated[currentIndex].learned) {
      setToast('Card marked as learned! Good job.');
    }
  };

  // Keyboard navigation helper
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (cards.length === 0 || loading) return;
      if (e.code === 'Space') {
        e.preventDefault();
        toggleFlip();
      } else if (e.code === 'ArrowRight') {
        handleNext();
      } else if (e.code === 'ArrowLeft') {
        handlePrev();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [cards, currentIndex, isFlipped, loading]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(''), 2000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const activeCard = cards[currentIndex];
  const learnedCount = cards.filter(c => c.learned).length;

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      
      {toast && (
        <div className="toast-container">
          <div className="toast toast-success">
            <span>✓</span> {toast}
          </div>
        </div>
      )}

      {/* Select Guide */}
      <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', flex: '1', minWidth: '240px' }}>
          <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: '600' }}>Study Document</label>
          <select value={selectedMaterial?.id || ''} onChange={handleMaterialChange}>
            {materials.length === 0 && <option value="">No files uploaded yet</option>}
            {materials.map(m => (
              <option key={m.id} value={m.id}>{m.fileName}</option>
            ))}
          </select>
        </div>
        {selectedMaterial && (
          <button onClick={() => generateCards(selectedMaterial)} className="btn-secondary" style={{ alignSelf: 'flex-end' }}>
            Regenerate Deck
          </button>
        )}
      </div>

      {loading && (
        <div className="glass-panel" style={{ padding: '5rem 2rem', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
          <div style={{
            width: '40px',
            height: '40px',
            border: '3px solid rgba(139, 92, 246, 0.1)',
            borderTop: '3px solid var(--accent-violet)',
            borderRadius: '50%',
            animation: 'pulseGlow 1s linear infinite'
          }}></div>
          <p style={{ fontWeight: '500' }}>AI is extracting definitions and preparing active recall cards...</p>
        </div>
      )}

      {error && (
        <div style={{ padding: '2rem', textAlign: 'center', background: 'rgba(244,63,94,0.05)', borderRadius: 'var(--border-radius-md)', color: 'var(--accent-rose)' }}>
          {error}
        </div>
      )}

      {materials.length === 0 && !loading && (
        <div className="glass-panel" style={{ padding: '3rem 2rem', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
          <p style={{ color: 'var(--text-secondary)' }}>Please upload study documents first.</p>
          <button onClick={() => navigate('/upload')} className="btn-primary">Go to Upload Panel</button>
        </div>
      )}

      {cards.length > 0 && !loading && (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.5rem' }}>
          
          {/* Progress bar */}
          <div style={{ width: '100%', maxWidth: '540px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>
              <span>Learned: {learnedCount} / {cards.length} ({Math.round(learnedCount / cards.length * 100)}%)</span>
              <span>Card {currentIndex + 1} of {cards.length}</span>
            </div>
            <div style={{ width: '100%', height: '6px', background: 'rgba(255,255,255,0.05)', borderRadius: '3px', overflow: 'hidden' }}>
              <div style={{
                height: '100%',
                width: `${((currentIndex + 1) / cards.length) * 100}%`,
                background: 'linear-gradient(90deg, var(--accent-indigo), var(--accent-violet))',
                transition: 'width 0.2s ease'
              }}></div>
            </div>
          </div>

          {/* Perspective Flip Card Container */}
          <div 
            onClick={toggleFlip}
            style={{
              perspective: '1000px',
              width: '100%',
              maxWidth: '540px',
              height: '320px',
              cursor: 'pointer'
            }}
          >
            <div 
              style={{
                position: 'relative',
                width: '100%',
                height: '100%',
                transition: 'transform 0.6s cubic-bezier(0.4, 0, 0.2, 1)',
                transformStyle: 'preserve-3d',
                transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0)'
              }}
            >
              {/* FRONT SIDE */}
              <div 
                className="glass-panel"
                style={{
                  position: 'absolute',
                  width: '100%',
                  height: '100%',
                  backfaceVisibility: 'hidden',
                  -webkit-backface-visibility: 'hidden',
                  padding: '2.5rem',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  background: 'var(--bg-secondary)',
                  border: '1px solid rgba(255, 255, 255, 0.08)'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{
                    fontSize: '0.75rem',
                    background: 'rgba(255,255,255,0.05)',
                    padding: '4px 10px',
                    borderRadius: '20px',
                    color: 'var(--text-secondary)'
                  }}>
                    Topic: {activeCard?.topic || 'General'}
                  </span>
                  <span style={{
                    fontSize: '0.75rem',
                    background: activeCard?.difficulty === 'easy' ? 'rgba(16, 185, 129, 0.1)' : activeCard?.difficulty === 'hard' ? 'rgba(244, 63, 94, 0.1)' : 'rgba(245, 158, 11, 0.1)',
                    color: activeCard?.difficulty === 'easy' ? 'var(--accent-emerald)' : activeCard?.difficulty === 'hard' ? 'var(--accent-rose)' : 'var(--accent-amber)',
                    padding: '4px 10px',
                    borderRadius: '20px',
                    fontWeight: 'bold',
                    textTransform: 'uppercase'
                  }}>
                    {activeCard?.difficulty}
                  </span>
                </div>

                <div style={{ textAlign: 'center', margin: 'auto 0' }}>
                  <h4 style={{ fontSize: '1.4rem', fontWeight: '600', lineHeight: '1.4', color: '#fff' }}>
                    {activeCard?.question}
                  </h4>
                </div>

                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textAlign: 'center' }}>
                  Click card or Press Space to Reveal Answer
                </span>
              </div>

              {/* BACK SIDE */}
              <div 
                className="glass-panel"
                style={{
                  position: 'absolute',
                  width: '100%',
                  height: '100%',
                  backfaceVisibility: 'hidden',
                  -webkit-backface-visibility: 'hidden',
                  transform: 'rotateY(180deg)',
                  padding: '2.5rem',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  background: 'linear-gradient(135deg, #10121a, #0b0c10)',
                  border: '1px solid var(--accent-indigo)'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.75rem', color: 'var(--accent-indigo)', fontWeight: 'bold' }}>ANSWER</span>
                  {activeCard?.learned && (
                    <span style={{ fontSize: '0.75rem', color: 'var(--accent-emerald)', fontWeight: 'bold' }}>✓ Learned</span>
                  )}
                </div>

                <div style={{ textAlign: 'center', margin: 'auto 0', overflowY: 'auto', maxHeight: '180px', padding: '0 5px' }}>
                  <p style={{ fontSize: '1.15rem', color: 'var(--text-primary)', lineHeight: '1.6' }}>
                    {activeCard?.answer}
                  </p>
                </div>

                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textAlign: 'center' }}>
                  Click card to view question again
                </span>
              </div>

            </div>
          </div>

          {/* Action buttons */}
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
            <button 
              onClick={handlePrev} 
              className="btn-secondary" 
              disabled={currentIndex === 0}
              style={{ display: 'flex', alignItems: 'center', padding: '0.8rem' }}
            >
              ←
            </button>
            
            <button 
              onClick={(e) => { e.stopPropagation(); markLearned(); }}
              className="btn-secondary"
              style={{
                background: activeCard?.learned ? 'rgba(16, 185, 129, 0.2)' : 'rgba(255, 255, 255, 0.05)',
                color: activeCard?.learned ? 'var(--accent-emerald)' : 'var(--text-primary)',
                borderColor: activeCard?.learned ? 'var(--accent-emerald)' : 'var(--glass-border)',
                fontWeight: '600'
              }}
            >
              {activeCard?.learned ? 'Marked as Learned ✓' : 'Mark as Learned'}
            </button>

            <button 
              onClick={handleNext} 
              className="btn-secondary" 
              disabled={currentIndex === cards.length - 1}
              style={{ display: 'flex', alignItems: 'center', padding: '0.8rem' }}
            >
              →
            </button>
          </div>

          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'flex', gap: '16px', marginTop: '4px' }}>
            <span>[Space] Flip</span>
            <span>[← / →] Prev / Next Card</span>
          </div>

        </div>
      )}

    </div>
  );
};

export default Flashcards;
