const express = require('express');
const router = express.Router();
const settingsController = require('../controllers/settingsController');
const authenticate = require('../middleware/auth');
const authorize = require('../middleware/rbac');

// All settings routes require authentication
router.use(authenticate);

// View settings (Staff & Admin)
router.get('/', settingsController.getSettings);

// Update settings (Admin only)
router.put('/', authorize('ADMIN'), settingsController.updateSettings);
router.put('/units/:id', authorize('ADMIN'), settingsController.updateUnit);
router.put('/channels/:id', authorize('ADMIN'), settingsController.updateChannel);

module.exports = router;
