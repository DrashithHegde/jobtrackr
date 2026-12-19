const Application = require('../models/Application');
const ApiError = require('../utils/ApiError');
const escapeRegex = require('../utils/escapeRegex');
const { STATUSES, SORT_OPTIONS, DEFAULT_SORT, EDITABLE_FIELDS } = require('../constants');

function pickEditable(body) {
  const fields = {};
  for (const key of EDITABLE_FIELDS) {
    if (body[key] !== undefined) fields[key] = body[key];
  }
  return fields;
}

// Only whitelisted values are turned into a Mongo filter/sort; anything else is ignored here
// (the query validator rejects unknown values with a 400 before we get this far).
function buildListQuery({ status, search, sort }) {
  const filter = {};
  if (STATUSES.includes(status)) filter.status = status;

  if (typeof search === 'string' && search.trim()) {
    const pattern = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [{ company: pattern }, { role: pattern }];
  }

  const sortBy = SORT_OPTIONS[sort] ? SORT_OPTIONS[sort] : SORT_OPTIONS[DEFAULT_SORT];
  return { filter, sortBy };
}

async function findOr404(id) {
  const application = await Application.findById(id);
  if (!application) throw ApiError.notFound('Application not found');
  return application;
}

async function list(req, res) {
  const { filter, sortBy } = buildListQuery(req.query);
  const applications = await Application.find(filter).sort(sortBy);
  res.json({ data: applications });
}

async function getById(req, res) {
  res.json({ data: await findOr404(req.params.id) });
}

async function create(req, res) {
  const application = await Application.create(pickEditable(req.body));
  res.status(201).json({ data: application });
}

// PUT replaces the editable fields: optional fields left out are cleared.
// Status is kept if omitted, because it has its own PATCH endpoint.
async function update(req, res) {
  const application = await findOr404(req.params.id);
  const fields = pickEditable(req.body);

  for (const key of EDITABLE_FIELDS) {
    if (key === 'status' && fields.status === undefined) continue;
    application.set(key, fields[key]);
  }

  await application.save();
  res.json({ data: application });
}

async function updateStatus(req, res) {
  const application = await Application.findByIdAndUpdate(
    req.params.id,
    { status: req.body.status },
    { returnDocument: 'after', runValidators: true },
  );
  if (!application) throw ApiError.notFound('Application not found');
  res.json({ data: application });
}

async function remove(req, res) {
  const application = await Application.findByIdAndDelete(req.params.id);
  if (!application) throw ApiError.notFound('Application not found');
  res.status(204).end();
}

// Counts per status, zero-filled so the client always gets all five keys.
async function stats(req, res) {
  const groups = await Application.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]);

  const counts = Object.fromEntries(STATUSES.map((status) => [status, 0]));
  for (const { _id, count } of groups) {
    if (_id in counts) counts[_id] = count;
  }
  const total = Object.values(counts).reduce((sum, n) => sum + n, 0);

  res.json({ data: { counts, total } });
}

module.exports = { list, getById, create, update, updateStatus, remove, stats };
