const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');
const { SERVICES } = require('../config/services.config');
const GatewayController = require('../controllers/GatewayController');

const router = express.Router();

router.get('/health', GatewayController.health);
router.get('/api/health', GatewayController.health);
router.get('/api/services/status', GatewayController.servicesStatus);
router.get('/api/dashboard/summary', GatewayController.dashboardSummary);

const buildProxy = (target, extraOptions = {}) =>
  createProxyMiddleware({
    target,
    changeOrigin: true,
    proxyTimeout: 300000, // 5 min for large audio Whisper transcription on first model download
    timeout: 300000,
    ...extraOptions,
    on: {
      error: (err, req, res) => {
        if (!res.headersSent) {
          res.status(502).json({
            success: false,
            service: 'api-gateway',
            error: `Downstream service unavailable (${target}): ${err.message}`,
          });
        }
      },
    },
  });

// Mount proxies before any body parser so multipart uploads and Range streams pass through untouched
router.use('/api/listening', buildProxy(SERVICES.listening.url));
router.use('/api/vocab', buildProxy(SERVICES.vocab.url));
router.use('/api/skills', buildProxy(SERVICES.skills.url));
router.use('/api/toeic', buildProxy(SERVICES.toeic.url));
router.use(
  '/api/ai',
  buildProxy(SERVICES.ai.url, {
    pathRewrite: (path) => `/ai${path}`,
  })
);

module.exports = router;
