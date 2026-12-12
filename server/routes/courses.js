import { Router } from 'express';
import Course from '../models/Course.js';
import Task from '../models/Task.js';
import HttpError from '../middleware/HttpError.js';

const router = Router();

// Only these fields may come from the client (id, createdAt, updatedAt are ignored).
function pickFields(body, fields) {
  const source = body ?? {};
  const result = {};
  for (const field of fields) {
    if (source[field] !== undefined) {
      result[field] = source[field];
    }
  }
  return result;
}

router.get('/', async (req, res) => {
  const courses = await Course.find().sort({ code: 1 });
  res.json(courses);
});

router.get('/:id', async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) {
    throw new HttpError(404, 'Course not found');
  }
  res.json(course);
});

router.post('/', async (req, res) => {
  const course = await Course.create(pickFields(req.body, ['name', 'code']));
  res.status(201).json(course);
});

router.patch('/:id', async (req, res) => {
  const course = await Course.findByIdAndUpdate(
    req.params.id,
    pickFields(req.body, ['name', 'code']),
    { returnDocument: 'after', runValidators: true }
  );
  if (!course) {
    throw new HttpError(404, 'Course not found');
  }
  res.json(course);
});

router.delete('/:id', async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) {
    throw new HttpError(404, 'Course not found');
  }
  if (await Task.exists({ course: course._id })) {
    throw new HttpError(409, 'Cannot delete a course that still has tasks');
  }
  await course.deleteOne();
  res.status(204).end();
});

export default router;
