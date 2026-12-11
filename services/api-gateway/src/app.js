const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const gatewayRoutes = require('./routes/gateway.routes');

const app = express();

app.use(cors());
app.use(morgan('[:date[iso]] [api-gateway] :method :url :status :response-time ms'));
app.use(gatewayRoutes);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    service: 'api-gateway',
    error: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

module.exports = app;
