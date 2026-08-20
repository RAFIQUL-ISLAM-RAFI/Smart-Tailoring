require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');

const { getPool } = require('./config/database');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');

const app = express();
const PORT = process.env.PORT || 4000;

app.use(helmet());
app.use(cors({ origin: process.env.CORS_ORIGIN || '*' }));
app.use(express.json());
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// --- API routes ---
app.use('/api/customers', require('./routes/customers'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/employees', require('./routes/employees'));
app.use('/api/fabrics', require('./routes/fabrics'));
app.use('/api/designs', require('./routes/designs'));
app.use('/api/order-statuses', require('./routes/orderStatuses'));
app.use('/api/payments', require('./routes/payments'));
app.use('/api/deliveries', require('./routes/deliveries'));
app.use('/api/measurements', require('./routes/measurements'));
app.use('/api/dashboard', require('./routes/dashboard'));
app.use('/api/search', require('./routes/search'));

app.get('/api/health', async (req, res) => {
  try {
    await getPool();
    res.json({ success: true, message: 'API and database connection healthy.' });
  } catch (err) {
    res.status(503).json({ success: false, message: 'Database connection failed.' });
  }
});

// --- Serve the frontend (static build) ---
const frontendPath = path.join(__dirname, '..', 'frontend');
app.use(express.static(frontendPath));
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api')) return next();
  res.sendFile(path.join(frontendPath, 'index.html'));
});

app.use(notFoundHandler);
app.use(errorHandler);

async function start() {
  try {
    await getPool();
  } catch (err) {
    console.error('Starting without a verified database connection. API calls will fail until DB is reachable.');
  }
  app.listen(PORT, () => {
    console.log(`THREADLINE API running on http://localhost:${PORT}`);
  });
}

start();
