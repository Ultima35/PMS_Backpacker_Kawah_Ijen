const router = require('express').Router();
const availabilityController = require('../controllers/availabilityController');
const authenticate = require('../middleware/auth');

router.use(authenticate);

router.get('/', availabilityController.getAvailability);

module.exports = router;
