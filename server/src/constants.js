const STATUSES = ['wishlist', 'applied', 'interview', 'offer', 'rejected'];

// Whitelisted sort keys -> Mongo sort objects. Raw query values never reach Mongo.
// createdAt is the tie-breaker so ordering is stable when appliedDate is equal or missing.
const SORT_OPTIONS = {
  createdAt: { createdAt: 1 },
  '-createdAt': { createdAt: -1 },
  appliedDate: { appliedDate: 1, createdAt: -1 },
  '-appliedDate': { appliedDate: -1, createdAt: -1 },
};

const DEFAULT_SORT = '-createdAt';

// Fields a client may set on create/update (everything else is ignored).
const EDITABLE_FIELDS = [
  'company',
  'role',
  'status',
  'appliedDate',
  'location',
  'jobUrl',
  'salary',
  'notes',
];

module.exports = { STATUSES, SORT_OPTIONS, DEFAULT_SORT, EDITABLE_FIELDS };
