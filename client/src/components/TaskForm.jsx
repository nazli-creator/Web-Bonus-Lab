import { useState } from 'react';
import { createTask } from '../api/tasks.js';

// courses: array for the select; fixedCourseId: hides the select (course page)
export default function TaskForm({ courses, fixedCourseId, onCreated }) {
  const [title, setTitle] = useState('');
  const [courseId, setCourseId] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const task = await createTask({
        title,
        course: fixedCourseId ?? courseId,
        ...(dueDate ? { dueDate } : {}),
      });
      setTitle('');
      setDueDate('');
      onCreated(task);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="New task title"
        aria-label="Task title"
      />
      {!fixedCourseId && (
        <select value={courseId} onChange={(e) => setCourseId(e.target.value)} aria-label="Course">
          <option value="">Select course</option>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>{c.code} - {c.name}</option>
          ))}
        </select>
      )}
      <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} aria-label="Due date" />
      <button type="submit" disabled={saving}>{saving ? 'Adding...' : 'Add task'}</button>
      {error && <span className="error" role="alert">{error}</span>}
    </form>
  );
}
