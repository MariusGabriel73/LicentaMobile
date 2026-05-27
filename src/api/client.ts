import axios from 'axios';
import * as SecureStore from 'expo-secure-store';

// Schimba cu IP-ul tau local cand testezi pe device fizic
// Lasa localhost pentru simulator iOS
const BASE_URL = 'http://localhost:8080';

const client = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

client.interceptors.request.use(async config => {
  const token = await SecureStore.getItemAsync('jwt_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default client;
