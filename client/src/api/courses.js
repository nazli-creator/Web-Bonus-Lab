import { request } from './request.js';

export const listCourses = () => request('/api/courses');

export const getCourse = (id) => request(`/api/courses/${id}`);

export const createCourse = (course) =>
  request('/api/courses', { method: 'POST', body: course });

export const deleteCourse = (id) =>
  request(`/api/courses/${id}`, { method: 'DELETE' });
