import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token =
    sessionStorage.getItem('gh_token') || localStorage.getItem('gh_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error.response?.data?.message ||
      error.message ||
      'An unexpected error occurred';
    const err = new Error(message);
    err.status = error.response?.status;
    return Promise.reject(err);
  }
);

export const authApi = {
  register: (data) => api.post('/auth/register', data).then((r) => r.data.data),
  login: (data) => api.post('/auth/login', data).then((r) => r.data.data),
  getProfile: () => api.get('/auth/profile').then((r) => r.data.data),
  updateProfile: (data) => api.put('/auth/profile', data).then((r) => r.data.data),
  changePassword: (data) => api.put('/auth/change-password', data).then((r) => r.data),
  forgotPassword: (data) => api.post('/auth/forgot-password', data).then((r) => r.data.data),
  resetPassword: (data) => api.post('/auth/reset-password', data).then((r) => r.data),
};

export const roomsApi = {
  getAll: (params) => api.get('/rooms', { params }).then((r) => r.data.data),
  checkAvailability: (params) => api.get('/rooms/availability', { params }).then((r) => r.data.data),
  getById: (id) => api.get(`/rooms/${id}`).then((r) => r.data.data),
  create: (data) => api.post('/rooms', data).then((r) => r.data.data),
  update: (id, data) => api.put(`/rooms/${id}`, data).then((r) => r.data.data),
  remove: (id) => api.delete(`/rooms/${id}`).then((r) => r.data),
};

export const bookingsApi = {
  create: (data) => api.post('/bookings', data).then((r) => r.data.data),
  getMy: () => api.get('/bookings/my').then((r) => r.data.data),
  getAll: (params) => api.get('/bookings', { params }).then((r) => r.data.data),
  getById: (id) => api.get(`/bookings/${id}`).then((r) => r.data.data),
  updateStatus: (id, data) => api.put(`/bookings/${id}/status`, data).then((r) => r.data.data),
  cancel: (id, data) => api.delete(`/bookings/${id}`, { data }).then((r) => r.data.data),
};

export const categoriesApi = {
  getAll: (params) => api.get('/categories', { params }).then((r) => r.data.data),
  create: (data) => api.post('/categories', data).then((r) => r.data.data),
  update: (id, data) => api.put(`/categories/${id}`, data).then((r) => r.data.data),
  remove: (id) => api.delete(`/categories/${id}`).then((r) => r.data),
};

export const foodsApi = {
  getAll: (params) => api.get('/foods', { params }).then((r) => r.data.data),
  getById: (id) => api.get(`/foods/${id}`).then((r) => r.data.data),
  create: (data) => api.post('/foods', data).then((r) => r.data.data),
  update: (id, data) => api.put(`/foods/${id}`, data).then((r) => r.data.data),
  remove: (id) => api.delete(`/foods/${id}`).then((r) => r.data),
};

export const cartApi = {
  get: () => api.get('/cart').then((r) => r.data.data),
  addItem: (data) => api.post('/cart/items', data).then((r) => r.data.data),
  updateItem: (foodItemId, data) => api.put(`/cart/items/${foodItemId}`, data).then((r) => r.data.data),
  removeItem: (foodItemId) => api.delete(`/cart/items/${foodItemId}`).then((r) => r.data.data),
  clear: () => api.delete('/cart').then((r) => r.data.data),
};

export const ordersApi = {
  create: (data) => api.post('/orders', data).then((r) => r.data.data),
  getMy: () => api.get('/orders/my').then((r) => r.data.data),
  getAll: (params) => api.get('/orders', { params }).then((r) => r.data.data),
  updateStatus: (id, status) => api.put(`/orders/${id}/status`, { status }).then((r) => r.data.data),
};

export const locationsApi = {
  getAll: () => api.get('/locations').then((r) => r.data.data),
};

export const restaurantsApi = {
  getAll: (params) => api.get('/restaurants', { params }).then((r) => r.data.data),
  getById: (id) => api.get(`/restaurants/${id}`).then((r) => r.data.data),
  create: (data) => api.post('/restaurants', data).then((r) => r.data.data),
  update: (id, data) => api.put(`/restaurants/${id}`, data).then((r) => r.data.data),
  remove: (id) => api.delete(`/restaurants/${id}`).then((r) => r.data),
};

