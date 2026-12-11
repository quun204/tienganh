const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const listeningRoutes = require('./routes/listening.routes');

const app = express();
app.use(cors());
app.use(express.json({ limit: '5mb' }));
app.use(morgan('[:date[iso]] [listening-service] :method :url :status :response-time ms'));

app.use('/', listeningRoutes);

app.use((err, req, res, next) => {
  res.status(err.status || 500).json({
    success: false,
    service: 'listening-service',
    error: err.message || 'Internal Server Error',
  });
});

module.exports = app;
