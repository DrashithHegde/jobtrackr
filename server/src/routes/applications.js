const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const controller = require('../controllers/applicationController');
const { validate, validateObjectId } = require('../middleware/validate');
const { applicationBody, statusBody, listQuery } = require('../validation/applicationSchemas');

const router = express.Router();

router.get('/', validate(listQuery, 'query'), asyncHandler(controller.list));
router.post('/', validate(applicationBody), asyncHandler(controller.create));

// Must be registered before '/:id', otherwise "stats" would be treated as an id (and get a 400).
router.get('/stats', asyncHandler(controller.stats));

router.get('/:id', validateObjectId, asyncHandler(controller.getById));
router.put('/:id', validateObjectId, validate(applicationBody), asyncHandler(controller.update));
router.patch(
  '/:id/status',
  validateObjectId,
  validate(statusBody),
  asyncHandler(controller.updateStatus),
);
router.delete('/:id', validateObjectId, asyncHandler(controller.remove));

module.exports = router;
