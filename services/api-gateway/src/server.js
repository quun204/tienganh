const app = require('./app');
const { GATEWAY_PORT, SERVICES } = require('./config/services.config');

app.listen(GATEWAY_PORT, () => {
  console.log(`[api-gateway] Running on http://127.0.0.1:${GATEWAY_PORT}`);
  Object.values(SERVICES).forEach((s) => {
    console.log(`  -> ${s.mountPath} => ${s.url}`);
  });
});
