import { COPY } from '../game/content';
import type { FinishId } from '../game/types';

interface Palette {
  paperTop: string;
  paperBottom: string;
  ink: string;
  inkDeep: string;
  inkSoft: string;
  foilA: string;
  foilB: string;
  foilC: string;
  gold: string;
  goldLight: string;
  goldDark: string;
  accent: string;
  sealFill: string;
  glow: string;
  highlight: string;
}

export const FINISH_PALETTES: Record<FinishId, Palette> = {
  classic: {
    paperTop: '#FFF9E9',
    paperBottom: '#F5E7C7',
    ink: '#0F5D43',
    inkDeep: '#093F2F',
    inkSoft: '#337A63',
    foilA: '#238F69',
    foilB: '#B9E8CE',
    foilC: '#F3CB6A',
    gold: '#F2C55B',
    goldLight: '#FFE7A1',
    goldDark: '#A66D1A',
    accent: '#A66D1A',
    sealFill: '#F6E4B4',
    glow: '#FFF3C6',
    highlight: '#FFFDF5',
  },
  emerald: {
    paperTop: '#FBF8DF',
    paperBottom: '#E7EBCB',
    ink: '#07563D',
    inkDeep: '#04392A',
    inkSoft: '#0E7B59',
    foilA: '#10A974',
    foilB: '#C7F58B',
    foilC: '#32D99A',
    gold: '#EFC75B',
    goldLight: '#FFECAD',
    goldDark: '#9C6D1D',
    accent: '#2A8F66',
    sealFill: '#E4EBC1',
    glow: '#DFFFD8',
    highlight: '#FBFFE9',
  },
  gold: {
    paperTop: '#FFF4D8',
    paperBottom: '#EDDCB1',
    ink: '#604211',
    inkDeep: '#3C2909',
    inkSoft: '#815F27',
    foilA: '#C38A22',
    foilB: '#FFF1A4',
    foilC: '#E5B23D',
    gold: '#E9B53D',
    goldLight: '#FFF1B2',
    goldDark: '#8D5B10',
    accent: '#9A6514',
    sealFill: '#F3D791',
    glow: '#FFF2BD',
    highlight: '#FFF9E8',
  },
  platinum: {
    paperTop: '#F7F9F8',
    paperBottom: '#E1E9EA',
    ink: '#304650',
    inkDeep: '#1D2D35',
    inkSoft: '#536B76',
    foilA: '#7D9DB7',
    foilB: '#E8D6EE',
    foilC: '#9CD2CE',
    gold: '#D3BA85',
    goldLight: '#F1E7CE',
    goldDark: '#7D6948',
    accent: '#526F86',
    sealFill: '#DAE3E6',
    glow: '#EAF5F7',
    highlight: '#FCFEFE',
  },
};

const SERIF = "'Fraunces Variable', Fraunces, Georgia, serif";
const SANS = "'DM Sans Variable', 'DM Sans', system-ui, sans-serif";
const MONO = "ui-monospace, 'Cascadia Mono', 'SFMono-Regular', Menlo, Consolas, monospace";

interface BanknoteProps {
  finish: FinishId;
  serial: string;
}

/**
 * An original, fictional banknote illustration. Every ornament is vector:
 * no real currency artwork, ports, seals, or people are referenced.
 */
