const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const { seedIfEmpty } = require('./config/seed');
const toeicRoutes = require('./routes/toeic.routes');

seedIfEmpty();

const app = express();
app.use(cors());
app.use(express.json({ limit: '5mb' }));
app.use(morgan('[:date[iso]] [toeic-service] :method :url :status :response-time ms'));

app.use('/', toeicRoutes);

module.exports = app;
