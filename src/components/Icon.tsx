import type { ReactNode } from 'react';
import type { ClickUpgradeId, GeneratorId } from '../game/types';

export type IconName =
  | 'volume'
  | 'mute'
  | 'stats'
  | 'settings'
  | 'close'
  | 'help'
  | 'lock'
  | 'chevronUp'
  | 'chevronDown'
  | 'chevronRight'
  | 'check'
  | 'arrowRight'
  | 'sparkle'
  | 'clock'
  | 'alert'
  | 'reset'
  | 'info'
  | 'trophy'
  | 'receipt'
  | 'cursorClick'
  | 'coinStack'
  | 'piggy'
  | 'lemonade'
  | 'store'
  | 'vending'
  | 'laundry'
  | 'hedge'
  | 'printer'
  | 'island'
  | 'bank'
  | 'mint'
  | 'skyline'
  | 'globe'
  | 'handshake'
  | 'penny'
  | 'suit'
  | 'double'
  | 'delegation'
  | 'team'
  | 'coin'
  | 'wallet'
  | 'comma'
  | 'gem'
  | 'infinity'
  | 'cursor'
  | 'flame'
  | 'fire'
  | 'trendUp'
  | 'columns'
  | 'grid'
  | 'spark'
  | 'ticket'
  | 'goose'
  | 'bell'
  | 'laurel'
  | 'moon'
  | 'gift'
  | 'shield'
  | 'keyboard'
  | 'goldenBill'
  | 'chevronLeft'
  | 'plus'
  | 'minus';

export const GENERATOR_ICONS: Record<GeneratorId, IconName> = {
  piggy: 'piggy',
  lemonade: 'lemonade',
  cornerStore: 'store',
  vending: 'vending',
  laundromat: 'laundry',
  hedgeFund: 'hedge',
  moneyPrinter: 'printer',
  offshore: 'island',
  centralBank: 'bank',
  theMint: 'mint',
  fortune500: 'skyline',
  globalReserve: 'globe',
};

export const CLICK_UPGRADE_ICONS: Record<ClickUpgradeId, IconName> = {
  firmHandshake: 'handshake',
  luckyPenny: 'penny',
  powerSuit: 'suit',
  doubleDown: 'double',
  delegation: 'delegation',
};

export const ACHIEVEMENT_ICON_FALLBACK: IconName = 'trophy';

