import { useEffect, useRef, useState } from 'react';
import { BackgroundPattern } from './art/BackgroundPattern';
import { audio } from './audio/AudioEngine';
import { BillStage } from './components/BillStage';
import { Exchange, type HighlightTarget } from './components/Exchange';
import { NextUp } from './components/NextUp';
import { ToastViewport } from './components/ToastViewport';
import { Topbar } from './components/Topbar';
import { AwayModal } from './components/modals/AwayModal';
import { CelebrationModal } from './components/modals/CelebrationModal';
import { HelpModal } from './components/modals/HelpModal';
import { IpoModal } from './components/modals/IpoModal';
import { ResetModal } from './components/modals/ResetModal';
import { SettingsModal } from './components/modals/SettingsModal';
import { StatsModal } from './components/modals/StatsModal';
import type { AwayReport, NextUpSuggestion, TabId } from './game/types';
import { useGame } from './state/GameContext';

type ModalState =
  | { type: 'stats' }
  | { type: 'settings' }
  | { type: 'help' }
  | { type: 'ipo' }
  | { type: 'reset' }
  | { type: 'away'; report: AwayReport }
  | {
      type: 'celebration';
      sharesGained: number;
      newShares: number;
      newMultiplier: number;
      ipos: number;
    };

export default function App() {
  const {
    state,
    awayReport,
    clearAwayReport,
    setSimulationPaused,
    confirmIpo,
    resetProgress,
  } = useGame();

  const [modal, setModal] = useState<ModalState | null>(() =>
    awayReport ? { type: 'away', report: awayReport } : null,
  );
  const [activeTab, setActiveTab] = useState<TabId>(() => (state.ipos > 0 ? 'boost' : 'auto'));
  const [highlight, setHighlight] = useState<HighlightTarget | null>(null);
  const [sheetExpanded, setSheetExpanded] = useState(false);
  const highlightCounterRef = useRef(0);
  const highlightTimerRef = useRef<number | null>(null);

  // Any modal, including the IPO celebration, pauses live simulation.
  useEffect(() => {
    setSimulationPaused(modal !== null);
  }, [modal, setSimulationPaused]);

  // Away reports are credited and saved before this modal opens.
  useEffect(() => {
    if (awayReport) {
      setHighlight(null);
      setModal({ type: 'away', report: awayReport });
    }
  }, [awayReport]);

  useEffect(
    () => () => {
      if (highlightTimerRef.current !== null) window.clearTimeout(highlightTimerRef.current);
    },
    [],
  );

  const clearHighlightTimer = () => {
    if (highlightTimerRef.current !== null) {
      window.clearTimeout(highlightTimerRef.current);
      highlightTimerRef.current = null;
    }
  };

  const closeModal = () => {
    if (modal?.type === 'away') clearAwayReport();
    setModal(null);
  };

  const openHelp = () => {
    audio.play('ui');
    setModal({ type: 'help' });
  };

  const openIpo = () => {
    audio.play('ui');
    setHighlight(null);
    setModal({ type: 'ipo' });
  };

  const handleTabChange = (tab: TabId) => {
    audio.play('ui');
    setActiveTab(tab);
    clearHighlightTimer();
    setHighlight(null);
  };

  const handleShowSuggestion = (suggestion: NextUpSuggestion) => {
    if (suggestion.action === 'ipo') {
      openIpo();
      return;
    }
    if (!suggestion.targetTab || !suggestion.targetId) return;
    audio.play('ui');
    setActiveTab(suggestion.targetTab);
    const token = Date.now() + highlightCounterRef.current;
    highlightCounterRef.current += 1;
    setHighlight({ id: suggestion.targetId, token });
    if (typeof window !== 'undefined' && window.matchMedia('(max-width: 900px)').matches) {
      setSheetExpanded(true);
    }
    clearHighlightTimer();
    highlightTimerRef.current = window.setTimeout(() => {
      highlightTimerRef.current = null;
      setHighlight((current) => (current && current.token === token ? null : current));
    }, 2600);
  };

  const handleConfirmIpo = () => {
    const outcome = confirmIpo();
    if (!outcome) return;
    setHighlight(null);
    setModal({ type: 'celebration', ...outcome });
  };

  const handleCelebrationDone = () => {
    setModal(null);
    window.requestAnimationFrame(() => {
      document
        .querySelector<HTMLElement>('[data-testid="bill-button"]')
        ?.focus({ preventScroll: true });
    });
  };

  const handleResetCancel = () => {
    setModal({ type: 'settings' });
  };

  const handleResetConfirm = () => {
    resetProgress();
    clearHighlightTimer();
    setHighlight(null);
    setActiveTab('auto');
    setSheetExpanded(false);
    setModal(null);
  };

  const modalOpen = modal !== null;

  return (
    <div className="app" inert={modalOpen ? true : undefined}>
      <BackgroundPattern />

      <Topbar
        onOpenStats={() => setModal({ type: 'stats' })}
        onOpenSettings={() => setModal({ type: 'settings' })}
      />

      <div className="workspace">
        <div className="stage-column">
          <NextUp onShow={handleShowSuggestion} onOpenHelp={openHelp} />
          <BillStage blocked={modalOpen} />
        </div>

        {sheetExpanded ? (
          <div
            className="sheet-scrim"
            aria-hidden="true"
            onClick={() => setSheetExpanded(false)}
            data-testid="sheet-scrim"
          />
        ) : null}

        <Exchange
          activeTab={activeTab}
          onTabChange={handleTabChange}
          highlight={highlight}
          onOpenIpo={openIpo}
          sheetExpanded={sheetExpanded}
          onSheetToggle={() => setSheetExpanded((expanded) => !expanded)}
        />
      </div>

      <ToastViewport />

      {modal?.type === 'stats' ? <StatsModal onClose={closeModal} /> : null}
      {modal?.type === 'settings' ? (
        <SettingsModal onClose={closeModal} onReset={() => setModal({ type: 'reset' })} />
      ) : null}
      {modal?.type === 'help' ? <HelpModal onClose={closeModal} /> : null}
      {modal?.type === 'ipo' ? <IpoModal onClose={closeModal} onConfirm={handleConfirmIpo} /> : null}
      {modal?.type === 'reset' ? (
        <ResetModal onCancel={handleResetCancel} onConfirm={handleResetConfirm} />
      ) : null}
      {modal?.type === 'away' ? (
        <AwayModal report={modal.report} onDismiss={closeModal} />
      ) : null}
      {modal?.type === 'celebration' ? (
        <CelebrationModal
          sharesGained={modal.sharesGained}
          newShares={modal.newShares}
          newMultiplier={modal.newMultiplier}
          ipos={modal.ipos}
          onDone={handleCelebrationDone}
        />
      ) : null}
    </div>
  );
}
