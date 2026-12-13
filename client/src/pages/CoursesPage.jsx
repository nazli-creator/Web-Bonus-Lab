import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { listCourses, createCourse, deleteCourse } from '../api/courses.js';
import StatusMessage from '../components/StatusMessage.jsx';

export default function CoursesPage() {
  const [courses, setCourses] = useState([]);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    listCourses()
      .then(setCourses)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  async function handleCreate(event) {
    event.preventDefault();
    setError(null);
    try {
      const course = await createCourse({ name, code });
      setCourses((prev) => [...prev, course]);
      setName('');
      setCode('');
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(course) {
    setError(null);
    try {
      await deleteCourse(course.id);
      setCourses((prev) => prev.filter((c) => c.id !== course.id));
    } catch (err) {
      setError(err.message); // e.g. "Cannot delete a course that still has tasks"
    }
  }

  return (
    <>
      <h1>Courses</h1>
      <form onSubmit={handleCreate}>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Course name" aria-label="Course name" />
        <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Code (WEB101)" aria-label="Course code" />
        <button type="submit">Add course</button>
      </form>

      <StatusMessage loading={loading} error={error} />
      <ul>
        {courses.map((course) => (
          <li key={course.id}>
            <Link to={`/courses/${course.id}`}>{course.code} - {course.name}</Link>
            <span className="spacer" />
            <button type="button" onClick={() => handleDelete(course)}>Delete</button>
          </li>
        ))}
      </ul>
    </>
  );
}
