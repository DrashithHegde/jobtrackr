const mongoose = require('mongoose');
const { STATUSES } = require('../constants');
const { isNotInFuture } = require('../utils/isNotInFuture');

function isHttpUrl(value) {
  if (!value) return true;
  try {
    const { protocol } = new URL(value);
    return protocol === 'http:' || protocol === 'https:';
  } catch {
    return false;
  }
}

const applicationSchema = new mongoose.Schema(
  {
    company: {
      type: String,
      required: [true, 'Company is required'],
      trim: true,
      minlength: [1, 'Company is required'],
      maxlength: [100, 'Company must be at most 100 characters'],
    },
    role: {
      type: String,
      required: [true, 'Role is required'],
      trim: true,
      minlength: [1, 'Role is required'],
      maxlength: [100, 'Role must be at most 100 characters'],
    },
    status: {
      type: String,
      enum: { values: STATUSES, message: 'Status must be one of: ' + STATUSES.join(', ') },
      default: 'applied',
    },
    appliedDate: {
      type: Date,
      validate: {
        validator: (value) => !value || isNotInFuture(value),
        message: 'Applied date cannot be in the future',
      },
    },
    location: { type: String, trim: true },
    jobUrl: {
      type: String,
      trim: true,
      validate: { validator: isHttpUrl, message: 'Job URL must be a valid http(s) URL' },
    },
    salary: { type: Number, min: [0, 'Salary cannot be negative'] },
    notes: { type: String, maxlength: [2000, 'Notes must be at most 2000 characters'] },
  },
  { timestamps: true },
);

module.exports = mongoose.model('Application', applicationSchema);
