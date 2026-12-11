const app = require('./app');
const PORT = Number(process.env.PORT || 4003);

app.listen(PORT, () => {
  console.log(`[skills-service] Running on http://127.0.0.1:${PORT}`);
});
