const app = require('./app');
const PORT = Number(process.env.PORT || 4002);

app.listen(PORT, () => {
  console.log(`[vocab-service] Running on http://127.0.0.1:${PORT}`);
});
