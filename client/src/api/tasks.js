import { request } from './request.js';

// params: { status, course, page, limit } (empty values are skipped)
export function listTasks(params = {}) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      query.set(key, String(value));
    }
  }
  const qs = query.toString();
  return request(`/api/tasks${qs ? `?${qs}` : ''}`);
}

export const createTask = (task) =>
  request('/api/tasks', { method: 'POST', body: task });

export const updateTask = (id, changes) =>
  request(`/api/tasks/${id}`, { method: 'PATCH', body: changes });

export const deleteTask = (id) =>
  request(`/api/tasks/${id}`, { method: 'DELETE' });
