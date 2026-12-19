const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const controller = require('../controllers/applicationController');

const router = express.Router();

router.get('/', asyncHandler(controller.list));
router.post('/', asyncHandler(controller.create));

// Must be registered before '/:id', otherwise "stats" would be treated as an id.
router.get('/stats', asyncHandler(controller.stats));

router.get('/:id', asyncHandler(controller.getById));
router.put('/:id', asyncHandler(controller.update));
router.patch('/:id/status', asyncHandler(controller.updateStatus));
router.delete('/:id', asyncHandler(controller.remove));

module.exports = router;
