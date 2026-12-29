import { useEffect, useRef, useState, type ReactNode } from 'react';
import { GENERATOR_CAP, MILESTONES } from '../game/content';
import {
  clamp,
  generatorLiveOutput,
  generatorNextUnitOutputDelta,
  generatorShareOfAuto,
  getItemDef,
  getMaxLevel,
  getOwnedLevel,
  getPurchaseQuote,
  isItemUnlocked,
  milestoneMultiplier,
  nextMilestone,
} from '../game/economy';
import { doubleDownRequirements } from '../game/engine';
import {
  formatMoney,
  formatMoneyCeil,
  formatMoneyExact,
  formatMultiplier,
  formatPercent,
  formatRate,
  formatRateExact,
} from '../game/format';
import type {
  AutoUpgradeId,
  ClickUpgradeId,
  GeneratorDef,
  GeneratorId,
  ItemCategory,
  UpgradeId,
} from '../game/types';
import { useGame } from '../state/GameContext';
import { autoUpgradeEffectCopy, clickUpgradeEffectCopy } from '../ui/copy';
import { CLICK_UPGRADE_ICONS, GENERATOR_ICONS, Icon, type IconName } from './Icon';

type Tone = 'cash' | 'gold' | 'coral' | 'sky' | 'plum' | 'teal';

const TONE_ORDER: readonly string[] = [
  'piggy',
  'lemonade',
  'cornerStore',
  'vending',
  'operationsTeam',
  'laundromat',
  'hedgeFund',
  'moneyPrinter',
  'offshore',
  'centralBank',
  'theMint',
  'fortune500',
  'globalReserve',
  'firmHandshake',
  'luckyPenny',
  'powerSuit',
  'doubleDown',
  'delegation',
];

const TONES: readonly Tone[] = ['cash', 'gold', 'coral', 'sky', 'plum', 'teal'];

function toneFor(itemId: string): Tone {
  const index = TONE_ORDER.indexOf(itemId);
  return TONES[index >= 0 ? index % TONES.length : 0] ?? 'cash';
}

function iconFor(category: ItemCategory, itemId: GeneratorId | UpgradeId): IconName {
  if (category === 'generator') return GENERATOR_ICONS[itemId as GeneratorId];
  if (category === 'click') return CLICK_UPGRADE_ICONS[itemId as ClickUpgradeId];
  return 'team';
}

export function itemDisplayName(category: ItemCategory, itemId: GeneratorId | UpgradeId): string {
  return getItemDef(category, itemId).name;
}

function useAffordablePulse(canAfford: boolean): boolean {
  const [pulsing, setPulsing] = useState(false);
  const previousRef = useRef(canAfford);
  useEffect(() => {
    if (canAfford && !previousRef.current) {
      setPulsing(true);
      previousRef.current = canAfford;
      const timer = window.setTimeout(() => setPulsing(false), 760);
      return () => window.clearTimeout(timer);
    }
    previousRef.current = canAfford;
    return undefined;
  }, [canAfford]);
  return pulsing;
}

function EffectArrow() {
  return <Icon name="arrowRight" size={14} className="effect-arrow-icon" />;
}

interface ShopCardProps {
  category: ItemCategory;
  itemId: GeneratorId | UpgradeId;
  highlighted?: boolean;
}