function getIconPaths(name: IconName): ReactNode {
  switch (name) {
    case 'volume':
      return (
        <>
          <path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" />
          <path d="M15.5 9a4.4 4.4 0 0 1 0 6" />
          <path d="M18.2 6.5a8 8 0 0 1 0 11" />
        </>
      );
    case 'mute':
      return (
        <>
          <path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" />
          <path d="m15.5 9.5 5 5" />
          <path d="m20.5 9.5-5 5" />
        </>
      );
    case 'stats':
      return (
        <>
          <path d="M4 20h16" />
          <path d="M7 20v-5.5" />
          <path d="M12 20V5" />
          <path d="M17 20V9.5" />
          <path d="m5.5 11 4-4 3.5 2.5L18.5 4" />
        </>
      );
    case 'settings':
      return (
        <>
          <path d="M4 7h9.5" />
          <path d="M18 7h2" />
          <circle cx="16" cy="7" r="2" />
          <path d="M4 17h2" />
          <path d="M10.5 17H20" />
          <circle cx="8.5" cy="17" r="2" />
        </>
      );
    case 'close':
      return (
        <>
          <path d="m6 6 12 12" />
          <path d="M18 6 6 18" />
        </>
      );
    case 'help':
      return (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M9.3 9.2a2.8 2.8 0 1 1 4.3 2.4c-.9.6-1.6 1.1-1.6 2.2" />
          <circle cx="12" cy="17" r=".8" fill="currentColor" stroke="none" />
        </>
      );
    case 'lock':
      return (
        <>
          <rect x="5" y="10.2" width="14" height="10.2" rx="2.4" />
          <path d="M8.2 10.2V7.7a3.8 3.8 0 0 1 7.6 0v2.5" />
          <circle cx="12" cy="15" r="1.15" fill="currentColor" stroke="none" />
          <path d="M12 15.6v1.6" />
        </>
      );
    case 'chevronUp':
      return <path d="m6 14.5 6-6 6 6" />;
    case 'chevronDown':
      return <path d="m6 9.5 6 6 6-6" />;
    case 'chevronRight':
      return <path d="m9.5 6 6 6-6 6" />;
    case 'chevronLeft':
      return <path d="m14.5 6-6 6 6 6" />;
    case 'check':
      return <path d="m4.5 12.5 4.8 4.8L19.5 6.8" />;
    case 'arrowRight':
      return (
        <>
          <path d="M4 12h15" />
          <path d="m13 6 6 6-6 6" />
        </>
      );
    case 'sparkle':
      return (
        <>
          <path d="M11 3.5c.6 4 2 5.5 6.2 6.5-4.2 1-5.6 2.5-6.2 6.5-.6-4-2-5.5-6.2-6.5 4.2-1 5.6-2.5 6.2-6.5Z" />
          <path d="M18.5 15.5c.2 1.7.9 2.4 2.6 2.9-1.7.4-2.4 1.1-2.6 2.8-.3-1.7-1-2.4-2.7-2.8 1.7-.5 2.4-1.2 2.7-2.9Z" />
          <path d="M5.2 15.2v3.4M3.5 16.9h3.4" />
        </>
      );
    case 'clock':
      return (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 6.8v5.5l3.4 2.1" />
        </>
      );
    case 'alert':
      return (
        <>
          <path d="M12 3.5 21 19.5H3z" />
          <path d="M12 9.3v4.5" />
          <circle cx="12" cy="16.6" r=".8" fill="currentColor" stroke="none" />
        </>
      );
    case 'reset':
      return (
        <>
          <path d="M4.5 11.5A7.8 7.8 0 1 1 6.9 17.4" />
          <path d="M4.2 5.5v6h6" />
        </>
      );
    case 'info':
      return (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 11v5.5" />
          <circle cx="12" cy="7.8" r=".9" fill="currentColor" stroke="none" />
        </>
      );
    case 'trophy':
      return (
        <>
          <path d="M8 4h8v5.2a4 4 0 0 1-8 0z" />
          <path d="M8 6H4.4v1.6A3.4 3.4 0 0 0 7.8 11M16 6h3.6v1.6A3.4 3.4 0 0 1 16.2 11" />
          <path d="M12 13.2V17M8.5 20.2h7M9.5 17h5" />
        </>
      );
    case 'receipt':
      return (
        <>
          <path d="M6 3h12v18l-2.4-1.5L13.2 21 12 19.6 10.8 21l-2.4-1.5L6 21z" />
          <path d="M9 8h6M9 12h6M9 16h3.5" />
        </>
      );
    case 'cursorClick':
      return (
        <>
          <path d="m7 7 10.5 5.1-4.7 1.6-1.7 4.8z" />
          <path d="m4.5 4.5 1.8 1.8M11.5 2.8v2.4M2.8 11.5h2.4M15.2 12.4l2 1.4" />
        </>
      );
    case 'coinStack':
      return (
        <>
          <ellipse cx="12" cy="6" rx="6.5" ry="2.7" />
          <path d="M5.5 6v4c0 1.5 2.9 2.7 6.5 2.7s6.5-1.2 6.5-2.7V6" />
          <path d="M5.5 10v4c0 1.5 2.9 2.7 6.5 2.7s6.5-1.2 6.5-2.7v-4" />
          <path d="M5.5 14v4c0 1.5 2.9 2.7 6.5 2.7s6.5-1.2 6.5-2.7v-4" />
        </>
      );
    case 'piggy':
      return (
        <>
          <path d="M4.6 12.7c0-3.4 3.2-6 7.3-6 3.6 0 6.5 2 7.1 4.8l1.8.8V15l-2.2-.4a8 8 0 0 1-2.8 2.4v3.2h-2.5v-2.1h-3v2.1H7.8V17c-1.9-1-3.2-2.5-3.2-4.3Z" />
          <path d="M4.7 12.8 2.8 11.6" />
          <circle cx="16.4" cy="12" r=".8" fill="currentColor" stroke="none" />
          <path d="M8.2 8.8h3.6" />
        </>
      );
    case 'lemonade':
      return (
        <>
          <path d="M6 9h11l-1.5 11.2h-8z" />
          <path d="m9.2 9 5-5.2" />
          <path d="M8.2 12.3h8" />
          <circle cx="18.3" cy="5.9" r="2.3" />
          <path d="M16 5.9h4.6M18.3 3.6v4.6" />
        </>
      );
    case 'store':
      return (
        <>
          <path d="M4 10.2V20h16v-9.8" />
          <path d="M3 6.1 5 3.5h14l2 2.6v2.1a2.4 2.4 0 0 1-4.5.8 2.4 2.4 0 0 1-4.5 0 2.4 2.4 0 0 1-4.5 0 2.4 2.4 0 0 1-4.5-.8z" />
          <path d="M9 20v-5.2h6V20" />
        </>
      );
    case 'vending':
      return (
        <>
          <rect x="5" y="3" width="14" height="18" rx="2.2" />
          <path d="M8 6.2h8v5.8H8z" />
          <path d="M8 15h5M16 15h.2M8 18h8M10.7 18v1.5M13.3 18v1.5" />
        </>
      );
    case 'laundry':
      return (
        <>
          <rect x="5" y="3" width="14" height="18" rx="3" />
          <circle cx="12" cy="13.2" r="4" />
          <path d="M8.3 13.4c1.2-1.4 2.6-1.4 3.9-.1 1.2 1.2 2.4 1.2 3.5-.2" />
          <circle cx="8.2" cy="6.2" r=".55" fill="currentColor" stroke="none" />
          <circle cx="10.6" cy="6.2" r=".55" fill="currentColor" stroke="none" />
          <path d="M15.5 6.2h1.6" />
        </>
      );
    case 'hedge':
      return (
        <>
          <path d="M3.6 11.4a8.4 8.4 0 0 1 16.8 0z" />
          <path d="M12 11.4V19a2.3 2.3 0 0 0 4.6 0" />
          <path d="M12 3v1.3" />
          <path d="m6.4 4.3 1 1M17.6 4.3l-1 1" />
        </>
      );
    case 'printer':
      return (
        <>
          <path d="M7 8V3.5h10V8" />
          <rect x="3.5" y="8" width="17" height="9" rx="2" />
          <path d="M7 13h10v7.5H7z" />
          <path d="M10.2 16.8c1-.7 2.6-.7 3.6 0M12 15.3v3.2" />
          <circle cx="17.4" cy="11" r=".6" fill="currentColor" stroke="none" />
        </>
      );
    case 'island':
      return (
        <>
          <path d="M3.5 19.5c2-1.2 3.2-1.2 4.6 0s2.7 1.2 4.1 0 2.6-1.2 4 0 2.2 1 4.3.2" />
          <path d="M10 18.7c0-4 1.5-7 5.6-8.5" />
          <path d="M13.7 10.1c-1.7-2.3-4.1-2.3-6.2-.8 2 .2 3.3.7 4.7 1.6M14.4 10c.6-2.6 2.7-3.8 5.1-3.2-1.4.9-2.5 1.8-3.4 3M14 9.8c-1-2.3-.6-4.4 1.1-5.9 1 1.5 1 3.3.4 5.4" />
          <circle cx="19.3" cy="5.2" r="1.5" />
        </>
      );
    case 'bank':
      return (
        <>
          <path d="M3.5 9.5 12 4l8.5 5.5z" />
          <path d="M5.5 10.2v6.6M9.3 10.2v6.6M14.7 10.2v6.6M18.5 10.2v6.6" />
          <path d="M3.5 20h17M4.5 17h15M10.5 10.2v6.6M13.5 10.2v6.6" />
        </>
      );
    case 'mint':
      return (
        <>
          <circle cx="12" cy="12" r="8.6" />
          <circle cx="12" cy="12" r="5.8" strokeDasharray="1.4 2.3" />
          <path d="M12 8v8M9.6 10.2h4.8M9.6 13.8h4.8" />
        </>
      );
    case 'skyline':
      return (
        <>
          <path d="M3 21h18M5 21V9h5v12M10 21V4h6v17M16 21v-8h4v8" />
          <path d="M7 12h1M7 15h1M12.2 7h1.6M12.2 10.5h1.6M12.2 14h1.6M18 16h.3M18 18.5h.3" />
        </>
      );
    case 'globe':
      return (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18M12 3c3 2.8 3 15.2 0 18M12 3c-3 2.8-3 15.2 0 18" />
          <path d="M5.2 7.2c3.6 1.9 10 1.9 13.6 0M5.2 16.8c3.6-1.9 10-1.9 13.6 0" />
        </>
      );
    case 'handshake':
      return (
        <>
          <path d="m2.8 12.3 3.8-4.1 4.2 1.1 2.3-2.2a2.1 2.1 0 0 1 2.9 0l1.3 1.3" />
          <path d="m21.2 12.2-3.6 3.6a2.2 2.2 0 0 1-3 0l-2.2-2.2-1.6 1.7a1.6 1.6 0 0 1-2.3-2.2l4-4.1" />
          <path d="m8.4 9.4 3.2 3.1M9.8 16.8l1.7 1.5M12.5 18.7l1.4 1.3" />
        </>
      );
    case 'penny':
      return (
        <>
          <circle cx="12" cy="11" r="8.2" />
          <path d="M12 11c-1.7-2.2-3.8-1.5-3.8.2 0 1.4 2 1.7 3.8-.2Zm0 0c1.7-2.2 3.8-1.5 3.8.2 0 1.4-2 1.7-3.8-.2Zm0 0c.3-2.1 2.1-3.2 3.5-2 1.1 1 .4 2.8-1.8 2.8h-1.7Zm0 0c-.3-2.1-2.1-3.2-3.5-2-1.1 1-.4 2.8 1.8 2.8h1.7Z" />
          <path d="M12 12.2v4.9c0 .8.6 1.1 1.5.8" />
        </>
      );
    case 'suit':
      return (
        <>
          <path d="M8 3.5 12 5l4-1.5 4 2.5-1 5-2-.5V20H7v-9.5l-2 .5-1-5z" />
          <path d="m12 5-1.5 3.5L12 19l1.5-10.5z" />
          <path d="M7 20h10" />
        </>
      );
    case 'double':
      return (
        <>
          <path d="m5 12 7-6 7 6" />
          <path d="m5 19 7-6 7 6" />
          <path d="M10 3.5h4" />
        </>
      );
    case 'delegation':
      return (
        <>
          <circle cx="7.2" cy="7.2" r="3" />
          <path d="M2.5 19.5c0-3 1.9-5 4.7-5s4.7 2 4.7 5" />
          <path d="M16.5 4.5v4.6H21" />
          <path d="m21 4.5-4.8 4.7" />
          <path d="M16 15c3 .2 5 2 5 4.5" />
        </>
      );
    case 'team':
      return (
        <>
          <circle cx="12" cy="7" r="3" />
          <path d="M6 20c0-3.2 2.7-5.2 6-5.2s6 2 6 5.2" />
          <circle cx="5" cy="9" r="2" />
          <circle cx="19" cy="9" r="2" />
          <path d="M2 18c0-2.2 1.6-3.8 4-4M22 18c0-2.2-1.6-3.8-4-4" />
        </>
      );
    case 'coin':
      return (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 6.5v11M15 9.2c-.7-.8-1.8-1.2-3-1.2-1.8 0-3 1-3 2.2 0 2.8 6 1.5 6 4.2 0 1.3-1.3 2.3-3 2.3-1.3 0-2.4-.5-3.2-1.3" />
        </>
      );
    case 'wallet':
      return (
        <>
          <path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H18v3" />
          <rect x="3" y="8" width="18" height="12" rx="3" />
          <path d="M16 13h5v3h-5a1.5 1.5 0 0 1 0-3Z" />
          <circle cx="17" cy="14.5" r=".5" fill="currentColor" stroke="none" />
        </>
      );
    case 'comma':
      return (
        <>
          <path d="M15.5 4.8c-4.7.8-7.8 4.2-7.8 9.2 0 3.2 1.9 5.3 4.5 5.3 2.4 0 4.1-1.6 4.1-4 0-2.2-1.5-3.7-3.6-3.7-.7 0-1.3.1-1.8.4.5-2 2-3.4 4.6-4.2Z" fill="currentColor" stroke="none" />
          <path d="M7 19c.8.3 1.5.4 2.3.3" />
        </>
      );
    case 'gem':
      return (
        <>
          <path d="m12 3 7.5 5.5L12 21 4.5 8.5z" />
          <path d="M4.5 8.5h15M8.5 8.5 12 21l3.5-12.5L12 3z" />
        </>
      );
    case 'infinity':
      return (
        <path d="M12 12c-2-3-4.2-4.2-6.2-3.3C3.4 9.8 3 14.2 5.4 15.8c2.5 1.6 4.6-.3 6.6-3.8Zm0 0c2-3 4.2-4.2 6.2-3.3 2.4 1.1 2.8 5.5.4 7.1-2.5 1.6-4.6-.3-6.6-3.8Z" />
      );
    case 'cursor':
      return (
        <>
          <path d="m5.5 3.5 5.6 16.8 2.5-6.1 6.3-2.2z" />
          <path d="M14.2 14.2 20 20" />
        </>
      );
    case 'flame':
      return (
        <>
          <path d="M12 21c4 0 6.5-2.6 6.5-6.1 0-2.7-1.7-4.8-4.3-6.9-.4 2-1.3 3-2.2 3.8C12.3 8 11 5 8.8 3c.2 2.8-3.1 5.7-3.1 10.7C5.7 18 8.5 21 12 21Z" />
          <path d="M12 21c-1.7 0-2.9-1.2-2.9-2.8 0-1.2.8-2.1 1.9-3.1.2 1 .7 1.5 1.2 1.9.4-.9.7-1.8.8-2.6 1.3 1 2 2.2 2 3.8 0 1.6-1.3 2.8-3 2.8Z" />
        </>
      );
    case 'fire':
      return (
        <>
          <path d="M12 22c3.9 0 6.4-2.5 6.4-6 0-2.7-1.6-4.7-4.1-6.9-.4 1.9-1.2 2.9-2.1 3.6C12.2 9 10.9 5.6 8.5 3.2c.1 2.7-3.2 5.7-3.2 11 0 4.2 2.8 7.8 6.7 7.8Z" />
          <path d="M7.2 2.4 6.5 4.2M17.2 2.5l.9 1.7M20.8 7.2l-1.7.6M2.9 6.4 4.6 7" />
        </>
      );
    case 'trendUp':
      return (
        <>
          <path d="m3 17 6-6 4 4 8-9" />
          <path d="M15 6h6v6" />
        </>
      );
    case 'columns':
      return (
        <>
          <path d="M3.5 9.5 12 4l8.5 5.5z" />
          <path d="M6 10.5v6.5M10 10.5v6.5M14 10.5v6.5M18 10.5v6.5" />
          <path d="M3.5 20h17M4.5 17h15" />
        </>
      );
    case 'grid':
      return (
        <>
          <rect x="4" y="4" width="6.5" height="6.5" rx="1.5" />
          <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" />
          <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" />
          <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" />
        </>
      );
    case 'spark':
      return (
        <path d="m12 2.5 2.2 5.8 5.9-2.3-3.5 5.2 5.4 3.6-6.3 1.2.6 6.5-4.3-4.9-4.3 4.9.6-6.5-6.3-1.2 5.4-3.6-3.5-5.2 5.9 2.3z" />
      );
    case 'ticket':
      return (
        <>
          <path d="M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2a2.5 2.5 0 0 0 0 5v2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2a2.5 2.5 0 0 0 0-5z" />
          <path d="M9 7.8V9M9 11.4v1.2M9 14.6v1.2M9 17.2v-.4M14.5 10h2.6M14.5 14h2.6" />
        </>
      );
    case 'goose':
      return (
        <>
          <path d="M8.5 20c0-3.5 1.4-6 4.5-7.2 1.8-.7 3-2 3-4.1V5.5c0-1.2 1-2 2.2-1.7 1 .3 1.6 1.3 1.3 2.4L18.8 10c-.4 3.8-2.9 6.3-6.3 7.4V20" />
          <path d="M7.5 20h8M13.4 9.3c.9 0 1.6-.7 1.6-1.6M16.8 7.6h3.8l-2.2 2.1M8 20c0-1.5.4-2.8 1-4" />
        </>
      );
    case 'bell':
      return (
        <>
          <path d="M18 8.5a6 6 0 0 0-12 0c0 7-2.5 7-2.5 8.5h17C20.5 15.5 18 15.5 18 8.5Z" />
          <path d="M9.5 20a2.6 2.6 0 0 0 5 0" />
        </>
      );
    case 'laurel':
      return (
        <>
          <path d="M12 21c-4.5-1.5-7.5-5.4-7.5-10.3 0-2.2.8-4.3 2.2-5.7" />
          <path d="M12 21c4.5-1.5 7.5-5.4 7.5-10.3 0-2.2-.8-4.3-2.2-5.7" />
          <path d="M5.5 7.5 3 7M6 12l-2.4-1M7.6 16l-2.2.2M18.5 7.5 21 7M18 12l2.4-1M16.4 16l2.2.2" />
          <path d="m12 9 1 2.2 2.4.3-1.8 1.6.5 2.4-2.1-1.2-2.1 1.2.5-2.4-1.8-1.6 2.4-.3z" />
        </>
      );
    case 'moon':
      return (
        <>
          <path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10Z" />
          <path d="M16 4h4l-4 4h4" />
        </>
      );
    case 'gift':
      return (
        <>
          <rect x="4" y="9" width="16" height="11.5" rx="1.8" />
          <path d="M3 9h18M12 9v11.5" />
          <path d="M12 9C10 5 8.6 3.5 7 4.2 5.3 5 6 7.8 8.2 9M12 9c2-4 3.4-5.5 5-4.8 1.7.8 1 3.6-1.2 4.8" />
        </>
      );
    case 'shield':
      return (
        <>
          <path d="M12 3 19 6v5.5c0 4.5-2.7 7.7-7 9.5-4.3-1.8-7-5-7-9.5V6z" />
          <path d="m8.5 12 2.4 2.4 4.7-5" />
        </>
      );
    case 'keyboard':
      return (
        <>
          <rect x="2.5" y="6" width="19" height="12" rx="2.4" />
          <path d="M6 9.5h.2M9.4 9.5h.2M12.8 9.5h.2M16.2 9.5h.2M7 13h10M7.5 15.6h.2M11.5 15.6h.2M15.5 15.6h.2" />
        </>
      );
    case 'goldenBill':
      return (
        <>
          <rect x="3" y="6" width="18" height="12" rx="2" />
          <circle cx="12" cy="12" r="3.1" />
          <path d="M6.3 9v6M17.7 9v6" />
        </>
      );
    case 'plus':
      return (
        <>
          <path d="M12 5v14M5 12h14" />
        </>
      );
    case 'minus':
      return <path d="M5 12h14" />;
  }
}

