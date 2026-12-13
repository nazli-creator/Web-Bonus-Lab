import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getCourse } from '../api/courses.js';
import { listTasks, updateTask, deleteTask } from '../api/tasks.js';
import TaskForm from '../components/TaskForm.jsx';
import TaskItem from '../components/TaskItem.jsx';
import StatusMessage from '../components/StatusMessage.jsx';

const COURSE_TASK_LIMIT = 50; // the API maximum

export default function CoursePage() {
  const { id } = useParams();
  const [course, setCourse] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    Promise.all([getCourse(id), listTasks({ course: id, limit: COURSE_TASK_LIMIT })])
      .then(([courseData, taskData]) => {
        if (cancelled) return;
        setCourse(courseData);
        setTasks(taskData.items);
      })
      .catch((err) => { if (!cancelled) setError(err.message); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [id]);

  async function handleStatusChange(task, status) {
    try {
      const updated = await updateTask(task.id, { status });
      setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(task) {
    try {
      await deleteTask(task.id);
      setTasks((prev) => prev.filter((t) => t.id !== task.id));
    } catch (err) {
      setError(err.message);
    }
  }

  if (loading || !course) {
    return (
      <>
        <StatusMessage loading={loading} error={error} />
        {!loading && <Link to="/courses">Back to courses</Link>}
      </>
    );
  }

  return (
    <>
      <h1>{course.code} - {course.name}</h1>
      <Link to="/courses">Back to courses</Link>
      <TaskForm fixedCourseId={course.id} onCreated={(task) => setTasks((prev) => [task, ...prev])} />
      <StatusMessage error={error} />
      {tasks.length === 0 && <p className="muted">No tasks in this course yet.</p>}
      <ul>
        {tasks.map((task) => (
          <TaskItem key={task.id} task={task} onStatusChange={handleStatusChange} onDelete={handleDelete} />
        ))}
      </ul>
    </>
  );
}
