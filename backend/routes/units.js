const router = require('express').Router();
const unitController = require('../controllers/unitController');
const authenticate = require('../middleware/auth');

router.use(authenticate);

router.get('/', unitController.getAll);
router.get('/:id', unitController.getById);

module.exports = router;