export function ShopCard({ category, itemId, highlighted = false }: ShopCardProps) {
  const { state, purchase } = useGame();
  const level = getOwnedLevel(state, category, itemId);
  const maxLevel = getMaxLevel(category, itemId);
  const quote = getPurchaseQuote(state, category, itemId, state.settings.bulk);
  const affordable = !quote.maxed && quote.canAfford;
  const pulsing = useAffordablePulse(affordable);
  const def = getItemDef(category, itemId);
  const icon = iconFor(category, itemId);
  const tone = toneFor(itemId);

  let effectLine: ReactNode;
  let generatorMeta: ReactNode = null;
  let generatorMilestone: ReactNode = null;
  let generatorMilestoneText: string | null = null;

  if (category === 'generator') {
    const generatorId = itemId as GeneratorId;
    const output = generatorLiveOutput(state, generatorId);
    const delta = generatorNextUnitOutputDelta(state, generatorId);
    const share = generatorShareOfAuto(state, generatorId);
    const next = nextMilestone(level);
    const currentMultiplier = milestoneMultiplier(level);
    generatorMilestoneText = next
      ? `Next: ${formatMultiplier(next.multiplier)} output at ${next.owned} owned`
      : `Peak output ${formatMultiplier(currentMultiplier)} reached`;
    effectLine = (
      <>
        <span className="effect-now" title={`${formatRateExact(output)} current output`}>
          {formatRate(output)}
        </span>
        {level < GENERATOR_CAP ? (
          <span className="effect-next">
            Next unit <strong>+{formatRate(delta)}</strong>
          </span>
        ) : null}
      </>
    );
    generatorMeta = (
      <div className="card-meta">
        <span>{formatPercent(share, 0)} of auto income</span>
      </div>
    );
    generatorMilestone = (
      <div className="milestone-block">
        <div className="milestone-bar" aria-hidden="true">
          <span className="milestone-fill" style={{ width: `${clamp(level / GENERATOR_CAP, 0, 1) * 100}%` }} />
          {MILESTONES.map((milestone) => (
            <i
              key={milestone.owned}
              className={level >= milestone.owned ? 'is-reached' : ''}
              style={{ left: `${(milestone.owned / GENERATOR_CAP) * 100}%` }}
            />
          ))}
        </div>
        <p className="milestone-copy">{generatorMilestoneText}</p>
      </div>
    );
  } else if (category === 'click') {
    const copy = clickUpgradeEffectCopy(itemId as ClickUpgradeId, level, maxLevel);
    effectLine = (
      <>
        <span className="effect-now">{copy.current}</span>
        {copy.next ? (
          <>
            <EffectArrow />
            <span className="effect-next">{copy.next}</span>
          </>
        ) : null}
      </>
    );
  } else {
    const copy = autoUpgradeEffectCopy(itemId as AutoUpgradeId, level, maxLevel);
    effectLine = (
      <>
        <span className="effect-now">{copy.current}</span>
        {copy.next ? (
          <>
            <EffectArrow />
            <span className="effect-next">{copy.next}</span>
          </>
        ) : null}
      </>
    );
  }

  const ownedLabel = category === 'generator' ? `${level} owned` : `Lv ${level} / ${maxLevel}`;

  let quantityName: string;
      if (category === 'generator') {
        const generator = def as GeneratorDef;
    quantityName = quote.quantity === 1 ? generator.unit : generator.plural;
  } else {
    quantityName = def.name;
  }

  let actionLabel: string;
  if (quote.canAfford) {
    actionLabel = `${quote.label}: Buy ${quote.quantity} ${quantityName} for ${formatMoneyExact(quote.totalCost)}.`;
  } else if (quote.quantity === 0) {
    actionLabel = `${quote.label}: Unavailable. Cannot afford a purchase right now. The next ${def.name} costs ${formatMoneyExact(quote.totalCost)}.`;
  } else {
    actionLabel = `${quote.label}: Unavailable. Cannot afford ${quote.quantity} ${quantityName}. Total cost ${formatMoneyExact(quote.totalCost)}.`;
  }

  let costCaption: string;
  if (state.settings.bulk === 1) costCaption = 'Next';
  else if (state.settings.bulk === 10) costCaption = `×${quote.quantity} total`;
  else costCaption = quote.quantity > 0 ? `Max ×${quote.quantity}` : 'Next';

  const classes = [
    'shop-card',
    `shop-card--${category}`,
    `tone-${tone}`,
    highlighted ? 'is-highlighted' : '',
    pulsing ? 'is-pulsing' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <article
      className={classes}
      data-card-id={itemId}
      data-category={category}
      data-affordable={affordable ? 'true' : 'false'}
      data-testid={`card-${itemId}`}
      aria-labelledby={`shop-name-${itemId}`}
    >
      <div className="card-top">
        <span className={`icon-tile tone-${tone}`} aria-hidden="true">
          <Icon name={icon} size={25} />
        </span>
        <div className="card-title-wrap">
          <h3 className="card-name" id={`shop-name-${itemId}`}>
            {def.name}
          </h3>
          <span className="owned-badge">{ownedLabel}</span>
        </div>
      </div>

      <div className="card-effect">{effectLine}</div>
      {generatorMeta}
      <p className="card-flavor">{def.flavor}</p>
      {generatorMilestone}

      {quote.maxed ? (
        <div className="card-footer card-footer--maxed">
          <span className="maxed-pill">
            <Icon name="check" size={14} />
            Maxed
          </span>
          <span className="card-level-note">
            {category === 'generator' ? `All ${GENERATOR_CAP} owned` : 'Every level owned'}
          </span>
        </div>
      ) : (
        <div className="card-footer">
          <div className="card-cost">
            <span className="cost-caption">{costCaption}</span>
            <strong className="cost-value" title={`${formatMoneyExact(quote.totalCost)} exact`}>
              {formatMoneyCeil(quote.totalCost)}
            </strong>
          </div>
          <button
            type="button"
            className={`button buy-button${quote.canAfford ? '' : ' buy-button--quiet'}`}
            disabled={!quote.canAfford}
            aria-label={actionLabel}
            title={actionLabel}
            onClick={() => purchase(category, itemId)}
            data-testid={`buy-${itemId}`}
            data-buy-label={quote.label}
          >
            {quote.label}
          </button>
        </div>
      )}
    </article>
  );
}

