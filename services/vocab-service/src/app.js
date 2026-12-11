const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const { seedIfEmpty } = require('./config/seed');
const vocabRoutes = require('./routes/vocab.routes');

seedIfEmpty();

const app = express();
app.use(cors());
app.use(express.json({ limit: '2mb' }));
app.use(morgan('[:date[iso]] [vocab-service] :method :url :status :response-time ms'));

app.use('/', vocabRoutes);

module.exports = app;
