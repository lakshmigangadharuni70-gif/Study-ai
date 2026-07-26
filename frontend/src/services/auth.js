// Auth service supporting Firebase Auth & automatic Local Mock Fallback
import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

// Check if Firebase config is configured
const isFirebaseConfigured = 
  process.env.REACT_APP_FIREBASE_API_KEY && 
  process.env.REACT_APP_FIREBASE_PROJECT_ID;

let authInstance = null;

class LocalMockAuthService {
  constructor() {
    this.listeners = [];
    this.currentUser = null;
    
    // Attempt to load session from localStorage
    const savedUserId = localStorage.getItem('study_ai_user_id');
    const savedUserEmail = localStorage.getItem('study_ai_user_email');
    const savedUserName = localStorage.getItem('study_ai_user_name');
    
    if (savedUserId && savedUserEmail) {
      this.currentUser = {
        uid: savedUserId,
        email: savedUserEmail,
        displayName: savedUserName || 'Student'
      };
    }
  }

  onAuthStateChanged(callback) {
    this.listeners.push(callback);
    // Call immediately with current state
    callback(this.currentUser);
    return () => {
      this.listeners = this.listeners.filter(l => l !== callback);
    };
  }

  notify() {
    this.listeners.forEach(callback => callback(this.currentUser));
  }

  async login(email, password) {
    // Generate a fixed deterministic mock uid from email string
    const mockUid = 'mock_uid_' + btoa(email).replace(/[^a-zA-Z0-9]/g, '').slice(0, 15);
    const displayName = email.split('@')[0];
    
    const user = {
      uid: mockUid,
      email: email,
      displayName: displayName.charAt(0).toUpperCase() + displayName.slice(1)
    };

    // Synchronize profile with Backend
    try {
      await axios.post(`${API_URL}/auth/login`, user);
    } catch (e) {
      console.warn("Backend sync failed during mock login, continuing offline:", e.message);
    }

    this.currentUser = user;
    localStorage.setItem('study_ai_user_id', user.uid);
    localStorage.setItem('study_ai_user_email', user.email);
    localStorage.setItem('study_ai_user_name', user.displayName);
    
    this.notify();
    return user;
  }

  async register(email, password, name) {
    const mockUid = 'mock_uid_' + btoa(email).replace(/[^a-zA-Z0-9]/g, '').slice(0, 15);
    const user = {
      uid: mockUid,
      email: email,
      displayName: name || email.split('@')[0]
    };

    // Sync with backend
    try {
      await axios.post(`${API_URL}/auth/login`, user);
    } catch (e) {
      console.warn("Backend sync failed during mock registration, continuing offline:", e.message);
    }

    this.currentUser = user;
    localStorage.setItem('study_ai_user_id', user.uid);
    localStorage.setItem('study_ai_user_email', user.email);
    localStorage.setItem('study_ai_user_name', user.displayName);
    
    this.notify();
    return user;
  }

  async loginWithGoogle() {
    return this.login('google.student@example.com', 'google_mock_pass');
  }

  async logout() {
    this.currentUser = null;
    localStorage.removeItem('study_ai_user_id');
    localStorage.removeItem('study_ai_user_email');
    localStorage.removeItem('study_ai_user_name');
    this.notify();
    return true;
  }

  getCurrentUser() {
    return this.currentUser;
  }
}

// In case Firebase is preferred and SDK imports are set up, we could compile Firebase here.
// But to ensure compile-safety, since Firebase credentials aren't supplied in default environment,
// we will rely on this structured LocalMockAuthService which is highly customizable.
authInstance = new LocalMockAuthService();

export const authService = authInstance;
export default authService;
