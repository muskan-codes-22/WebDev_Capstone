import api from "./api";

export const fetchAdminUsers = async () => {
  const response = await api.get("/admin/users");
  return response.data;
};

export const updateAdminUserRole = async (userId, role) => {
  const response = await api.patch(`/admin/users/${userId}/role`, { role });
  return response.data;
};

export const deleteAdminUser = async (userId) => {
  const response = await api.delete(`/admin/users/${userId}`);
  return response.data;
};

export const fetchAdminEvents = async () => {
  const response = await api.get("/admin/events");
  return response.data;
};
