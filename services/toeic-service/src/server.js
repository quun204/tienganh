const app = require('./app');
const PORT = Number(process.env.PORT || 4004);

app.listen(PORT, () => {
  console.log(`[toeic-service] Running on http://127.0.0.1:${PORT}`);
});
