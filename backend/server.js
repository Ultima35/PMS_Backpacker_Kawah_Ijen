const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
require('dotenv').config();

const { sequelize } = require('./models');
const { getJwtSecret } = require('./config/jwt');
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
const settingsRoutes = require('./routes/settings');
const analyticsRoutes = require('./routes/analytics');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(helmet());
app.use(cors({
  origin: process.env.CORS_ORIGIN || '*',
}));
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check endpoint
const healthHandler = (req, res) => {
  res.json({
    status: 'ok',
    property: 'Backpacker Kawah Ijen Homestay & Dormitory',
    timestamp: new Date().toISOString()
  });
};
app.get('/api/health', healthHandler);
app.get('/api/v1/health', healthHandler);

// API Routes (Legacy / Standard)
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/units', unitRoutes);
app.use('/api/booking-channels', bookingChannelRoutes);
app.use('/api/guests', guestRoutes);
app.use('/api/reservations', reservationRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/availability', availabilityRoutes);
app.use('/api/tape-chart', availabilityRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/analytics', analyticsRoutes);

// API v1 Routes (Blueprint Specification)
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/units', unitRoutes);
app.use('/api/v1/booking-channels', bookingChannelRoutes);
app.use('/api/v1/guests', guestRoutes);
app.use('/api/v1/reservations', reservationRoutes);
app.use('/api/v1/transactions', transactionRoutes);
app.use('/api/v1/availability', availabilityRoutes);
app.use('/api/v1/tape-chart', availabilityRoutes);
app.use('/api/v1/reports', reportRoutes);
app.use('/api/v1/settings', settingsRoutes);
app.use('/api/v1/analytics', analyticsRoutes);

// Global Error Handler
app.use(errorHandler);

// Database connection & Server initialization
const startServer = async () => {
  try {
    getJwtSecret();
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

if (require.main === module) {
  startServer();
}

module.exports = app;
module.exports.startServer = startServer;
