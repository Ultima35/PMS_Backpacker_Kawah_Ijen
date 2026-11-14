const router = require('express').Router();
const guestController = require('../controllers/guestController');
const authenticate = require('../middleware/auth');

router.use(authenticate);

router.get('/', guestController.getAll);
router.get('/:id', guestController.getById);
router.post('/', guestController.validateGuest, guestController.create);
router.put('/:id', guestController.update);

module.exports = router;
