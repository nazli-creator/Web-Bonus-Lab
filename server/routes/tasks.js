import { Router } from 'express';
import Task, { TASK_STATUSES } from '../models/Task.js';
import Course from '../models/Course.js';
import HttpError from '../middleware/HttpError.js';

const router = Router();

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;
const OBJECT_ID = /^[a-f\d]{24}$/i;
const POSITIVE_INT = /^\d+$/;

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

// Reads and checks ?status, ?course, ?page, ?limit. Collects every problem.
function parseListQuery(query) {
  const details = [];
  const filter = {};

  if (query.status !== undefined) {
    if (typeof query.status !== 'string' || !TASK_STATUSES.includes(query.status)) {
      details.push({ field: 'status', message: `status must be one of ${TASK_STATUSES.join(', ')}` });
    } else {
      filter.status = query.status;
    }
  }

  if (query.course !== undefined) {
    if (typeof query.course !== 'string' || !OBJECT_ID.test(query.course)) {
      details.push({ field: 'course', message: 'course must be a valid course id' });
    } else {
      filter.course = query.course;
    }
  }

  let page = DEFAULT_PAGE;
  if (query.page !== undefined) {
    if (typeof query.page !== 'string' || !POSITIVE_INT.test(query.page) || Number(query.page) < 1) {
      details.push({ field: 'page', message: 'page must be a positive integer' });
    } else {
      page = Number(query.page);
    }
  }

  let limit = DEFAULT_LIMIT;
  if (query.limit !== undefined) {
    const n = Number(query.limit);
    if (typeof query.limit !== 'string' || !POSITIVE_INT.test(query.limit) || n < 1 || n > MAX_LIMIT) {
      details.push({ field: 'limit', message: `limit must be an integer from 1 to ${MAX_LIMIT}` });
    } else {
      limit = n;
    }
  }

  if (details.length > 0) {
    throw new HttpError(400, 'Invalid query parameters', details);
  }
  return { filter, page, limit };
}

router.get('/', async (req, res) => {
  const { filter, page, limit } = parseListQuery(req.query);

  const [items, total] = await Promise.all([
    Task.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('course', 'name code'),
    Task.countDocuments(filter),
  ]);

  res.json({ items, page, limit, total });
});

router.get('/:id', async (req, res) => {
  const task = await Task.findById(req.params.id).populate('course', 'name code');
  if (!task) {
    throw new HttpError(404, 'Task not found');
  }
  res.json(task);
});

router.post('/', async (req, res) => {
  const data = pickFields(req.body, ['title', 'course', 'status', 'dueDate']);

  // A missing course is a validation error (400, from the schema below);
  // a well-formed but unknown course is a 404.
  if (data.course !== undefined && !(await Course.exists({ _id: data.course }))) {
    throw new HttpError(404, 'Course not found: the course for this task does not exist');
  }

  const task = await Task.create(data);
  await task.populate('course', 'name code');
  res.status(201).json(task);
});

router.patch('/:id', async (req, res) => {
  const task = await Task.findByIdAndUpdate(
    req.params.id,
    pickFields(req.body, ['title', 'status', 'dueDate']),
    { returnDocument: 'after', runValidators: true }
  ).populate('course', 'name code');
  if (!task) {
    throw new HttpError(404, 'Task not found');
  }
  res.json(task);
});

router.delete('/:id', async (req, res) => {
  const task = await Task.findByIdAndDelete(req.params.id);
  if (!task) {
    throw new HttpError(404, 'Task not found');
  }
  res.status(204).end();
});

export default router;
