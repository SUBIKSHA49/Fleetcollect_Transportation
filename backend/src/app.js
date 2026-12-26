const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const authRoutes = require('./routes/authRoutes');
const vehicleRoutes = require('./routes/vehicleRoutes');
const collectionRoutes = require('./routes/collectionRoutes');
const excelRoutes = require('./routes/excelRoutes');
const masterRoutes = require('./routes/masterRoutes');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

function createApp() {
  const app = express();

  app.use(helmet({ crossOriginResourcePolicy: false }));

  const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((o) => o.trim());

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(null, true);
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));

  app.get('/api/health', (req, res) => {
    res.status(200).json({
      success: true,
      service: 'Vehicle Collection & Material Management API',
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/vehicles', vehicleRoutes);
  app.use('/api/collections', collectionRoutes);
  app.use('/api/excel', excelRoutes);
  app.use('/api/masters', masterRoutes);

  // Serve built frontend in single-host production deployments
  const frontendDistPath = path.resolve(__dirname, '../../frontend/dist');
  const frontendIndex = path.join(frontendDistPath, 'index.html');
  if (process.env.NODE_ENV === 'production' && fs.existsSync(frontendIndex)) {
    app.use(express.static(frontendDistPath));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) return next();
      return res.sendFile(frontendIndex);
    });
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };

