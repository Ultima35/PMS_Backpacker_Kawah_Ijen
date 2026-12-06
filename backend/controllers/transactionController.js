const { Transaction, Reservation, User } = require('../models');
const { Op } = require('sequelize');
const { body, validationResult } = require('express-validator');

exports.validateTransaction = [
  body('transaction_type').isIn(['PAYMENT', 'REFUND', 'REFUND_OUT', 'ADD_ON', 'PENALTY', 'OPERATIONAL_EXPENSE']).withMessage('Invalid transaction type.'),
  body('amount').isDecimal().withMessage('Valid amount is required.'),
  body('cash_flow_direction').isIn(['CASH_IN', 'CASH_OUT']).withMessage('Invalid cash flow direction.'),
  body('payment_method').isIn(['CASH', 'TRANSFER', 'TRANSFER_BCA', 'QRIS', 'OTA_VCC', 'OTA_SETTLEMENT']).withMessage('Invalid payment method.'),
];

exports.create = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { reservation_id, transaction_type, amount, cash_flow_direction, payment_method, notes } = req.body;

    // Validate reservation if provided
    if (reservation_id) {
      const reservation = await Reservation.findByPk(reservation_id);
      if (!reservation) {
        return res.status(404).json({ success: false, message: 'Reservation not found.' });
      }
    }

    const transaction = await Transaction.create({
      reservation_id: reservation_id || null,
      user_id: req.user.id,
      transaction_type,
      amount: parseFloat(amount),
      cash_flow_direction,
      payment_method,
      notes,
    });

    // If it's a payment for a reservation, update payment_status
    if (reservation_id && transaction_type === 'PAYMENT') {
      const reservation = await Reservation.findByPk(reservation_id);
      const allPayments = await Transaction.findAll({
        where: {
          reservation_id,
          transaction_type: 'PAYMENT',
          cash_flow_direction: 'CASH_IN',
        },
      });
      const totalPaid = allPayments.reduce((sum, t) => sum + parseFloat(t.amount), 0);

      if (totalPaid >= parseFloat(reservation.gross_room_amount) && parseFloat(reservation.gross_room_amount) > 0) {
        await reservation.update({ payment_status: 'PAID' });
      } else if (totalPaid > 0) {
        await reservation.update({ payment_status: 'PARTIAL_DP' });
      }
    }

    res.status(201).json({ success: true, data: transaction });
  } catch (error) {
    next(error);
  }
};

exports.createExpense = async (req, res, next) => {
  try {
    const { amount, payment_method, notes } = req.body;
    if (!amount || isNaN(amount)) {
      return res.status(400).json({ success: false, message: 'Valid amount is required.' });
    }
    const transaction = await Transaction.create({
      reservation_id: null,
      user_id: req.user.id,
      transaction_type: 'OPERATIONAL_EXPENSE',
      amount: parseFloat(amount),
      cash_flow_direction: 'CASH_OUT',
      payment_method: payment_method || 'CASH',
      notes: notes || 'Biaya Operasional (BOP)',
    });
    res.status(201).json({ success: true, message: 'Biaya operasional berhasil dicatat.', data: transaction });
  } catch (error) {
    next(error);
  }
};

exports.getAll = async (req, res, next) => {
  try {
    const { date, start_date, end_date, type, reservation_id } = req.query;
    const where = {};

    if (type) where.transaction_type = type;
    if (reservation_id) where.reservation_id = reservation_id;
    if (date) {
      where.created_at = { [Op.between]: [new Date(date + ' 00:00:00'), new Date(date + ' 23:59:59')] };
    } else if (start_date && end_date) {
      where.created_at = { [Op.between]: [new Date(start_date + ' 00:00:00'), new Date(end_date + ' 23:59:59')] };
    } else if (start_date) {
      where.created_at = { [Op.gte]: new Date(start_date + ' 00:00:00') };
    } else if (end_date) {
      where.created_at = { [Op.lte]: new Date(end_date + ' 23:59:59') };
    }

    const transactions = await Transaction.findAll({
      where,
      include: [
        { model: Reservation, as: 'reservation', attributes: ['id', 'booking_code'] },
        { model: User, as: 'user', attributes: ['id', 'name', 'username'] },
      ],
      order: [['created_at', 'DESC']],
    });

    res.json({ success: true, data: transactions });
  } catch (error) {
    next(error);
  }
};

exports.delete = async (req, res, next) => {
  try {
    const transaction = await Transaction.findByPk(req.params.id);
    if (!transaction) {
      return res.status(404).json({ success: false, message: 'Transaction not found.' });
    }

    await transaction.destroy();
    res.json({ success: true, message: 'Transaction deleted.' });
  } catch (error) {
    next(error);
  }
};