export function Banknote({ finish, serial }: BanknoteProps) {
  const p = FINISH_PALETTES[finish];
  const rosetteEllipses = Array.from({ length: 18 }, (_, index) => index * 10);
  const sealPetals = Array.from({ length: 28 }, (_, index) => (index / 28) * Math.PI * 2);
  const leftGuilloche = Array.from({ length: 10 }, (_, index) => index);
  const cornerMarks = [
    [62, 62],
    [62, 258],
    [708, 62],
    [708, 258],
  ] as const;

  return (
    <svg
      className={`banknote-art banknote-art--${finish}`}
      viewBox="0 0 760 320"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="billPaper" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={p.paperTop} />
          <stop offset="0.55" stopColor={p.highlight} />
          <stop offset="1" stopColor={p.paperBottom} />
        </linearGradient>
        <radialGradient id="billCenterGlow" cx="50%" cy="48%" r="58%">
          <stop offset="0" stopColor={p.glow} stopOpacity="0.9" />
          <stop offset="0.72" stopColor={p.glow} stopOpacity="0.12" />
          <stop offset="1" stopColor={p.glow} stopOpacity="0" />
        </radialGradient>
        <linearGradient id="billGold" x1="0" y1="0" x2="0.75" y2="1">
          <stop offset="0" stopColor={p.goldLight} />
          <stop offset="0.42" stopColor={p.gold} />
          <stop offset="1" stopColor={p.goldDark} />
        </linearGradient>
        <linearGradient id="billGoldSoft" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={p.goldLight} stopOpacity="0.95" />
          <stop offset="1" stopColor={p.gold} stopOpacity="0.55" />
        </linearGradient>
        <linearGradient id="billFoil" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={p.foilA} />
          <stop offset="0.28" stopColor={p.foilB} />
          <stop offset="0.5" stopColor={p.highlight} />
          <stop offset="0.7" stopColor={p.foilC} />
          <stop offset="1" stopColor={p.foilA} />
        </linearGradient>
        <linearGradient id="billThread" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={p.foilA} stopOpacity="0.25" />
          <stop offset="0.2" stopColor={p.foilB} stopOpacity="0.95" />
          <stop offset="0.5" stopColor={p.foilA} stopOpacity="0.85" />
          <stop offset="0.8" stopColor={p.foilC} stopOpacity="0.95" />
          <stop offset="1" stopColor={p.foilA} stopOpacity="0.25" />
        </linearGradient>
        <linearGradient id="billInkBand" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={p.ink} stopOpacity="0" />
          <stop offset="0.5" stopColor={p.ink} stopOpacity="0.22" />
          <stop offset="1" stopColor={p.ink} stopOpacity="0" />
        </linearGradient>
        <pattern id="billGuilloche" width="38" height="38" patternUnits="userSpaceOnUse" patternTransform="rotate(17)">
          <g fill="none" stroke={p.ink} strokeWidth="0.45" opacity="0.5">
            <path d="M0 19C9 4 29 4 38 19M0 19C9 34 29 34 38 19" />
            <path d="M19 0C34 9 34 29 19 38M19 0C4 9 4 29 19 38" />
            <circle cx="19" cy="19" r="8.5" />
          </g>
        </pattern>
        <pattern id="billLathe" width="5" height="5" patternUnits="userSpaceOnUse">
          <path d="M0 2.5H5" stroke={p.ink} strokeWidth="0.38" opacity="0.4" />
        </pattern>
        <pattern id="billFoilWeave" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
          <path d="M0 0V9" stroke={p.highlight} strokeWidth="0.8" opacity="0.65" />
          <path d="M4.5 0V9" stroke={p.inkDeep} strokeWidth="0.4" opacity="0.25" />
        </pattern>
        <clipPath id="billClip">
          <rect x="7" y="7" width="746" height="306" rx="17" />
        </clipPath>
        <clipPath id="billPortraitClip">
          <ellipse cx="366" cy="166" rx="83" ry="91" />
        </clipPath>
        <clipPath id="billFoilClip">
          <rect x="630" y="32" width="32" height="256" rx="5" />
        </clipPath>
        <path
          id="billRosetteText"
          d="M -55 0 A 55 55 0 1 1 55 0 A 55 55 0 1 1 -55 0"
          fill="none"
        />
        <path
          id="billSealText"
          d="M -49 0 A 49 49 0 1 1 49 0 A 49 49 0 1 1 -49 0"
          fill="none"
        />
      </defs>

      {/* Paper and layered border */}
      <rect x="2.5" y="2.5" width="755" height="315" rx="22" fill="url(#billPaper)" stroke={p.ink} strokeWidth="2.6" />
      <rect x="11" y="11" width="738" height="298" rx="14" fill="none" stroke={p.ink} strokeWidth="1.1" />
      <rect x="15.5" y="15.5" width="729" height="289" rx="10" fill="url(#billGuilloche)" opacity="0.67" />
      <rect x="15.5" y="15.5" width="729" height="289" rx="10" fill="url(#billCenterGlow)" />
      <rect x="15.5" y="15.5" width="729" height="289" rx="10" fill="none" stroke={p.ink} strokeWidth="0.85" opacity="0.8" />
      <rect x="21" y="21" width="718" height="278" rx="7" fill="none" stroke={p.ink} strokeWidth="2.2" opacity="0.9" />
      <rect x="25" y="25" width="710" height="270" rx="6" fill="none" stroke={p.ink} strokeWidth="0.55" opacity="0.8" />
      <rect x="25" y="25" width="710" height="270" rx="6" fill="none" stroke={p.ink} strokeWidth="9" strokeDasharray="0.6 9" opacity="0.2" />

      <g clipPath="url(#billClip)">
        {/* Left watermark rosette */}
        <g transform="translate(170 150)">
          <circle r="63" fill={p.highlight} opacity="0.48" />
          <circle r="62" fill="none" stroke={p.ink} strokeWidth="1.2" opacity="0.65" />
          <circle r="57" fill="none" stroke={p.ink} strokeWidth="0.55" opacity="0.7" />
          {rosetteEllipses.map((angle) => (
            <ellipse
              key={`rosette-${angle}`}
              rx="57"
              ry="22"
              transform={`rotate(${angle})`}
              fill="none"
              stroke={p.inkSoft}
              strokeWidth="0.55"
              opacity="0.55"
            />
          ))}
          <circle r="38" fill="none" stroke={p.ink} strokeWidth="0.7" strokeDasharray="1.2 2.6" opacity="0.75" />
          <text
            x="0"
            y="38"
            textAnchor="middle"
            fontFamily={SERIF}
            fontSize="112"
            fontWeight="650"
            fill={p.ink}
            opacity="0.15"
          >
            $
          </text>
          <text
            fontFamily={SANS}
            fontSize="6.7"
            fontWeight="700"
            letterSpacing="1.6"
            fill={p.ink}
            opacity="0.75"
          >
            <textPath href="#billRosetteText" startOffset="0%">
              ONE CLICK NOTE · IN CLICKS WE TRUST · ONE CLICK NOTE ·
            </textPath>
          </text>
        </g>

        {/* Fine lathe bands through the side fields */}
        <rect x="92" y="34" width="188" height="236" fill="url(#billLathe)" opacity="0.16" />
        <rect x="456" y="34" width="162" height="236" fill="url(#billLathe)" opacity="0.14" />
        {leftGuilloche.map((index) => (
          <path
            key={`band-${index}`}
            d={`M94 ${82 + index * 19}c34 -14 64 -5 92 4s62 1 92 -11`}
            fill="none"
            stroke={p.inkSoft}
            strokeWidth="0.48"
            opacity="0.35"
          />
        ))}
        <rect x="92" y="92" width="188" height="116" fill="url(#billInkBand)" opacity="0.28" />
        <rect x="456" y="92" width="162" height="116" fill="url(#billInkBand)" opacity="0.25" />

        {/* Right-hand bank seal */}
        <g transform="translate(536 145)">
          <circle r="63" fill={p.highlight} opacity="0.72" />
          {sealPetals.map((angle, index) => (
            <circle
              key={`petal-${index}`}
              cx={Math.cos(angle) * 58.5}
              cy={Math.sin(angle) * 58.5}
              r="4.2"
              fill={p.sealFill}
              stroke={p.ink}
              strokeWidth="0.8"
            />
          ))}
          <circle r="58.5" fill={p.sealFill} stroke={p.ink} strokeWidth="1.5" />
          <circle r="54.5" fill="none" stroke={p.ink} strokeWidth="0.6" />
          <circle r="38" fill={p.highlight} opacity="0.45" />
          <circle r="38" fill="none" stroke={p.ink} strokeWidth="0.7" strokeDasharray="1 2.8" />
          <text fontFamily={SANS} fontSize="6.8" fontWeight="700" letterSpacing="1.65" fill={p.ink}>
            <textPath href="#billSealText" startOffset="1%">
              THE BANK OF MONEY CLICKER ★ ONE CLICK NOTE ★
            </textPath>
          </text>
          <g fill="none" stroke={p.ink} strokeWidth="0.65" opacity="0.55">
            {Array.from({ length: 8 }, (_, index) => (
              <ellipse key={`seal-wave-${index}`} rx="35" ry="12" transform={`rotate(${index * 22.5})`} />
            ))}
          </g>
          <text x="0" y="-4" textAnchor="middle" fontFamily={SERIF} fontSize="18" fontWeight="700" letterSpacing="0.4" fill={p.inkDeep}>
            ONE
          </text>
          <text x="0" y="15" textAnchor="middle" fontFamily={SERIF} fontSize="19" fontWeight="700" letterSpacing="0.4" fill={p.inkDeep}>
            CLICK
          </text>
          <path d="M-24 22h14M10 22h14" stroke={p.ink} strokeWidth="0.9" strokeLinecap="round" />
          <circle cx="0" cy="22" r="1.4" fill={p.accent} />
        </g>

        {/* Security thread between the portrait and the bank seal */}
        <g>
          <rect x="457" y="30" width="7" height="260" fill="url(#billThread)" opacity="0.85" />
          <path d="M459 31V289M462 31V289" stroke={p.highlight} strokeWidth="0.45" strokeDasharray="2 5" opacity="0.7" />
          <path d="M457 31V289M464 31V289" stroke={p.ink} strokeWidth="0.45" opacity="0.55" />
          <text
            x="0"
            y="0"
            transform="translate(463.5 292) rotate(-90)"
            fontFamily={MONO}
            fontSize="4.2"
            letterSpacing="1.1"
            fill={p.ink}
            opacity="0.75"
          >
            ONE CLICK NOTE · ONE CLICK NOTE · ONE CLICK NOTE ·
          </text>
        </g>

        {/* Holographic foil strip */}
        <g>
          <rect x="630" y="32" width="32" height="256" rx="5" fill="url(#billFoil)" stroke={p.ink} strokeWidth="0.85" />
          <g clipPath="url(#billFoilClip)">
            <rect x="630" y="32" width="32" height="256" fill="url(#billFoilWeave)" opacity="0.75" />
            <g fill="none" stroke={p.highlight} strokeWidth="0.7" opacity="0.72">
              <circle cx="646" cy="74" r="10" />
              <circle cx="646" cy="74" r="5" />
              <circle cx="646" cy="144" r="10" />
              <circle cx="646" cy="214" r="10" />
              <circle cx="646" cy="214" r="5" />
              <path d="M646 112v16M646 182v16M646 252v18" />
            </g>
            <path d="M637 36 656 288M651 36 670 288" stroke={p.highlight} strokeWidth="0.6" opacity="0.38" />
          </g>
          <rect x="635.5" y="38" width="21" height="244" rx="3" fill="none" stroke={p.highlight} strokeWidth="0.55" opacity="0.75" />
        </g>

        {/* Central portrait oval */}
        <g>
          <ellipse cx="366" cy="166" rx="88" ry="96" fill={p.highlight} opacity="0.85" />
          <ellipse cx="366" cy="166" rx="88" ry="96" fill="none" stroke={p.ink} strokeWidth="2.2" />
          <ellipse cx="366" cy="166" rx="84" ry="92" fill="none" stroke={p.ink} strokeWidth="0.65" />
          <ellipse cx="366" cy="166" rx="91" ry="99" fill="none" stroke={p.ink} strokeWidth="0.65" opacity="0.8" />
          <ellipse cx="366" cy="166" rx="91" ry="99" fill="none" stroke={p.accent} strokeWidth="3.4" strokeDasharray="0.55 5.3" opacity="0.85" />
          <g clipPath="url(#billPortraitClip)">
            <ellipse cx="366" cy="166" rx="83" ry="91" fill={p.sealFill} />
            <ellipse cx="366" cy="166" rx="83" ry="91" fill="url(#billLathe)" opacity="0.25" />
            <g fill="none" stroke={p.inkSoft} strokeWidth="0.55" opacity="0.5">
              {Array.from({ length: 16 }, (_, index) => (
                <ellipse
                  key={`portrait-wave-${index}`}
                  cx="366"
                  cy="166"
                  rx="66"
                  ry="24"
                  transform={`rotate(${index * 11.25} 366 166)`}
                />
              ))}
            </g>
            <circle cx="366" cy="166" r="68" fill={p.highlight} opacity="0.63" />
            <circle cx="366" cy="166" r="56" fill="none" stroke={p.ink} strokeWidth="0.7" strokeDasharray="1.2 3.2" opacity="0.7" />

            {/* Buck, the cheerful coin mascot */}
            <g>
              <ellipse cx="366" cy="229" rx="46" ry="10" fill={p.inkDeep} opacity="0.13" />
              <circle cx="366" cy="166" r="53" fill="url(#billGold)" stroke={p.ink} strokeWidth="2.6" />
              <circle cx="366" cy="166" r="47.5" fill="none" stroke={p.inkDeep} strokeWidth="1" opacity="0.78" />
              <circle cx="366" cy="166" r="43.5" fill="none" stroke={p.highlight} strokeWidth="0.8" opacity="0.65" />
              <path d="M326 145c6-17 22-28 41-30" fill="none" stroke={p.highlight} strokeWidth="2.6" strokeLinecap="round" opacity="0.7" />
              <g className="buck-eyes">
                <ellipse cx="350" cy="158" rx="6.2" ry="8.2" fill={p.inkDeep} />
                <ellipse cx="382" cy="158" rx="6.2" ry="8.2" fill={p.inkDeep} />
                <circle cx="352.2" cy="155.2" r="2.1" fill={p.highlight} />
                <circle cx="384.2" cy="155.2" r="2.1" fill={p.highlight} />
                <circle cx="347.8" cy="161" r="1" fill={p.highlight} opacity="0.75" />
                <circle cx="379.8" cy="161" r="1" fill={p.highlight} opacity="0.75" />
              </g>
              <path d="M340 145c5-3 11-3 16-1M376 144c5-2 11-2 16 1" fill="none" stroke={p.inkDeep} strokeWidth="2.1" strokeLinecap="round" />
              <ellipse cx="337" cy="174" rx="7" ry="4.2" fill="#E27D62" opacity="0.35" />
              <ellipse cx="395" cy="174" rx="7" ry="4.2" fill="#E27D62" opacity="0.35" />
              <path
                d="M344 178c5.5 11 13 16.5 22 16.5S382.5 189 388 178c-4.2 2-9.8 3-15.2 3S350.2 180 344 178Z"
                fill={p.highlight}
                stroke={p.inkDeep}
                strokeWidth="2.1"
                strokeLinejoin="round"
              />
              <path d="M357 193.5c5.5-2.1 12.5-2.1 18 0" fill="none" stroke={p.inkDeep} strokeWidth="0.8" opacity="0.45" />
              <ellipse cx="351" cy="169" rx="3.1" ry="1.6" fill={p.inkDeep} opacity="0.15" />
              <ellipse cx="381" cy="169" rx="3.1" ry="1.6" fill={p.inkDeep} opacity="0.15" />

              {/* Bow tie */}
              <path d="M362 216 338 204c-2 6.5-2 14 0 21z" fill="#C24A32" stroke={p.inkDeep} strokeWidth="2" strokeLinejoin="round" />
              <path d="M370 216 394 204c2 6.5 2 14 0 21z" fill="#C24A32" stroke={p.inkDeep} strokeWidth="2" strokeLinejoin="round" />
              <path d="M343 207c4 1 9 1 13 0M376 207c5 1 10 1 14 0M343 225c4-1 9-1 13 0M376 225c5-1 10-1 14 0" fill="none" stroke="#F2A174" strokeWidth="1" opacity="0.75" />
              <rect x="359.5" y="208.5" width="13" height="15" rx="4" fill={p.goldLight} stroke={p.inkDeep} strokeWidth="2" />
              <circle cx="366" cy="216" r="1.8" fill={p.goldDark} />
              <path d="M346 197c-5 3-7 7-6 11M386 197c5 3 7 7 6 11" fill="none" stroke={p.inkDeep} strokeWidth="1.4" strokeLinecap="round" />
              <path d="M398 129l1.6 4.2 4.3 1.3-4.3 1.3-1.6 4.2-1.6-4.2-4.3-1.3 4.3-1.3z" fill={p.highlight} opacity="0.95" />
              <path d="M332 191l1 2.4 2.4.8-2.4.8-1 2.4-1-2.4-2.4-.8 2.4-.8z" fill={p.highlight} opacity="0.8" />
            </g>
          </g>
          <circle cx="366" cy="70.5" r="5.2" fill={p.highlight} stroke={p.ink} strokeWidth="1.2" />
          <path d="m366 67.6.8 1.8 1.9.3-1.4 1.4.4 2-1.7-1-1.7 1 .4-2-1.4-1.4 1.9-.3z" fill={p.accent} />
        </g>

        {/* Top and bottom microtext */}
        <text x="380" y="34" textAnchor="middle" fontFamily={SANS} fontSize="4.7" fontWeight="600" letterSpacing="0.52" fill={p.ink} opacity="0.8">
          THIS NOTE IS LEGAL TENDER FOR ALL CLICKS, PUBLIC AND PRIVATE · THIS NOTE IS LEGAL TENDER FOR ALL CLICKS, PUBLIC AND PRIVATE
        </text>
        <text x="380" y="297.8" textAnchor="middle" fontFamily={SANS} fontSize="4.7" fontWeight="600" letterSpacing="0.52" fill={p.ink} opacity="0.8">
          THIS NOTE IS LEGAL TENDER FOR ALL CLICKS, PUBLIC AND PRIVATE · THIS NOTE IS LEGAL TENDER FOR ALL CLICKS, PUBLIC AND PRIVATE
        </text>
        <path d="M94 37h538M94 293.5h538" fill="none" stroke={p.ink} strokeWidth="0.55" opacity="0.5" />

        {/* Serial, bank name, and title */}
        <text x="96" y="48" fontFamily={MONO} fontSize="10.2" fontWeight="600" letterSpacing="1.25" fill={p.inkDeep}>
          {serial}
        </text>
        <text x="96" y="58" fontFamily={SANS} fontSize="4.7" fontWeight="700" letterSpacing="1.05" fill={p.ink} opacity="0.8">
          ONE CLICK NOTE · SERIES 2026
        </text>
        <text x="380" y="45.5" textAnchor="middle" fontFamily={SANS} fontSize="7.4" fontWeight="800" letterSpacing="2.35" fill={p.ink}>
          {COPY.billBank}
        </text>
        <text x="380" y="66" textAnchor="middle" fontFamily={SERIF} fontSize="24.5" fontWeight="700" letterSpacing="2.25" fill={p.inkDeep}>
          {COPY.billTitle}
        </text>
        <path d="M225 72.5c18 3.5 34 3.5 50 0M435 72.5c18 3.5 34 3.5 50 0" fill="none" stroke={p.ink} strokeWidth="0.8" opacity="0.65" />

        {/* Ribbon under the portrait */}
        <g>
          <path d="M281 269.5h170l-10 7.5 10 7.5H281l10-7.5z" fill={p.sealFill} stroke={p.ink} strokeWidth="1.1" strokeLinejoin="round" />
          <path d="M291 272h150M291 281.5h150" fill="none" stroke={p.ink} strokeWidth="0.45" opacity="0.6" />
          <text x="366" y="279.8" textAnchor="middle" fontFamily={SANS} fontSize="7.7" fontWeight="800" letterSpacing="2.1" fill={p.inkDeep}>
            {COPY.billMotto}
          </text>
          <text x="366" y="287.3" textAnchor="middle" fontFamily={SANS} fontSize="4.2" fontWeight="700" letterSpacing="1.25" fill={p.ink} opacity="0.8">
            ONE CLICK NOTE
          </text>
        </g>

        {/* Signatures */}
        <g>
          <text x="166" y="242" textAnchor="middle" fontFamily={SERIF} fontStyle="italic" fontSize="15.5" fontWeight="560" fill={p.inkDeep}>
            Buck T. Founder
          </text>
          <path d="M102 249h128" fill="none" stroke={p.ink} strokeWidth="0.8" />
          <text x="166" y="260" textAnchor="middle" fontFamily={SANS} fontSize="5.1" fontWeight="700" letterSpacing="1.15" fill={p.ink}>
            FOUNDER · MONEY CLICKER
          </text>
          <text x="553" y="242" textAnchor="middle" fontFamily={SERIF} fontStyle="italic" fontSize="15.5" fontWeight="560" fill={p.inkDeep}>
            T. Treasurer
          </text>
          <path d="M490 249h126" fill="none" stroke={p.ink} strokeWidth="0.8" />
          <text x="553" y="260" textAnchor="middle" fontFamily={SANS} fontSize="5.1" fontWeight="700" letterSpacing="1.15" fill={p.ink}>
            TREASURER OF CLICKS
          </text>
        </g>

        {/* Large corner numerals in small engraved medallions */}
        {cornerMarks.map(([cx, cy]) => (
          <g key={`corner-${cx}-${cy}`}>
            <ellipse cx={cx} cy={cy} rx="29" ry="25" fill={p.highlight} fillOpacity="0.87" stroke={p.ink} strokeWidth="1.5" />
            <ellipse cx={cx} cy={cy} rx="25.5" ry="21.5" fill="none" stroke={p.ink} strokeWidth="0.55" strokeDasharray="1.1 2.4" opacity="0.8" />
            <text x={cx} y={cy + 9.5} textAnchor="middle" fontFamily={SERIF} fontSize="27" fontWeight="700" fill={p.inkDeep}>
              1
            </text>
            <path d={`M${cx - 12} ${cy - 17}v-5M${cx} ${cy - 20}v-5M${cx + 12} ${cy - 17}v-5`} stroke={p.ink} strokeWidth="0.65" opacity="0.6" />
          </g>
        ))}

        {/* Corner flourishes just inside the frame */}
        {[
          [36, 36, 1, 1],
          [724, 36, -1, 1],
          [36, 284, 1, -1],
          [724, 284, -1, -1],
        ].map(([x, y, sx, sy], index) => (
          <g key={`flourish-${index}`} transform={`translate(${x} ${y}) scale(${sx} ${sy})`} fill="none" stroke={p.ink} strokeWidth="0.7" opacity="0.75">
            <path d="M0 12V0h12M4 9c5-1 7-4 7-8M9 4h5" />
            <circle cx="13" cy="13" r="1.2" fill={p.accent} stroke="none" />
          </g>
        ))}

        {/* Vertical side legend to the right of the foil */}
        <text
          x="0"
          y="0"
          transform="translate(710 184) rotate(-90)"
          textAnchor="middle"
          fontFamily={SANS}
          fontSize="6.5"
          fontWeight="800"
          letterSpacing="2.2"
          fill={p.ink}
          opacity="0.75"
        >
          ONE CLICK NOTE
        </text>
      </g>

      {/* Soft paper highlight along the top edge */}
      <path d="M29 4.5H731" stroke={p.highlight} strokeWidth="1.4" strokeLinecap="round" opacity="0.6" />
    </svg>
  );
}
