import mongoose from 'mongoose';
import config from './config.js';
import Course from './models/Course.js';
import Task from './models/Task.js';

// Idempotent: upserts by course code and by (course, title), so running it
// repeatedly never creates duplicates.
const courses = [
  { name: 'Web Programming', code: 'WEB101' },
  { name: 'Databases', code: 'DB201' },
  { name: 'Computer Networks', code: 'NET301' },
];

const tasks = [
  { course: 'WEB101', title: 'Finish the Express routers lab', status: 'doing' },
  { course: 'WEB101', title: 'Read the React Router chapter', status: 'todo' },
  { course: 'WEB101', title: 'Set up Docker Compose', status: 'done' },
  { course: 'DB201', title: 'Practise Mongoose queries', status: 'todo' },
  { course: 'DB201', title: 'Design the ER diagram', status: 'done' },
  { course: 'NET301', title: 'Revise the TCP handshake', status: 'todo' },
];

async function seed() {
  await mongoose.connect(config.mongodbUri, { serverSelectionTimeoutMS: 5000 });
  await Course.init();

  const byCode = new Map();
  for (const { name, code } of courses) {
    const doc = await Course.findOneAndUpdate(
      { code },
      { $setOnInsert: { name, code } },
      { upsert: true, returnDocument: 'after', runValidators: true }
    );
    byCode.set(code, doc);
  }

  for (const { course, title, status } of tasks) {
    await Task.updateOne(
      { course: byCode.get(course)._id, title },
      { $setOnInsert: { status } },
      { upsert: true }
    );
  }

  console.log(`Seed finished: ${await Course.countDocuments()} courses, ${await Task.countDocuments()} tasks`);
}

try {
  await seed();
} catch (err) {
  console.error('Seeding failed:', err.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
