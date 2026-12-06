const router = require('express').Router();
const transactionController = require('../controllers/transactionController');
const authenticate = require('../middleware/auth');
const authorize = require('../middleware/rbac');

router.use(authenticate);

router.post('/', transactionController.validateTransaction, transactionController.create);
router.post('/expense', transactionController.createExpense);
router.get('/', transactionController.getAll);
router.delete('/:id', authorize('ADMIN'), transactionController.delete);

module.exports = router;
