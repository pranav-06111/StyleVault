import { apiClient } from '../../services/apiClient.js';

export async function loginUser({ email, password }) {
  const res = await apiClient.post('/auth/login', {
    email: email.trim().toLowerCase(),
    password,
  });
  return res.data?.data?.user ?? null;
}

export async function registerUser({ name, email, password }) {
  const res = await apiClient.post('/auth/register', {
    name: name.trim(),
    email: email.trim().toLowerCase(),
    password,
  });
  return res.data?.data?.user ?? null;
}

export async function logoutUser() {
  await apiClient.post('/auth/logout');
}

export async function fetchCsrfToken() {
  const res = await apiClient.get('/auth/csrf');
  return res.data?.data?.csrfToken ?? null;
}
