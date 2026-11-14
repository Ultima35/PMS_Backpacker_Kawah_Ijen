const router = require('express').Router();
const userController = require('../controllers/userController');
const authenticate = require('../middleware/auth');
const authorize = require('../middleware/rbac');

router.use(authenticate);
router.use(authorize('ADMIN'));

router.get('/', userController.getAll);
router.post('/', userController.validateUser, userController.create);
router.put('/:id', userController.update);
router.patch('/:id/toggle-active', userController.toggleActive);

module.exports = router;
