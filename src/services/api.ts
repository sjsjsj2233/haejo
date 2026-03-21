import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

const BASE_URL = 'https://haejo.auto-network.co.kr/api';

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
});

// 요청마다 저장된 토큰 자동 첨부
api.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// 401이면 로그아웃 처리
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      await AsyncStorage.multiRemove(['token', 'user']);
    }
    return Promise.reject(error);
  }
);

export default api;

// ── Auth ──────────────────────────────────────────────
export const login = (phone: string, password: string) =>
  api.post('/auth/login', { phone, password });

export const logout = () => api.post('/auth/logout');

export const getMe = () => api.get('/auth/me');

export const getGoogleRedirect = () => api.get('/auth/google/redirect');

export const updateMyPhone = (phone: string) =>
  api.put('/auth/phone', { phone });

export const updateFcmToken = (fcmToken: string) =>
  api.put('/auth/fcm-token', { fcm_token: fcmToken });

// ── Orders ────────────────────────────────────────────
export const getOrders = (status?: string) =>
  api.get('/orders', { params: status ? { status } : {} });

export const getOrder = (id: number) => api.get(`/orders/${id}`);

export const dispatchOrder = (orderId: number, daeshinmanId: number) =>
  api.post(`/orders/${orderId}/dispatch`, { daeshinman_id: daeshinmanId });

export const updateOrderStatus = (orderId: number, status: string) =>
  api.put(`/orders/${orderId}/status`, { status });

// ── 대신맨 목록 (관리자용) ──────────────────────────────
export const getDaeshinman = () => api.get('/daeshinman');

export const addDaeshinman = (name: string, phone: string, password: string) =>
  api.post('/daeshinman', { name, phone, password });

export const deleteDaeshinman = (id: number) => api.delete(`/daeshinman/${id}`);
