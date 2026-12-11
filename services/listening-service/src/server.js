const app = require('./app');
const PORT = Number(process.env.PORT || 4001);

app.listen(PORT, () => {
  console.log(`[listening-service] Running on http://127.0.0.1:${PORT}`);
});