export const tablesApi = {
  getAll: (params) => api.get('/tables', { params }).then((r) => r.data.data),
  create: (data) => api.post('/tables', data).then((r) => r.data.data),
  update: (id, data) => api.put(`/tables/${id}`, data).then((r) => r.data.data),
  remove: (id) => api.delete(`/tables/${id}`).then((r) => r.data),
  book: (data) => api.post('/tables/book', data).then((r) => r.data.data),
  getMyBookings: () => api.get('/tables/bookings/my').then((r) => r.data.data),
  getAllBookings: (params) => api.get('/tables/bookings', { params }).then((r) => r.data.data),
  updateBookingStatus: (id, status) =>
    api.put(`/tables/bookings/${id}/status`, { status }).then((r) => r.data.data),
};

export const roomServicesApi = {
  create: (data) => api.post('/room-services', data).then((r) => r.data.data),
  getMy: () => api.get('/room-services/my').then((r) => r.data.data),
  getAll: (params) => api.get('/room-services', { params }).then((r) => r.data.data),
  update: (id, data) => api.put(`/room-services/${id}`, data).then((r) => r.data.data),
  getRoomBoard: () => api.get('/room-services/rooms').then((r) => r.data.data),
  updateRoomStatus: (id, status) =>
    api.put(`/room-services/rooms/${id}/status`, { status }).then((r) => r.data.data),
};

export const invoicesApi = {
  generate: (data) => api.post('/invoices/generate', data).then((r) => r.data.data),
  getMy: () => api.get('/invoices/my').then((r) => r.data.data),
  getAll: (params) => api.get('/invoices', { params }).then((r) => r.data.data),
  getById: (id) => api.get(`/invoices/${id}`).then((r) => r.data.data),
};

export const paymentsApi = {
  create: (data) => api.post('/payments/create', data).then((r) => r.data.data),
  verify: (data) => api.post('/payments/verify', data).then((r) => r.data.data),
  simulateCheckout: (data) => api.post('/payments/simulate-checkout', data).then((r) => r.data.data),
  markFailed: (id, reason) => api.post(`/payments/${id}/fail`, { reason }).then((r) => r.data.data),
  getMy: () => api.get('/payments/my').then((r) => r.data.data),
  getAll: (params) => api.get('/payments', { params }).then((r) => r.data.data),
};

export const reviewsApi = {
  getAll: (params) => api.get('/reviews', { params }).then((r) => r.data.data),
  create: (data) => api.post('/reviews', data).then((r) => r.data.data),
  remove: (id) => api.delete(`/reviews/${id}`).then((r) => r.data),
};

export const adminApi = {
  getStaff: () => api.get('/staff').then((r) => r.data.data),
  createStaff: (data) => api.post('/staff', data).then((r) => r.data.data),
  updateStaff: (id, data) => api.put(`/staff/${id}`, data).then((r) => r.data.data),
  deleteStaff: (id) => api.delete(`/staff/${id}`).then((r) => r.data),
  getCustomers: () => api.get('/customers').then((r) => r.data.data),
  toggleCustomerStatus: (id, isActive) =>
    api.patch(`/customers/${id}/status`, { isActive }).then((r) => r.data.data),
  getSettings: () => api.get('/settings').then((r) => r.data.data),
  updateSettings: (data) => api.put('/settings', data).then((r) => r.data.data),
};

export const uploadApi = {
  uploadImage: (file, folder = 'grand-horizon') => {
    const form = new FormData();
    form.append('image', file);
    form.append('folder', folder);
    return api
      .post('/upload', form, { headers: { 'Content-Type': 'multipart/form-data' } })
      .then((r) => r.data.data);
  },
};

export const reportsApi = {
  getDashboard: () => api.get('/reports/dashboard').then((r) => r.data.data),
  getRevenue: (period = 'daily') =>
    api.get('/reports/revenue', { params: { period } }).then((r) => r.data.data),
};

export default api;
