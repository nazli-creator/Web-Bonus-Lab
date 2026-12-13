import { Link, Route, Routes } from 'react-router-dom';
import TasksPage from './pages/TasksPage.jsx';
import CoursesPage from './pages/CoursesPage.jsx';
import CoursePage from './pages/CoursePage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';

export default function App() {
  return (
    <>
      <nav>
        <strong>Study Tracker</strong>
        <Link to="/">Tasks</Link>
        <Link to="/courses">Courses</Link>
      </nav>
      <main>
        <Routes>
          <Route path="/" element={<TasksPage />} />
          <Route path="/courses" element={<CoursesPage />} />
          <Route path="/courses/:id" element={<CoursePage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
    </>
  );
}
