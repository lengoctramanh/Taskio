import axiosClient from './axiosClient'

export const getAdminUsers = () => axiosClient.get('/api/admin/users')
export const updateUserStatus = (id, status) =>
  axiosClient.put(`/api/admin/users/${id}/status`, { status })
export const updateUserRole = (id, role) =>
  axiosClient.put(`/api/admin/users/${id}/role`, { role })
export const updateUserProfile = (id, data) =>
  axiosClient.put(`/api/admin/users/${id}/profile`, data);