export interface IconProps {
  name: IconName;
  size?: number;
  className?: string;
  strokeWidth?: number;
  title?: string;
}

export function Icon({ name, size = 24, className, strokeWidth = 1.75, title }: IconProps) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden={title ? undefined : 'true'}
      role={title ? 'img' : undefined}
      focusable="false"
    >
      {title ? <title>{title}</title> : null}
      {getIconPaths(name)}
    </svg>
  );
}

export function BuckMark({ size = 36, className }: { size?: number; className?: string }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="24" cy="24" r="21.5" fill="#F4CC6A" stroke="#D6A23C" strokeWidth="2.2" />
      <circle cx="24" cy="24" r="17.2" fill="none" stroke="#9B6B1B" strokeWidth="1.4" strokeDasharray="1.6 2.8" />
      <path d="M16.5 28.4c2.4 2.4 5 3.5 7.5 3.5s5.1-1.1 7.5-3.5c.2 5.4-2.7 8.7-7.5 8.7s-7.7-3.3-7.5-8.7Z" fill="#FFF9EC" stroke="#14261F" strokeWidth="1.7" />
      <circle cx="18.3" cy="21.1" r="2.5" fill="#14261F" />
      <circle cx="29.7" cy="21.1" r="2.5" fill="#14261F" />
      <circle cx="19.1" cy="20.3" r=".7" fill="#FFF9EC" />
      <circle cx="30.5" cy="20.3" r=".7" fill="#FFF9EC" />
      <path d="M14.6 34.3 20 31.8l4 2.7 4-2.7 5.4 2.5-5.4 5-4-2.2-4 2.2Z" fill="#DE5D3F" stroke="#A33620" strokeWidth="1.2" strokeLinejoin="round" />
      <circle cx="24" cy="36.1" r="1.45" fill="#F4CC6A" stroke="#A33620" strokeWidth="1" />
      <path d="M12 12.5c1.4-2.2 3.3-3.5 5.8-4.1M13.8 13.8c1.4-1.9 3-3 5-3.4" stroke="#FFF4C9" strokeWidth="1.5" strokeLinecap="round" opacity=".7" />
    </svg>
  );
}
