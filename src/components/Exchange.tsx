import {
  useEffect,
  useMemo,
  useRef,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import { AUTO_TAB_ORDER, CLICK_UPGRADES } from '../game/content';
import { allCashMultiplier, clamp, isItemUnlocked } from '../game/economy';
import { previewIpo, shouldShowIpoFooter } from '../game/engine';
import {
  formatMoney,
  formatMoneyCeil,
  formatMultiplier,
  formatPercent,
  formatWhole,
} from '../game/format';
import type { GameState, GeneratorId, ItemCategory, TabId, UpgradeId } from '../game/types';
import { useGame } from '../state/GameContext';
import { BulkSelector } from './BulkSelector';
import { Icon, type IconName } from './Icon';
import { LockedTeaserCard, ShopCard } from './ShopCard';

interface ShopEntry {
  category: ItemCategory;
  itemId: GeneratorId | UpgradeId;
  locked: boolean;
}

interface TabDef {
  id: TabId;
  label: string;
  icon: IconName;
}

const TABS: readonly TabDef[] = [
  { id: 'boost', label: 'Boost Clicks', icon: 'cursorClick' },
  { id: 'auto', label: 'Auto Income', icon: 'coinStack' },
];

function buildEntries(state: GameState, tab: TabId): ShopEntry[] {
  const ordered: Array<{ category: ItemCategory; itemId: GeneratorId | UpgradeId }> =
    tab === 'boost'
      ? CLICK_UPGRADES.map((upgrade) => ({ category: 'click' as const, itemId: upgrade.id }))
      : AUTO_TAB_ORDER.map((id) =>
          id === 'operationsTeam'
            ? { category: 'auto' as const, itemId: id }
            : { category: 'generator' as const, itemId: id },
        );

  const unlocked: ShopEntry[] = [];
  let firstLocked: ShopEntry | null = null;
  for (const item of ordered) {
    if (isItemUnlocked(state, item.category, item.itemId)) {
      unlocked.push({ ...item, locked: false });
    } else if (firstLocked === null) {
      firstLocked = { ...item, locked: true };
    }
  }
  return firstLocked ? [...unlocked, firstLocked] : unlocked;
}

export interface HighlightTarget {
  id: GeneratorId | UpgradeId;
  token: number;
}

interface ExchangeProps {
  activeTab: TabId;
  onTabChange(tab: TabId): void;
  highlight: HighlightTarget | null;
  onOpenIpo(): void;
  sheetExpanded: boolean;
  onSheetToggle(): void;
}

export function Exchange({
  activeTab,
  onTabChange,
  highlight,
  onOpenIpo,
  sheetExpanded,
  onSheetToggle,
}: ExchangeProps) {
  const { state, toasts, tabDots, markTabViewed, motionMinimal } = useGame();
  const panelRef = useRef<HTMLDivElement | null>(null);
  const tabRefs = useRef<Partial<Record<TabId, HTMLButtonElement | null>>>({});

  const entries = useMemo(() => buildEntries(state, activeTab), [state, activeTab]);
  const receipts = toasts.filter((toast) => toast.kind === 'receipt').slice(-2);
  const ipo = previewIpo(state);
  const showIpo = shouldShowIpoFooter(state);

  useEffect(() => {
    markTabViewed(activeTab);
  }, [activeTab, tabDots, markTabViewed]);

  useEffect(() => {
    if (highlight) return;
    if (panelRef.current) panelRef.current.scrollTop = 0;
  }, [activeTab, highlight]);

  useEffect(() => {
    if (!highlight) return undefined;
    const frame = window.requestAnimationFrame(() => {
      const node = panelRef.current?.querySelector<HTMLElement>(`[data-card-id="${highlight.id}"]`);
      node?.scrollIntoView({
        block: 'nearest',
        behavior: motionMinimal ? 'auto' : 'smooth',
      });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [activeTab, highlight, sheetExpanded, motionMinimal]);

  const handleTabKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>, current: TabId) => {
    const currentIndex = TABS.findIndex((tab) => tab.id === current);
    let nextIndex: number | null = null;
    if (event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % TABS.length;
    else if (event.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + TABS.length) % TABS.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = TABS.length - 1;
    if (nextIndex === null) return;
    event.preventDefault();
    const nextTab = TABS[nextIndex];
    if (!nextTab) return;
    onTabChange(nextTab.id);
    window.requestAnimationFrame(() => tabRefs.current[nextTab.id]?.focus());
  };

  return (
    <aside
      className={`exchange${sheetExpanded ? ' is-expanded' : ''}`}
      id="the-exchange"
      aria-labelledby="exchange-title"
    >
      <div className="sheet-handle-wrap">
        <button
          type="button"
          className="sheet-handle"
          aria-expanded={sheetExpanded}
          aria-controls="exchange-panel"
          onClick={onSheetToggle}
          data-testid="sheet-handle"
        >
          <span className="sheet-grabber" aria-hidden="true" />
          <span className="sheet-handle-text">
            {sheetExpanded ? 'Collapse' : 'Expand'} The Exchange
          </span>
          <Icon name={sheetExpanded ? 'chevronDown' : 'chevronUp'} size={18} />
        </button>
      </div>

      <div className="exchange-head">
        <div className="exchange-title-wrap">
          <span className="eyebrow">Market</span>
          <h2 id="exchange-title">The Exchange</h2>
        </div>
        <BulkSelector />
      </div>

      <div className="exchange-tabs" role="tablist" aria-label="Shop categories">
        {TABS.map((tab) => {
          const selected = tab.id === activeTab;
          const hasDot = tabDots[tab.id];
          return (
            <button
              key={tab.id}
              ref={(node) => {
                tabRefs.current[tab.id] = node;
              }}
              id={`exchange-tab-${tab.id}`}
              type="button"
              role="tab"
              className={`exchange-tab${selected ? ' is-active' : ''}`}
              aria-selected={selected}
              aria-controls="exchange-panel"
              tabIndex={selected ? 0 : -1}
              onClick={() => onTabChange(tab.id)}
              onKeyDown={(event) => handleTabKeyDown(event, tab.id)}
              data-testid={`tab-${tab.id}`}
            >
              <Icon name={tab.icon} size={17} />
              <span>{tab.label}</span>
              {hasDot ? (
                <>
                  <span className="tab-dot" aria-hidden="true" />
                  <span className="sr-only">New items available</span>
                </>
              ) : null}
            </button>
          );
        })}
      </div>

      <div className="exchange-body">
        <div
          ref={panelRef}
          className="shop-scroll"
          id="exchange-panel"
          role="tabpanel"
          aria-labelledby={`exchange-tab-${activeTab}`}
          tabIndex={0}
        >
          <div className="shop-list">
            {entries.map((entry) =>
              entry.locked ? (
                <LockedTeaserCard
                  key={`locked-${entry.itemId}`}
                  category={entry.category}
                  itemId={entry.itemId}
                />
              ) : (
                <ShopCard
                  key={
                    highlight?.id === entry.itemId
                      ? `${entry.itemId}-highlight-${highlight.token}`
                      : entry.itemId
                  }
                  category={entry.category}
                  itemId={entry.itemId}
                  highlighted={highlight?.id === entry.itemId}
                />
              ),
            )}
          </div>
        </div>

        <div className="receipt-stack" aria-hidden="true">
          {receipts.map((receipt) => (
            <div key={receipt.id} className="receipt-toast">
              <Icon name="receipt" size={18} />
              <div className="receipt-copy">
                <span className="receipt-title">{receipt.title}</span>
                <span className="receipt-detail">{receipt.detail}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {showIpo ? (
        <footer
          className={`ipo-footer${ipo.eligible ? ' is-ready' : ''}`}
          aria-label="Initial public offering"
          data-testid="ipo-footer"
        >
          <div className="ipo-ticket-top">
            <span className="ipo-kicker">
              <Icon name="ticket" size={15} />
              Go public
            </span>
            <span className="ipo-shares">
              {formatWhole(state.shares)} shares · {formatMultiplier(allCashMultiplier(state.shares))} all cash
            </span>
          </div>
          {ipo.eligible ? (
            <div className="ipo-ready-row">
              <div className="ipo-ready-copy">
                <strong>Cleared for takeoff</strong>
                <span>{formatMoney(state.runEarnings)} earned this run</span>
              </div>
              <button
                type="button"
                className="button button--ipo ipo-review-button"
                onClick={onOpenIpo}
                data-testid="ipo-footer-button"
              >
                Review IPO
              </button>
            </div>
          ) : (
            <div className="ipo-progress">
              <div className="ipo-progress-row">
                <span>Run earnings</span>
                <span>
                  {formatMoney(state.runEarnings)} / {formatMoneyCeil(ipo.threshold)}
                </span>
              </div>
              <div
                className="progress-track ipo-track"
                role="progressbar"
                aria-label="Progress toward going public"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(clamp(ipo.progress, 0, 1) * 100)}
                aria-valuetext={`${formatMoney(state.runEarnings)} of ${formatMoneyCeil(ipo.threshold)} run earnings`}
              >
                <span className="progress-fill" style={{ width: `${clamp(ipo.progress, 0, 1) * 100}%` }} />
              </div>
              <p className="ipo-hint">
                At {formatMoneyCeil(ipo.threshold)} in one run, go public for permanent Shares.
                {state.ipos === 0 ? ` ${formatPercent(ipo.progress, 0)} of the way there.` : ''}
              </p>
            </div>
          )}
        </footer>
      ) : null}
    </aside>
  );
}
