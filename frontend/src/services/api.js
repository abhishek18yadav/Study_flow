import axios from 'axios';

/**
 * Shared Axios instance. `withCredentials` sends the httpOnly JWT cookie on every request.
 * In development VITE_API_URL stays "/api" and Vite proxies it to the Express server.
 */
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true,
});

/** Human-friendly message from any Axios error. */
export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (error?.response?.data?.message) return error.response.data.message;
  if (error?.code === 'ERR_NETWORK') return 'Cannot reach the server. Is the backend running?';
  return fallback;
}

/* ---------- Auth ---------- */
export const authApi = {
  me: () => api.get('/auth/me').then((r) => r.data.user),
  signin: (payload) => api.post('/auth/signin', payload).then((r) => r.data.user),
  signup: (payload) => api.post('/auth/signup', payload).then((r) => r.data.user),
  logout: () => api.post('/auth/logout'),
};

/* ---------- Materials ---------- */
export const materialApi = {
  list: (search = '') => api.get('/materials', { params: search ? { search } : {} }).then((r) => r.data.materials),
  upload: (file, { title, onUploadProgress, signal } = {}) => {
    const form = new FormData();
    form.append('file', file);
    if (title) form.append('title', title);
    return api.post('/materials/upload', form, { onUploadProgress, signal, timeout: 300000 }).then((r) => r.data);
  },
  remove: (id) => api.delete(`/materials/${id}`),
  flashcards: (id) => api.get(`/materials/${id}/flashcards`).then((r) => r.data),
  quizzes: (id) => api.get(`/materials/${id}/quizzes`).then((r) => r.data),
};

/* ---------- Quizzes & attempts ---------- */
export const quizApi = {
  get: (quizId) => api.get(`/quizzes/${quizId}`).then((r) => r.data.quiz),
  submit: (quizId, answers) => api.post(`/quizzes/${quizId}/attempt`, { answers }).then((r) => r.data.attempt),
  attempt: (attemptId) => api.get(`/attempts/${attemptId}`).then((r) => r.data.attempt),
};

export default api;
