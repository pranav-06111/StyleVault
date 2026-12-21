import { apiClient } from '../../services/apiClient.js';

export async function updateMyProfile({ name, email, currentPassword }) {
  const payload = {};
  if (name !== undefined) payload.name = name;
  if (email !== undefined) payload.email = email;
  if (currentPassword !== undefined) payload.currentPassword = currentPassword;

  const response = await apiClient.patch('/users/me', payload);
  return response.data?.data?.user ?? null;
}

export async function updateMyPassword({
  currentPassword,
  newPassword,
  confirmPassword,
}) {
  const response = await apiClient.patch('/users/me/password', {
    currentPassword,
    newPassword,
    confirmPassword,
  });
  return (
    response.data?.data ?? {
      message: 'Password updated. Other active sessions have been revoked.',
    }
  );
}
