import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import studyApi from '../services/api';
import authService from '../services/auth';
import ProgressRing from '../components/ProgressRing';

const Quiz = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const user = authService.getCurrentUser();

  const [materials, setMaterials] = useState([]);
  const [selectedMaterial, setSelectedMaterial] = useState(null);
  
  // Quiz Configurations
  const [quantity, setQuantity] = useState(5);
  const [quizType, setQuizType] = useState('mcq'); // mcq, true_false, fill_blank
  const [difficulty, setDifficulty] = useState('medium');
  
  // Quiz Session State
  const [quiz, setQuiz] = useState(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState({}); // { questionId: answerText }
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  
  // Results State
  const [results, setResults] = useState(null);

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
      } else if (list.length > 0) {
        setSelectedMaterial(list[0]);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleStartQuiz = async (e) => {
    e.preventDefault();
    if (!selectedMaterial) {
      return setError('Please select a material first.');
    }

    try {
      setLoading(true);
      setError('');
      setQuiz(null);
      setResults(null);
      setAnswers({});
      setCurrentQuestionIndex(0);

      const response = await studyApi.generateQuiz(
        selectedMaterial.id,
        selectedMaterial.extractedText,
        user.uid,
        quantity,
        quizType,
        difficulty
      );
      setQuiz(response.quiz);
    } catch (err) {
      setError(err.message || 'Error generating practice quiz.');
    } finally {
      setLoading(false);
    }
  };

  const handleOptionSelect = (questionId, option) => {
    setAnswers(prev => ({
      ...prev,
      [questionId]: option
    }));
  };

  const handleTextFill = (questionId, val) => {
    setAnswers(prev => ({
      ...prev,
      [questionId]: val
    }));
  };

  const handleNextQuestion = () => {
    if (currentQuestionIndex < quiz.questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
    }
  };

  const handlePrevQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(prev => prev - 1);
    }
  };

  const handleSubmitQuiz = async () => {
    try {
      setSubmitting(true);
      setError('');
      const response = await studyApi.submitQuiz(quiz.id, answers, user.uid);
      setResults(response.result);
      setQuiz(null);
    } catch (err) {
      setError(err.message || 'Error evaluating quiz results.');
    } finally {
      setSubmitting(false);
    }
  };

  const activeQuestion = quiz?.questions[currentQuestionIndex];
  const isQuestionAnswered = activeQuestion ? !!answers[activeQuestion.id] : false;

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      
      {/* Quiz Customizer / Start view */}
      {!quiz && !results && !loading && (
        <div className="glass-panel" style={{ padding: '2.5rem', maxWidth: '640px', margin: '0 auto', width: '100%' }}>
          <h3 style={{ fontSize: '1.5rem', fontWeight: '700', marginBottom: '1.2rem', fontFamily: 'var(--font-heading)' }}>
            Configure Practice Quiz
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

          {materials.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '1.5rem' }}>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '1rem' }}>No study guides found. Please upload material first.</p>
              <button onClick={() => navigate('/upload')} className="btn-primary">Upload Guide</button>
            </div>
          ) : (
            <form onSubmit={handleStartQuiz} style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: '600' }}>Select Study Material</label>
                <select value={selectedMaterial?.id || ''} onChange={(e) => setSelectedMaterial(materials.find(m => m.id === e.target.value))}>
                  {materials.map(m => (
                    <option key={m.id} value={m.id}>{m.fileName}</option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: '600' }}>Question Format</label>
                  <select value={quizType} onChange={(e) => setQuizType(e.target.value)}>
                    <option value="mcq">Multiple Choice</option>
                    <option value="true_false">True / False</option>
                    <option value="fill_blank">Fill in the Blank</option>
                  </select>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: '600' }}>Difficulty Level</label>
                  <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: '600' }}>Number of Questions</label>
                <select value={quantity} onChange={(e) => setQuantity(Number(e.target.value))}>
                  <option value={3}>3 Questions</option>
                  <option value={5}>5 Questions</option>
                  <option value={10}>10 Questions</option>
                  <option value={15}>15 Questions</option>
                </select>
              </div>

              <button type="submit" className="btn-primary" style={{ width: '100%', padding: '0.9rem', marginTop: '0.5rem' }}>
                Generate Practice Test
              </button>
            </form>
          )}
        </div>
      )}

      {/* Loading Screen */}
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
          <p style={{ fontWeight: '500' }}>Generating high-quality educational evaluation quiz...</p>
          <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>Llama 3.3 is creating questions from {selectedMaterial?.fileName}</span>
        </div>
      )}

      {/* ACTIVE QUIZ SESSION */}
      {quiz && !loading && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', maxWidth: '640px', margin: '0 auto', width: '100%' }}>
          {/* Progress bar info */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '8px' }}>
              <span>Difficulty: <strong style={{ color: 'var(--accent-indigo)', textTransform: 'uppercase' }}>{quiz.difficulty}</strong></span>
              <span>Question {currentQuestionIndex + 1} of {quiz.questions.length}</span>
            </div>
            <div style={{ width: '100%', height: '6px', background: 'rgba(255,255,255,0.05)', borderRadius: '3px', overflow: 'hidden' }}>
              <div style={{
                height: '100%',
                width: `${((currentQuestionIndex + 1) / quiz.questions.length) * 100}%`,
                background: 'var(--accent-indigo)',
                transition: 'width 0.2s ease'
              }}></div>
            </div>
          </div>

          {/* Question Card */}
          <div className="glass-panel" style={{ padding: '2rem', display: 'flex', flexDirection: 'column', gap: '1.5rem', minHeight: '320px' }}>
            
            <h4 style={{ fontSize: '1.25rem', color: '#fff', fontWeight: '600', lineHeight: '1.4' }}>
              {activeQuestion?.question}
            </h4>

            {/* Answer Modes */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '0.5rem' }}>
              
              {/* MCQ Selection */}
              {quiz.type === 'mcq' && activeQuestion.options.map((opt, i) => (
                <div
                  key={i}
                  onClick={() => handleOptionSelect(activeQuestion.id, opt)}
                  style={{
                    padding: '1rem 1.2rem',
                    background: answers[activeQuestion.id] === opt ? 'rgba(99, 102, 241, 0.15)' : 'rgba(255,255,255,0.02)',
                    border: answers[activeQuestion.id] === opt ? '1px solid var(--accent-indigo)' : '1px solid var(--glass-border)',
                    borderRadius: 'var(--border-radius-sm)',
                    cursor: 'pointer',
                    fontSize: '0.925rem',
                    fontWeight: answers[activeQuestion.id] === opt ? '600' : '400',
                    transition: 'var(--transition-fast)'
                  }}
                  className="quiz-option"
                >
                  {opt}
                </div>
              ))}

              {/* True False Selection */}
              {quiz.type === 'true_false' && activeQuestion.options.map((opt, i) => (
                <div
                  key={i}
                  onClick={() => handleOptionSelect(activeQuestion.id, opt)}
                  style={{
                    padding: '1rem 1.2rem',
                    background: answers[activeQuestion.id] === opt ? 'rgba(99, 102, 241, 0.15)' : 'rgba(255,255,255,0.02)',
                    border: answers[activeQuestion.id] === opt ? '1px solid var(--accent-indigo)' : '1px solid var(--glass-border)',
                    borderRadius: 'var(--border-radius-sm)',
                    cursor: 'pointer',
                    fontSize: '0.925rem',
                    textAlign: 'center',
                    fontWeight: answers[activeQuestion.id] === opt ? '600' : '400',
                    transition: 'var(--transition-fast)'
                  }}
                >
                  {opt}
                </div>
              ))}

              {/* Fill Blank input text */}
              {quiz.type === 'fill_blank' && (
                <input
                  type="text"
                  placeholder="Type your answer here..."
                  value={answers[activeQuestion.id] || ''}
                  onChange={(e) => handleTextFill(activeQuestion.id, e.target.value)}
                  style={{ padding: '1rem' }}
                />
              )}
            </div>

            {/* Navigation buttons */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              borderTop: '1px solid var(--glass-border)',
              paddingTop: '1.5rem',
              marginTop: 'auto'
            }}>
              <button
                onClick={handlePrevQuestion}
                className="btn-secondary"
                disabled={currentQuestionIndex === 0}
                style={{ padding: '0.6rem 1.2rem' }}
              >
                Previous
              </button>

              {currentQuestionIndex === quiz.questions.length - 1 ? (
                <button
                  onClick={handleSubmitQuiz}
                  className="btn-primary"
                  disabled={submitting}
                  style={{ padding: '0.6rem 1.4rem' }}
                >
                  {submitting ? 'Submitting Answers...' : 'Submit Practice Quiz'}
                </button>
              ) : (
                <button
                  onClick={handleNextQuestion}
                  className="btn-secondary"
                  disabled={!isQuestionAnswered}
                  style={{
                    padding: '0.6rem 1.2rem',
                    background: isQuestionAnswered ? 'rgba(99, 102, 241, 0.08)' : 'rgba(255, 255, 255, 0.03)',
                    color: isQuestionAnswered ? 'var(--accent-indigo)' : 'var(--text-secondary)',
                    borderColor: isQuestionAnswered ? 'var(--accent-indigo)' : 'var(--glass-border)'
                  }}
                >
                  Next Question
                </button>
              )}
            </div>

          </div>
        </div>
      )}

      {/* EVALUATION RESULTS PANEL */}
      {results && !loading && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem', maxWidth: '720px', margin: '0 auto', width: '100%' }}>
          
          {/* Main Grade Header */}
          <div className="glass-panel animate-fade-in" style={{ padding: '2.5rem', display: 'flex', gap: '2rem', alignItems: 'center', flexWrap: 'wrap' }}>
            <ProgressRing radius={54} stroke={8} progress={results.score} color={results.score >= 80 ? 'var(--accent-emerald)' : results.score >= 50 ? 'var(--accent-amber)' : 'var(--accent-rose)'} />
            
            <div style={{ flex: '1', minWidth: '240px' }}>
              <span style={{ fontSize: '0.8rem', textTransform: 'uppercase', color: 'var(--text-secondary)', fontWeight: '600' }}>Evaluation Score</span>
              <h3 style={{ fontSize: '2.5rem', fontWeight: '800', fontFamily: 'var(--font-heading)', margin: '4px 0' }}>
                {results.score}%
              </h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                You correctly answered <strong>{results.correctAnswers}</strong> out of <strong>{results.correctAnswers + results.wrongAnswers}</strong> questions.
              </p>
            </div>

            <button 
              onClick={() => { setResults(null); setQuiz(null); }} 
              className="btn-primary"
              style={{ alignSelf: 'center' }}
            >
              Take Another Quiz
            </button>
          </div>

          {/* AI Tutor Feedback Card */}
          <div className="glass-panel" style={{ padding: '2rem', background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.04), rgba(139, 92, 246, 0.04))', border: '1px solid rgba(99, 102, 241, 0.2)' }}>
            <h4 style={{ fontSize: '1.25rem', fontWeight: '700', marginBottom: '8px', color: 'var(--accent-indigo)' }}>
              AI Coach Evaluation
            </h4>
            <p style={{ fontSize: '0.95rem', lineHeight: '1.6', color: 'var(--text-primary)', marginBottom: '1.2rem' }}>
              {results.aiFeedback}
            </p>

            {results.suggestions && results.suggestions.length > 0 && (
              <div style={{ borderTop: '1px solid var(--glass-border)', paddingTop: '1rem' }}>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 'bold' }}>Study Recommendations:</span>
                <ul style={{ paddingLeft: '1.2rem', color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '6px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {results.suggestions.map((sug, idx) => (
                    <li key={idx}>{sug}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Question correction review panel */}
          <div className="glass-panel" style={{ padding: '2rem' }}>
            <h4 style={{ fontSize: '1.2rem', fontWeight: '700', marginBottom: '1.2rem' }}>Solution Review</h4>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              {quiz?.questions ? quiz.questions.map((q) => {
                const studAns = answers[q.id];
                const isCorrect = String(q.correctAnswer).trim().toLowerCase() === String(studAns).trim().toLowerCase();
                
                return (
                  <div key={q.id} style={{
                    padding: '1.2rem',
                    background: isCorrect ? 'rgba(16, 185, 129, 0.02)' : 'rgba(244, 63, 94, 0.02)',
                    border: isCorrect ? '1px solid rgba(16, 185, 129, 0.2)' : '1px solid rgba(244, 63, 94, 0.2)',
                    borderRadius: 'var(--border-radius-sm)'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px' }}>
                      <span style={{ fontWeight: '600', fontSize: '0.95rem' }}>Question {q.id}</span>
                      <span style={{
                        fontSize: '0.75rem',
                        fontWeight: '700',
                        color: isCorrect ? 'var(--accent-emerald)' : 'var(--accent-rose)'
                      }}>
                        {isCorrect ? '✓ CORRECT' : '✗ WRONG'}
                      </span>
                    </div>

                    <p style={{ margin: '8px 0', fontSize: '0.9rem', color: '#fff' }}>{q.question}</p>
                    
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.825rem', color: 'var(--text-secondary)' }}>
                      <span>Your Answer: <strong style={{ color: isCorrect ? 'var(--accent-emerald)' : 'var(--accent-rose)' }}>{studAns || '[None]'}</strong></span>
                      {!isCorrect && <span>Correct Answer: <strong style={{ color: 'var(--accent-emerald)' }}>{q.correctAnswer}</strong></span>}
                    </div>
                  </div>
                );
              }) : (
                <p style={{ color: 'var(--text-muted)' }}>Solution details cached in progress profile.</p>
              )}
            </div>
          </div>

        </div>
      )}

    </div>
  );
};

export default Quiz;
