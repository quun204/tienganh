import React, { useEffect, useState } from 'react';
import { api } from './api/client';
import { AiStatusDrawer } from './components/AiStatusDrawer';
import { GlobalSelectionTranslator } from './components/GlobalSelectionTranslator';
import { Layout } from './components/Layout';
import { DashboardPage } from './pages/DashboardPage';
import { GamesPage } from './pages/GamesPage';
import { ListeningPage } from './pages/ListeningPage';
import { ReadingPage } from './pages/ReadingPage';
import { SpeakingPage } from './pages/SpeakingPage';
import { ToeicPage } from './pages/ToeicPage';
import { VocabularyPage } from './pages/VocabularyPage';
import { WritingPage } from './pages/WritingPage';
import type { DashboardSummary, PageKey } from './types';

export function App() {
  const [activePage, setActivePage] = useState<PageKey>('toeic');
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [highlightTranslateEnabled, setHighlightTranslateEnabled] = useState(true);
  const [toastMsg, setToastMsg] = useState<string>('');

  const showToast = (msg: string) => {
    setToastMsg(msg);
  };

  useEffect(() => {
    if (!toastMsg) return;
    const t = window.setTimeout(() => setToastMsg(''), 4000);
    return () => window.clearTimeout(t);
  }, [toastMsg]);

  const refreshSummary = async () => {
    try {
      const data = await api.getDashboardSummary();
      setSummary(data);
    } catch (_) {}
  };

  useEffect(() => {
    refreshSummary();
    const interval = window.setInterval(refreshSummary, 25000);
    return () => window.clearInterval(interval);
  }, []);

  return (
    <>
      <Layout
        activePage={activePage}
        onNavigate={(p) => {
          setActivePage(p);
          refreshSummary();
        }}
        services={summary?.services || []}
        aiStatus={summary?.ai || null}
        highlightTranslateEnabled={highlightTranslateEnabled}
        onToggleHighlightTranslate={() => {
          setHighlightTranslateEnabled((v) => {
            const next = !v;
            showToast(next ? 'Đã BẬT dịch AI tức thì khi bôi đen từ/cụm từ!' : 'Đã TẮT dịch khi bôi đen.');
            return next;
          });
        }}
        onOpenAiModal={() => setAiModalOpen(true)}
      >
        {activePage === 'dashboard' && (
          <DashboardPage
            summary={summary}
            onNavigate={setActivePage}
            onRefresh={refreshSummary}
            onOpenAiModal={() => setAiModalOpen(true)}
          />
        )}
        {activePage === 'listening' && <ListeningPage onToast={showToast} />}
        {activePage === 'toeic' && <ToeicPage onToast={showToast} />}
        {activePage === 'vocab' && <VocabularyPage onToast={showToast} />}
        {activePage === 'speaking' && <SpeakingPage onToast={showToast} />}
        {activePage === 'reading' && <ReadingPage onToast={showToast} />}
        {activePage === 'writing' && <WritingPage onToast={showToast} />}
        {activePage === 'games' && <GamesPage onToast={showToast} />}
      </Layout>

      <GlobalSelectionTranslator enabled={highlightTranslateEnabled} onToast={showToast} />

      <AiStatusDrawer
        open={aiModalOpen}
        onClose={() => setAiModalOpen(false)}
        aiStatus={summary?.ai || null}
        onRefresh={refreshSummary}
        onToast={showToast}
      />

      {toastMsg && <div className="toast">{toastMsg}</div>}
    </>
  );
}

export default App;
