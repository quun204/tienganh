const SERVICES = {
  listening: {
    name: 'listening-service',
    label: 'Listening & Audio Segmentation',
    port: Number(process.env.LISTENING_PORT || 4001),
    url: process.env.LISTENING_SERVICE_URL || 'http://127.0.0.1:4001',
    mountPath: '/api/listening',
  },
  vocab: {
    name: 'vocab-service',
    label: 'Vocabulary & SRS',
    port: Number(process.env.VOCAB_PORT || 4002),
    url: process.env.VOCAB_SERVICE_URL || 'http://127.0.0.1:4002',
    mountPath: '/api/vocab',
  },
  skills: {
    name: 'skills-service',
    label: 'Speaking, Reading & Writing',
    port: Number(process.env.SKILLS_PORT || 4003),
    url: process.env.SKILLS_SERVICE_URL || 'http://127.0.0.1:4003',
    mountPath: '/api/skills',
  },
  toeic: {
    name: 'toeic-service',
    label: 'TOEIC Exam Prep (Parts 1–7)',
    port: Number(process.env.TOEIC_PORT || 4004),
    url: process.env.TOEIC_SERVICE_URL || 'http://127.0.0.1:4004',
    mountPath: '/api/toeic',
  },
  ai: {
    name: 'gemini-ai-service',
    label: 'Gemini AI API',
    port: Number(process.env.AI_PORT || 5001),
    url: process.env.AI_SERVICE_URL || 'http://127.0.0.1:5001',
    mountPath: '/api/ai',
  },
};

module.exports = {
  GATEWAY_PORT: Number(process.env.GATEWAY_PORT || 4000),
  SERVICES,
};