interface LockedTeaserCardProps {
  category: ItemCategory;
  itemId: GeneratorId | UpgradeId;
}

export function LockedTeaserCard({ category, itemId }: LockedTeaserCardProps) {
  const { state } = useGame();
  if (isItemUnlocked(state, category, itemId)) return null;
  const def = getItemDef(category, itemId);
  const icon = iconFor(category, itemId);
  const tone = toneFor(itemId);
  const maxLevel = getMaxLevel(category, itemId);
  const doubleDown = itemId === 'doubleDown' ? doubleDownRequirements(state) : null;
  const threshold = def.unlockAt;
  const progress = threshold > 0 ? clamp(state.lifetimeEarnings / threshold, 0, 1) : 0;
  const requirement = doubleDown
    ? `Unlocks at ${formatMoney(threshold)} lifetime earned${doubleDown.luckyNeeded ? ' and Lucky Penny Lv 1' : ''}.`
    : `Unlocks at ${formatMoney(threshold)} lifetime earned.`;

  return (
    <article
      className={`shop-card shop-card--locked locked-card tone-${tone}`}
      data-card-id={itemId}
      data-category={category}
      data-testid={`locked-${itemId}`}
      aria-labelledby={`shop-name-${itemId}`}
    >
      <div className="card-top">
        <span className={`icon-tile icon-tile--locked tone-${tone}`} aria-hidden="true">
          <Icon name={icon} size={25} />
          <span className="icon-tile-lock">
            <Icon name="lock" size={11} />
          </span>
        </span>
        <div className="card-title-wrap">
          <h3 className="card-name" id={`shop-name-${itemId}`}>
            {def.name}
          </h3>
          <span className="owned-badge owned-badge--locked">
            <Icon name="lock" size={12} />
            Locked
          </span>
        </div>
      </div>
      <div className="card-effect locked-effect">
        <span className="effect-now">
          {category === 'click'
            ? `${getOwnedLevel(state, category, itemId)} / ${maxLevel} · preview`
            : category === 'generator'
              ? 'Auto income generator'
              : 'Auto income upgrade'}
        </span>
      </div>
      <p className="card-flavor">{def.flavor}</p>
      <div className="locked-progress">
        <div
          className="progress-track"
          role="progressbar"
          aria-label={`Lifetime earnings progress toward unlocking ${def.name}`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress * 100)}
          aria-valuetext={`${formatMoney(state.lifetimeEarnings)} of ${formatMoney(threshold)} lifetime earnings`}
        >
          <span className="progress-fill" style={{ width: `${progress * 100}%` }} />
        </div>
        <p className="locked-requirement">
          <Icon name="lock" size={13} />
          <span>{requirement}</span>
        </p>
      </div>
    </article>
  );
}
