const router = require('express').Router();
const reservationController = require('../controllers/reservationController');
const authenticate = require('../middleware/auth');
const authorize = require('../middleware/rbac');

router.use(authenticate);

router.get('/', reservationController.getAll);
router.post('/', reservationController.validateReservation, reservationController.create);
router.get('/:id', reservationController.getById);
router.patch('/:id/check-in', reservationController.checkIn);
router.patch('/:id/check-out', reservationController.checkOut);
router.patch('/:id/cancel', reservationController.cancel);
router.post('/:id/cancel', reservationController.cancel);
router.post('/:id/extend', reservationController.extendStay);
router.patch('/:id/adjust-time', reservationController.adjustTime);
router.post('/:id/room-move', reservationController.roomMove);
router.post('/:id/penalty', reservationController.addPenalty);

module.exports = router;
