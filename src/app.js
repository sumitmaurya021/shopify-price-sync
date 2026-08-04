const express = require('express');
const webhookRoutes = require('./routes/webhookRoutes');

const app = express();

// Webhook data body parse hone se pehle raw bytes chahiye hote hain signature verify karne ke liye
app.use(express.json({
  verify: (req, res, buf) => {
    req.rawBody = buf;
  }
}));

// API Routes
app.use('/webhooks', webhookRoutes);

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).send('OK');
});

module.exports = app;
