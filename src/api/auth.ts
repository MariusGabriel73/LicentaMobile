import * as SecureStore from 'expo-secure-store';
import client from './client';

export async function login(username: string, password: string): Promise<void> {
  const response = await client.post('/api/authenticate', { username, password });
  const token = response.data.id_token;
  await SecureStore.setItemAsync('jwt_token', token);
}

export async function logout(): Promise<void> {
  await SecureStore.deleteItemAsync('jwt_token');
}

export async function getToken(): Promise<string | null> {
  return SecureStore.getItemAsync('jwt_token');
}

export async function getAccount(): Promise<any> {
  const response = await client.get('/api/account');
  return response.data;
}
