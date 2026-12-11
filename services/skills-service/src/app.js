const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const { seedIfEmpty } = require('./config/seed');
const skillsRoutes = require('./routes/skills.routes');

seedIfEmpty();

const app = express();
app.use(cors());
app.use(express.json({ limit: '5mb' }));
app.use(morgan('[:date[iso]] [skills-service] :method :url :status :response-time ms'));

app.use('/', skillsRoutes);

module.exports = app;
