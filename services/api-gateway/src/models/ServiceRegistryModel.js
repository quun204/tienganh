const { SERVICES } = require('../config/services.config');

class ServiceRegistryModel {
  static async probeService(key, svc) {
    const start = Date.now();
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 2500);
      const res = await fetch(`${svc.url}/health`, { signal: controller.signal });
      clearTimeout(timeout);
      const latencyMs = Date.now() - start;
      let payload = null;
      try {
        payload = await res.json();
      } catch (_) {}
      return {
        key,
        name: svc.name,
        label: svc.label,
        url: svc.url,
        port: svc.port,
        status: res.ok ? 'online' : 'degraded',
        latencyMs,
        details: payload?.data || null,
      };
    } catch (err) {
      return {
        key,
        name: svc.name,
        label: svc.label,
        url: svc.url,
        port: svc.port,
        status: 'offline',
        latencyMs: Date.now() - start,
        error: err.name === 'AbortError' ? 'Timeout' : err.message,
      };
    }
  }

  static async getAllStatuses() {
    const entries = Object.entries(SERVICES);
    const results = await Promise.all(entries.map(([k, svc]) => this.probeService(k, svc)));
    return results;
  }

  static async fetchJsonSafe(url, timeoutMs = 3000) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), timeoutMs);
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timeout);
      if (!res.ok) return null;
      const body = await res.json();
      return body?.data ?? body;
    } catch (_) {
      return null;
    }
  }

  static async getDashboardSummary() {
    const [listeningStats, vocabStats, skillsStats, toeicOverview, aiStatus, services] = await Promise.all([
      this.fetchJsonSafe(`${SERVICES.listening.url}/stats`),
      this.fetchJsonSafe(`${SERVICES.vocab.url}/stats`),
      this.fetchJsonSafe(`${SERVICES.skills.url}/stats`),
      this.fetchJsonSafe(`${SERVICES.toeic.url}/overview`),
      this.fetchJsonSafe(`${SERVICES.ai.url}/ai/status`),
      this.getAllStatuses(),
    ]);

    return {
      listening: listeningStats || { lessonCount: 0, segmentCount: 0, masteredSegments: 0, avgScore: 0 },
      vocab: vocabStats || { deckCount: 0, wordCount: 0, dueToday: 0, masteredWords: 0 },
      skills: skillsStats || { speakingAttempts: 0, readingAttempts: 0, writingSubmissions: 0, avgWritingScore: 0 },
      toeic: toeicOverview || { totalSets: 0, totalAttempts: 0, estimatedTotal: 0 },
      ai: aiStatus || null,
      services,
    };
  }
}

module.exports = ServiceRegistryModel;
