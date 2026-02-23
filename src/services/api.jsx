import axios from 'axios';

const API_URL = 'http://localhost:8080/api';

export const api = axios.create({
    baseURL: API_URL,
    headers: { 'Content-Type': 'application/json' }
});

// --- NEW: THE JWT INTERCEPTOR ---
// This runs before EVERY request. It checks for a token and attaches it.
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('finclaim_jwt'); // Look for the token
    if (token) {
        config.headers.Authorization = `Bearer ${token}`; // Attach it!
    }
    return config;
}, (error) => {
    return Promise.reject(error);
});

export const ClaimService = {
    getAllClaims: () => api.get('/claims'),
    submitClaim: (data) => api.post('/claims', data),
    approveClaim: (id, role, name) => api.put(`/claims/${id}/approve?role=${role}&name=${name}`),
    processPayment: (id, name) => api.put(`/claims/${id}/pay?name=${name}`),
    rejectClaim: (id, name, remark) => api.put(`/claims/${id}/reject?name=${name}&remark=${encodeURIComponent(remark)}`),

    // --- ADD THIS NEW LINE FOR BACKEND PAGINATION ---
    getClaimHistory: (dept, page, size) => api.get(`/claims/history?department=${dept}&page=${page}&size=${size}`)
};

export const BudgetService = {
    getAllBudgets: () => api.get('/budgets'),
    getBudgetById: (id) => api.get(`/budgets/${id}`),
    getBudgetByDept: (dept) => api.get(`/budgets/department/${dept}`),
    // --- ADD THIS NEW LINE ---
    updateBudget: (id, newLimit) => api.put(`/budgets/${id}?newLimit=${newLimit}`)
};

// --- NEW AUTH SERVICE ---
// ... existing code ...
export const AuthService = {
    login: (credentials) => api.post('/auth/login', credentials),
    signup: (userData) => api.post('/auth/signup', userData),
    getManagerName: (dept) => api.get(`/auth/manager/${dept}`) // <-- ADD THIS
};