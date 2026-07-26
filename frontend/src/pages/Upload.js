import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import studyApi from '../services/api';
import authService from '../services/auth';

const Upload = () => {
  const [file, setFile] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [materials, setMaterials] = useState([]);
  const [toast, setToast] = useState('');
  
  const fileInputRef = useRef(null);
  const navigate = useNavigate();
  const user = authService.getCurrentUser();

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    fetchMaterials();
  }, [user, navigate]);

  const fetchMaterials = async () => {
    try {
      const data = await studyApi.getProgress(user.uid);
      setMaterials(data.materials || []);
    } catch (err) {
      console.error(err);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setDragging(true);
  };

  const handleDragLeave = () => {
    setDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const droppedFiles = e.dataTransfer.files;
    if (droppedFiles.length > 0) {
      validateAndSetFile(droppedFiles[0]);
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files.length > 0) {
      validateAndSetFile(e.target.files[0]);
    }
  };

  const validateAndSetFile = (selectedFile) => {
    setError('');
    const ext = selectedFile.name.split('.').pop().toLowerCase();
    if (!['pdf', 'docx', 'txt'].includes(ext)) {
      return setError('Unsupported format. Please upload PDF, DOCX or TXT files only.');
    }
    if (selectedFile.size > 10 * 1024 * 1024) { // 10MB limit
      return setError('File is too large. Maximum file size allowed is 10MB.');
    }
    setFile(selectedFile);
  };

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (!file) return;

    try {
      setLoading(true);
      setError('');
      const response = await studyApi.uploadMaterial(file, user.uid);
      
      setToast('File parsed and uploaded successfully!');
      setFile(null);
      fetchMaterials(); // Reload list
      
      // Navigate to summary page directly with newly uploaded material
      if (response.material) {
        setTimeout(() => {
          navigate('/summary', { state: { material: response.material } });
        }, 1200);
      }
    } catch (err) {
      setError(err.message || 'Error processing document file.');
    } finally {
      setLoading(false);
    }
  };

  // Close toast helper
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(''), 3000);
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

      <div className="glass-panel" style={{ padding: '2rem' }}>
        <h3 style={{ fontSize: '1.4rem', fontWeight: '700', marginBottom: '0.5rem', fontFamily: 'var(--font-heading)' }}>
          Upload Study Resources
        </h3>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
          Upload PDF lecture notes, Word documents, or plain text outlines. Our AI parses and extracts text content instantly.
        </p>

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

        <form onSubmit={handleUploadSubmit}>
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current.click()}
            style={{
              border: dragging ? '2px dashed var(--accent-indigo)' : '2px dashed var(--glass-border)',
              background: dragging ? 'rgba(99, 102, 241, 0.05)' : 'rgba(255, 255, 255, 0.01)',
              borderRadius: 'var(--border-radius-md)',
              padding: '3rem 2rem',
              textAlign: 'center',
              cursor: 'pointer',
              transition: 'var(--transition-smooth)',
              marginBottom: '1.5rem',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '12px'
            }}
            className="upload-dropzone"
          >
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              style={{ display: 'none' }}
              accept=".pdf,.docx,.txt"
            />
            
            <div style={{
              background: 'rgba(255, 255, 255, 0.03)',
              color: 'var(--accent-indigo)',
              width: '60px',
              height: '60px',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '8px'
            }}>
              <svg style={{ width: '28px', height: '28px' }} fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"></path>
              </svg>
            </div>

            {file ? (
              <div>
                <span style={{ fontWeight: '600', fontSize: '1rem', color: '#fff' }}>{file.name}</span>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginTop: '4px' }}>
                  {(file.size / 1024 / 1024).toFixed(2)} MB • Ready to analyze
                </p>
              </div>
            ) : (
              <div>
                <span style={{ fontWeight: '600', fontSize: '1rem' }}>Drag & drop your file here, or browse</span>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginTop: '4px' }}>
                  Supports PDF, DOCX and TXT (Max 10MB)
                </p>
              </div>
            )}
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
            {file && (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setFile(null)}
                disabled={loading}
              >
                Clear
              </button>
            )}
            <button
              type="submit"
              className="btn-primary"
              disabled={!file || loading}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              {loading ? (
                <>
                  <div style={{
                    width: '16px',
                    height: '16px',
                    border: '2px solid rgba(255,255,255,0.3)',
                    borderTop: '2px solid #fff',
                    borderRadius: '50%',
                    animation: 'pulseGlow 1s linear infinite'
                  }}></div>
                  Extracting Text...
                </>
              ) : 'Upload and Process'}
            </button>
          </div>
        </form>
      </div>

      {/* History table list */}
      <div className="glass-panel" style={{ padding: '2rem' }}>
        <h4 style={{ fontSize: '1.2rem', fontWeight: '700', marginBottom: '1.2rem' }}>Library History ({materials.length})</h4>

        {materials.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', textAlign: 'center', padding: '2rem' }}>
            No files uploaded yet.
          </p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--glass-border)' }}>
                  <th style={{ padding: '12px 10px', color: 'var(--text-muted)', fontSize: '0.8rem', textTransform: 'uppercase' }}>File Name</th>
                  <th style={{ padding: '12px 10px', color: 'var(--text-muted)', fontSize: '0.8rem', textTransform: 'uppercase' }}>Size</th>
                  <th style={{ padding: '12px 10px', color: 'var(--text-muted)', fontSize: '0.8rem', textTransform: 'uppercase' }}>Uploaded At</th>
                  <th style={{ padding: '12px 10px', color: 'var(--text-muted)', fontSize: '0.8rem', textTransform: 'uppercase', textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {materials.map((mat) => (
                  <tr key={mat.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.03)', transition: 'var(--transition-fast)' }} className="table-row-hover">
                    <td style={{ padding: '14px 10px', fontWeight: '500', fontSize: '0.9rem' }}>{mat.fileName}</td>
                    <td style={{ padding: '14px 10px', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                      {(mat.fileSize / 1024).toFixed(1)} KB
                    </td>
                    <td style={{ padding: '14px 10px', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                      {new Date(mat.uploadedAt).toLocaleString()}
                    </td>
                    <td style={{ padding: '14px 10px', textAlign: 'right' }}>
                      <button
                        onClick={() => navigate('/summary', { state: { material: mat } })}
                        className="btn-primary"
                        style={{ padding: '0.4rem 0.8rem', fontSize: '0.75rem', borderRadius: '4px' }}
                      >
                        Study
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
};

export default Upload;
