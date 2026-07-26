import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const apiClient = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to automatically add authorization token (UID)
apiClient.interceptors.request.use(
  (config) => {
    const userId = localStorage.getItem('study_ai_user_id');
    if (userId) {
      config.headers['Authorization'] = `Bearer ${userId}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for unified error parsing
apiClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const errorMsg = error.response?.data?.error || error.message || 'An unexpected error occurred';
    return Promise.reject(new Error(errorMsg));
  }
);

export const studyApi = {
  // Upload files
  uploadMaterial: (file, userId) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('userId', userId);
    return axios.post(`${API_URL}/upload`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
        'Authorization': `Bearer ${userId}`
      }
    }).then(res => res.data);
  },

  // Summaries
  generateSummary: (materialId, text, userId) => {
    return apiClient.post('/summary', { materialId, text, userId });
  },

  // Flashcards
  generateFlashcards: (materialId, text, userId) => {
    return apiClient.post('/flashcards', { materialId, text, userId });
  },

  // Quizzes
  generateQuiz: (materialId, text, userId, quantity, type, difficulty) => {
    return apiClient.post('/quiz', { materialId, text, userId, quantity, type, difficulty });
  },

  submitQuiz: (quizId, answers, userId) => {
    return apiClient.post('/submit-quiz', { quizId, answers, userId });
  },

  // Adaptive study schedule
  generateSchedule: (userId, topics, daysRemaining) => {
    return apiClient.post('/schedule', { userId, topics, daysRemaining });
  },

  completeScheduleDay: (scheduleId, day, completed) => {
    return apiClient.post(`/schedule/${scheduleId}/complete`, { day, completed });
  },

  // Analytics & Aggregates
  getDashboard: (userId) => {
    return apiClient.get('/dashboard', { params: { userId } });
  },

  getAnalytics: (userId) => {
    return apiClient.get('/analytics', { params: { userId } });
  },

  getProgress: (userId) => {
    return apiClient.get('/progress', { params: { userId } });
  },

  // User Profile
  getProfile: (userId) => {
    return apiClient.get('/auth/profile', { params: { userId } });
  },

  updateProfile: (userId, data) => {
    return apiClient.post('/auth/profile', data, { params: { userId } });
  }
};
export default studyApi;
