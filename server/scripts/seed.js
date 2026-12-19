// Demo data: clears the applications collection and inserts a realistic set across all statuses.
// Usage: npm run seed   (reads MONGODB_URI from server/.env)
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const mongoose = require('mongoose');
const Application = require('../src/models/Application');
const { STATUSES } = require('../src/constants');
const { dbNameFromUri } = require('../src/utils/dbName');

// Seeding deletes data, so only these databases are allowed.
const ALLOWED_DATABASES = ['jobtrackr', 'jobtrackr_test'];

// Midnight UTC `days` ago, i.e. what a date input would send. Never in the future.
function daysAgo(days) {
  const date = new Date();
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() - days);
  return date;
}

const DEMO_APPLICATIONS = [
  {
    company: 'Northwind Labs',
    role: 'Frontend Developer',
    status: 'interview',
    appliedDate: daysAgo(12),
    location: 'Bengaluru (Hybrid)',
    jobUrl: 'https://careers.northwind.example/jobs/frontend-developer',
    salary: 1800000,
    notes: 'Technical round on Friday. Revise React performance and accessibility.',
  },
  {
    company: 'Bluefin Analytics',
    role: 'Full Stack Engineer (MERN)',
    status: 'applied',
    appliedDate: daysAgo(5),
    location: 'Remote',
    jobUrl: 'https://jobs.bluefin.example/full-stack-engineer',
    salary: 1600000,
    notes: 'Applied through the referral portal. Follow up next week.',
  },
  {
    company: 'Kestrel Health',
    role: 'Backend Developer (Node.js)',
    status: 'offer',
    appliedDate: daysAgo(30),
    location: 'Pune',
    jobUrl: 'https://kestrel.example/careers/backend-node',
    salary: 2000000,
    notes: 'Offer received. Reply by the end of the month.',
  },
  {
    company: 'Orbital Commerce',
    role: 'Software Engineer I',
    status: 'rejected',
    appliedDate: daysAgo(41),
    location: 'Mumbai',
    jobUrl: 'https://orbital.example/jobs/se-1',
    notes: 'Rejected after the system design round. Asked for feedback.',
  },
  {
    company: 'Lumen Fintech',
    role: 'React Developer',
    status: 'wishlist',
    location: 'Hyderabad',
    jobUrl: 'https://lumen.example/careers/react-developer',
    notes: 'Strong product team. Tailor the CV before applying.',
  },
  {
    company: 'Tandem Logistics',
    role: 'Junior Web Developer',
    status: 'applied',
    appliedDate: daysAgo(2),
    location: 'Chennai',
    jobUrl: 'https://tandem.example/jobs/junior-web-developer',
    salary: 900000,
  },
  {
    company: 'Pinecrest Software',
    role: 'Node.js Engineer',
    status: 'interview',
    appliedDate: daysAgo(18),
    location: 'Remote',
    jobUrl: 'https://pinecrest.example/careers/nodejs-engineer',
    salary: 1500000,
    notes: 'HR screen done. Take-home assignment due in 3 days.',
  },
  {
    company: 'Harbor & Co',
    role: 'UI Engineer',
    status: 'wishlist',
    location: 'Bengaluru',
    jobUrl: 'https://harbor.example/jobs/ui-engineer',
    notes: 'Opening expected next quarter.',
  },
];

// Three separate failure cases, each with its own message. None of them prints the URI.
function assertSafeSeedUri(uri) {
  if (!uri || !uri.trim()) {
    throw new Error(
      'MONGODB_URI is not set. Copy server/.env.example to server/.env and fill it in.',
    );
  }
  // Copy-pasted Atlas strings contain <db_password>; a real URI never needs angle brackets.
  if (/[<>]/.test(uri)) {
    throw new Error(
      'MONGODB_URI still contains a <placeholder>. Replace it with the real value and ' +
        'remove the angle brackets (e.g. :<db_password>@ becomes :yourpassword@).',
    );
  }
  const name = dbNameFromUri(uri);
  if (!ALLOWED_DATABASES.includes(name)) {
    throw new Error(
      `Refusing to seed: the database must be one of ${ALLOWED_DATABASES.join(', ')} ` +
        `(found "${name || 'none'}"). The URI is not printed.`,
    );
  }
}

// Replaces all applications with the demo set; returns counts per status.
async function seedDatabase() {
  await Application.deleteMany({});
  const inserted = await Application.insertMany(DEMO_APPLICATIONS);

  const counts = Object.fromEntries(STATUSES.map((status) => [status, 0]));
  for (const { status } of inserted) counts[status] += 1;
  return { total: inserted.length, counts };
}

async function main() {
  const uri = process.env.MONGODB_URI;
  assertSafeSeedUri(uri);

  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  try {
    const { total, counts } = await seedDatabase();
    const summary = STATUSES.map((status) => `${status} ${counts[status]}`).join(', ');
    console.log(`Seeded ${total} applications (${summary}).`);
  } finally {
    await mongoose.disconnect();
  }
}

if (require.main === module) {
  main().catch((err) => {
    // Driver errors can echo the connection string; never print it.
    const uri = process.env.MONGODB_URI;
    const message = uri ? String(err.message).split(uri).join('<MONGODB_URI>') : err.message;
    console.error(`Seed failed: ${message}`);
    process.exitCode = 1;
  });
}

module.exports = { DEMO_APPLICATIONS, seedDatabase, assertSafeSeedUri };
