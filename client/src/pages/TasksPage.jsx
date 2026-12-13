import { useEffect, useState } from 'react';
import { listCourses } from '../api/courses.js';
import { listTasks, updateTask, deleteTask } from '../api/tasks.js';
import TaskForm from '../components/TaskForm.jsx';
import TaskItem from '../components/TaskItem.jsx';
import Pagination from '../components/Pagination.jsx';
import StatusMessage from '../components/StatusMessage.jsx';

const LIMIT = 5;

export default function TasksPage() {
  const [courses, setCourses] = useState([]);
  const [data, setData] = useState({ items: [], page: 1, limit: LIMIT, total: 0 });
  const [status, setStatus] = useState('');
  const [courseId, setCourseId] = useState('');
  const [page, setPage] = useState(1);
  const [reload, setReload] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    listCourses().then(setCourses).catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    listTasks({ status, course: courseId, page, limit: LIMIT })
      .then((result) => { if (!cancelled) setData(result); })
      .catch((err) => { if (!cancelled) setError(err.message); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [status, courseId, page, reload]);

  function changeFilter(setter) {
    return (event) => {
      setter(event.target.value);
      setPage(1);
    };
  }

  async function handleStatusChange(task, newStatus) {
    try {
      const updated = await updateTask(task.id, { status: newStatus });
      setData((prev) => ({
        ...prev,
        items: prev.items.map((t) => (t.id === updated.id ? updated : t)),
      }));
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(task) {
    try {
      await deleteTask(task.id);
      // an empty page after deleting goes back one page
      if (data.items.length === 1 && page > 1) setPage(page - 1);
      else setReload((n) => n + 1);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <h1>Tasks</h1>
      <TaskForm courses={courses} onCreated={() => { setPage(1); setReload((n) => n + 1); }} />

      <div>
        <select value={status} onChange={changeFilter(setStatus)} aria-label="Filter by status">
          <option value="">All statuses</option>
          <option value="todo">todo</option>
          <option value="doing">doing</option>
          <option value="done">done</option>
        </select>{' '}
        <select value={courseId} onChange={changeFilter(setCourseId)} aria-label="Filter by course">
          <option value="">All courses</option>
          {courses.map((c) => <option key={c.id} value={c.id}>{c.code}</option>)}
        </select>
      </div>

      <StatusMessage loading={loading} error={error} />
      {!loading && data.items.length === 0 && !error && <p className="muted">No tasks found.</p>}
      <ul>
        {data.items.map((task) => (
          <TaskItem
            key={task.id}
            task={task}
            showCourse
            onStatusChange={handleStatusChange}
            onDelete={handleDelete}
          />
        ))}
      </ul>
      <Pagination page={data.page} limit={data.limit} total={data.total} onPageChange={setPage} />
    </>
  );
}
