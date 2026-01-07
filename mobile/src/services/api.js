import axios from 'axios';
import * as SecureStore from 'expo-secure-store';

// Change this to your actual API URL
const API_URL = 'http://localhost:5000/api';
// For real device testing, use your computer's IP address:
// const API_URL = 'http://192.168.1.xxx:5000/api';

const api = axios.create({
  baseURL: API_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  async (config) => {
    const token = await SecureStore.getItemAsync('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      await SecureStore.deleteItemAsync('token');
      // Handle logout - the app will detect missing token
    }
    return Promise.reject(error);
  }
);

export default api;

