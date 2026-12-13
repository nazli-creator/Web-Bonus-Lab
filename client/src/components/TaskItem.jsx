import { Link } from 'react-router-dom';

const STATUSES = ['todo', 'doing', 'done'];

export default function TaskItem({ task, showCourse, onStatusChange, onDelete }) {
  return (
    <li>
      <strong>{task.title}</strong>
      {showCourse && task.course && (
        <Link to={`/courses/${task.course.id}`}>{task.course.code}</Link>
      )}
      {task.dueDate && <span className="muted">due {task.dueDate.slice(0, 10)}</span>}
      <span className="spacer" />
      <select
        value={task.status}
        onChange={(e) => onStatusChange(task, e.target.value)}
        aria-label={`Status of ${task.title}`}
      >
        {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
      </select>
      <button type="button" onClick={() => onDelete(task)}>Delete</button>
    </li>
  );
}
