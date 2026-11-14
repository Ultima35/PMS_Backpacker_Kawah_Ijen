const router = require('express').Router();
const reportController = require('../controllers/reportController');
const authenticate = require('../middleware/auth');
const authorize = require('../middleware/rbac');

router.use(authenticate);

router.get('/daily-cash', reportController.dailyCash);
router.get('/revenue', authorize('ADMIN'), reportController.revenue);
router.get('/occupancy', reportController.occupancy);

module.exports = router;
