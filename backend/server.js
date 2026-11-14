const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
require('dotenv').config();

const { sequelize } = require('./models');
const seedInitialData = require('./seeders/initialData');
const errorHandler = require('./middleware/errorHandler');

// Route imports
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const unitRoutes = require('./routes/units');
const bookingChannelRoutes = require('./routes/bookingChannels');
const guestRoutes = require('./routes/guests');
const reservationRoutes = require('./routes/reservations');
const transactionRoutes = require('./routes/transactions');
const availabilityRoutes = require('./routes/availability');
const reportRoutes = require('./routes/reports');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(helmet());
app.use(cors({
  origin: process.env.CORS_ORIGIN || '*',
  credentials: true,
}));
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    property: 'Backpacker Kawah Ijen Homestay & Dormitory',
    timestamp: new Date().toISOString()
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/units', unitRoutes);
app.use('/api/booking-channels', bookingChannelRoutes);
app.use('/api/guests', guestRoutes);
app.use('/api/reservations', reservationRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/availability', availabilityRoutes);
app.use('/api/reports', reportRoutes);

// Global Error Handler
app.use(errorHandler);

// Database connection & Server initialization
const startServer = async () => {
  try {
    await sequelize.authenticate();
    console.log('✅ Database connected successfully to MySQL.');

    // Sync database schema (alter in development to create tables if they do not exist)
    await sequelize.sync({ alter: false });
    console.log('✅ Database schema synchronized.');

    // Run seeders for default data
    await seedInitialData();

    app.listen(PORT, () => {
      console.log(`🚀 PMS BKIHD Backend server running on port ${PORT}`);
    });
  } catch (error) {
    console.error('❌ Unable to connect to the database or start server:', error.message);
    process.exit(1);
  }
};

startServer();

module.exports = app;
