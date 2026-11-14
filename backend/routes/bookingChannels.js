const router = require('express').Router();
const bookingChannelController = require('../controllers/bookingChannelController');
const authenticate = require('../middleware/auth');

router.use(authenticate);

router.get('/', bookingChannelController.getAll);

module.exports = router;
