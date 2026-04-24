import type {
  AiMediaAsset,
  AiNavigationItem,
  AiSelectedBlock,
  AiThemeDefinition,
} from '../api/ai'
import blockCatalog from '../../../shared/block-catalog.json'
import iconCatalog from '../../../shared/icon-catalog.json'
import {
  getIndustryProfile,
} from './industryProfiles'

export type BlockCatalogEntry = {
  id: string
  label: string
  category: string
  description: string
  aiHint: string
  defaultVariant: string
  iconPolicy?: 'required' | 'contextual' | 'decorative' | 'none' | string
  variants: Array<{
    id: string
    label: string
    description: string
    fitProfiles?: string[]
    avoidProfiles?: string[]
    styleTags?: string[]
  }>
  fitProfiles?: string[]
  avoidProfiles?: string[]
}

export type BlockDefinition = BlockCatalogEntry & {
  content: string
}

export type BlockVariantDefinition = BlockCatalogEntry['variants'][number]
export type IconCatalogEntry = {
  id: string
  label: string
  description: string
}

type IconRenderMode = 'full' | 'muted' | 'none'

export const AI_STYLE = 'auto-industry'

export const DEFAULT_THEME: AiThemeDefinition = {
  themeId: 'flat-blue-industrial',
  name: 'Flat Blue Industrial',
  primaryColor: '#2563eb',
  primaryTextColor: '#eff6ff',
  backgroundColor: '#eef3f9',
  surfaceColor: '#ffffff',
  surfaceMutedColor: '#f8fbff',
  textColor: '#0f172a',
  textMutedColor: '#64748b',
  borderColor: 'rgba(51, 65, 85, 0.12)',
  density: 'comfortable',
}

const THEME_PRESET_MAP: Record<string, AiThemeDefinition> = {
  'flat-blue-industrial': { ...DEFAULT_THEME },
  'warm-romance-editorial': {
    themeId: 'warm-romance-editorial',
    name: 'Warm Romance Editorial',
    primaryColor: '#c27a86',
    primaryTextColor: '#fff8f7',
    backgroundColor: '#f8f2ef',
    surfaceColor: '#fffdfb',
    surfaceMutedColor: '#f5e9e6',
    textColor: '#2f2430',
    textMutedColor: '#7f6871',
    borderColor: 'rgba(194, 122, 134, 0.18)',
    density: 'airy',
  },
  'clean-trust-blue': {
    themeId: 'clean-trust-blue',
    name: 'Clean Trust Blue',
    primaryColor: '#2563eb',
    primaryTextColor: '#eff6ff',
    backgroundColor: '#f4f8fc',
    surfaceColor: '#ffffff',
    surfaceMutedColor: '#eef5fb',
    textColor: '#10233f',
    textMutedColor: '#5f748f',
    borderColor: 'rgba(37, 99, 235, 0.12)',
    density: 'comfortable',
  },
  'lifestyle-brand-bright': {
    themeId: 'lifestyle-brand-bright',
    name: 'Lifestyle Brand Bright',
    primaryColor: '#d97706',
    primaryTextColor: '#fff9ed',
    backgroundColor: '#fbf8f3',
    surfaceColor: '#ffffff',
    surfaceMutedColor: '#f7efe4',
    textColor: '#261c16',
    textMutedColor: '#7b6758',
    borderColor: 'rgba(217, 119, 6, 0.14)',
    density: 'comfortable',
  },
  'hospitality-amber-soft': {
    themeId: 'hospitality-amber-soft',
    name: 'Hospitality Amber Soft',
    primaryColor: '#b7791f',
    primaryTextColor: '#fffaf0',
    backgroundColor: '#f7f2ea',
    surfaceColor: '#fffdf8',
    surfaceMutedColor: '#f2eadf',
    textColor: '#2f2418',
    textMutedColor: '#7b6a57',
    borderColor: 'rgba(183, 121, 31, 0.16)',
    density: 'airy',
  },
  'editorial-neutral-focus': {
    themeId: 'editorial-neutral-focus',
    name: 'Editorial Neutral Focus',
    primaryColor: '#0f172a',
    primaryTextColor: '#f8fafc',
    backgroundColor: '#f6f5f2',
    surfaceColor: '#ffffff',
    surfaceMutedColor: '#efede7',
    textColor: '#111827',
    textMutedColor: '#6b7280',
    borderColor: 'rgba(17, 24, 39, 0.12)',
    density: 'comfortable',
  },
}

export function resolveThemePreset(themePreset: string | null | undefined): AiThemeDefinition {
  if (!themePreset) {
    return { ...DEFAULT_THEME }
  }

  return { ...(THEME_PRESET_MAP[themePreset] ?? DEFAULT_THEME) }
}

export const THEME_STYLE_START = '/*__AI_THEME_START__*/'
export const THEME_STYLE_END = '/*__AI_THEME_END__*/'

const densityMap = {
  compact: {
    sectionGap: '14px',
    sectionPadding: '20px',
    cardPadding: '18px',
    heroPadding: '24px',
  },
  comfortable: {
    sectionGap: '16px',
    sectionPadding: '22px',
    cardPadding: '22px',
    heroPadding: '28px',
  },
  airy: {
    sectionGap: '20px',
    sectionPadding: '28px',
    cardPadding: '26px',
    heroPadding: '34px',
  },
} as const

export function buildCanvasStyle(theme: AiThemeDefinition): string {
  const density =
    densityMap[theme.density as keyof typeof densityMap] ?? densityMap.comfortable

  return `
    * {
      box-sizing: border-box;
    }

    body {
      margin: 0;
      background: ${theme.backgroundColor};
      color: ${theme.textColor};
      font-family: 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif;
      --site-primary: ${theme.primaryColor};
      --site-primary-contrast: ${theme.primaryTextColor};
      --site-text: ${theme.textColor};
      --site-text-muted: ${theme.textMutedColor};
      --site-surface: ${theme.surfaceColor};
      --site-surface-muted: ${theme.surfaceMutedColor};
      --site-border: ${theme.borderColor};
      --site-border-strong: rgba(37, 99, 235, 0.16);
      --site-shadow-soft: 0 10px 28px rgba(15, 23, 42, 0.05);
      --site-shadow-medium: 0 18px 40px rgba(15, 23, 42, 0.08);
      --site-shadow-large: 0 26px 64px rgba(15, 23, 42, 0.12);
      --site-radius-xl: 28px;
      --site-radius-lg: 22px;
      --site-radius-md: 18px;
      --site-radius-sm: 14px;
      --site-space-1: 8px;
      --site-space-2: 12px;
      --site-space-3: 16px;
      --site-space-4: 24px;
      --site-space-5: 32px;
      --site-space-6: 48px;
      --site-space-7: 72px;
    }

    a {
      color: inherit;
      text-decoration: none;
    }

    .ai-site-shell {
      width: 100%;
      display: grid;
      gap: clamp(20px, 3vw, 28px);
    }

    .ai-site-page {
      width: min(100%, 1220px);
      margin: 0 auto;
      padding: 0 24px 88px;
      display: grid;
      gap: clamp(20px, 3vw, 28px);
    }

    .ai-site-page > * {
      min-width: 0;
    }

    .ai-site-header,
    .ai-site-footer {
      width: 100%;
      position: relative;
      overflow: visible;
      border: 0;
      background: transparent;
      border-radius: 0;
      box-shadow: none;
      padding: 0;
    }

    .ai-site-header__inner,
    .ai-site-footer__inner {
      width: min(100%, 1220px);
      margin: 0 auto;
      position: relative;
      z-index: 1;
    }

    .ai-site-header::before,
    .ai-site-footer::before {
      content: '';
      position: absolute;
      inset: 0;
      z-index: 0;
    }

    .ai-site-header::before {
      background: rgba(255, 255, 255, 0.88);
      border-bottom: 1px solid rgba(15, 23, 42, 0.08);
      backdrop-filter: blur(14px);
    }

    .ai-site-header--sticky-nav {
      position: sticky;
      top: 0;
      z-index: 40;
    }

    .ai-site-header--sticky-nav::before {
      background: rgba(255, 255, 255, 0.96);
      box-shadow: 0 12px 30px rgba(15, 23, 42, 0.08);
    }

    .ai-site-header--sticky-nav .ai-site-header__inner {
      min-height: 60px;
      padding-top: 6px;
      padding-bottom: 6px;
    }

    .ai-site-footer::before {
      background: var(--site-surface-muted);
      border-top: 1px solid var(--site-border);
    }

    .ai-site-header__inner {
      grid-template-columns: minmax(220px, auto) minmax(0, 1fr) auto;
      display: grid;
      align-items: center;
      min-height: 62px;
      padding: 6px 24px;
      gap: 28px;
    }

    .ai-site-footer__inner {
      display: grid;
      margin-top: 0;
      padding: 24px 20px 20px;
      background: transparent;
    }

    .ai-site-header__brand,
    .ai-site-footer__brand {
      display: flex;
      align-items: center;
      gap: 14px;
      min-width: 0;
    }

    .ai-site-header__brand {
      max-width: 340px;
      gap: 10px;
    }

    .ai-site-header__logo {
      width: 40px;
      height: 40px;
      border-radius: 12px;
      border-color: rgba(37, 99, 235, 0.14);
      box-shadow:
        inset 0 1px 0 rgba(255, 255, 255, 0.9),
        0 8px 18px rgba(37, 99, 235, 0.08);
    }

    .ai-site-header__logo img {
      padding: 7px;
    }

    .ai-site-header__logo,
    .ai-site-footer__mark {
      width: 44px;
      height: 44px;
      margin: 0;
      border-radius: var(--site-radius-sm);
      background: var(--site-surface);
      border: 1px solid var(--site-border);
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.8);
    }

    .ai-site-header__logo img,
    .ai-site-footer__mark img {
      object-fit: contain;
      padding: 8px;
    }

    .ai-site-header__meta,
    .ai-site-footer__meta {
      min-width: 0;
    }

    .ai-site-header__eyebrow,
    .ai-site-footer__eyebrow {
      display: none;
    }

    .ai-site-header__title,
    .ai-site-footer__title {
      margin: 0;
      color: var(--site-text);
      font-size: 18px;
      font-weight: 700;
      letter-spacing: 0;
      text-transform: none;
    }

    .ai-site-header__title {
      font-size: 17px;
      font-weight: 800;
      letter-spacing: -0.01em;
      line-height: 1.1;
    }

    .ai-site-header__meta p,
    .ai-site-footer__meta p {
      margin: 4px 0 0;
      color: var(--site-text-muted);
      font-size: 13px;
      line-height: 1.6;
    }

    .ai-site-header__meta p {
      max-width: 24ch;
      font-size: 12px;
      line-height: 1.3;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .ai-site-header__nav,
    .ai-site-footer__links {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      align-items: center;
    }

    .ai-site-header__nav {
      justify-content: center;
      gap: 8px 14px;
      position: relative;
    }

    .ai-site-nav-item {
      position: relative;
      display: flex;
      align-items: center;
    }

    .ai-site-header__nav-link {
      display: inline-flex;
      align-items: center;
      min-height: 40px;
      padding: 0 2px;
      border: 0;
      background: transparent;
      color: rgba(15, 23, 42, 0.76);
      font-size: 14px;
      font-weight: 600;
      position: relative;
      white-space: nowrap;
      transition:
        color 0.18s ease,
        transform 0.18s ease;
    }

    .ai-site-nav-item:first-child > .ai-site-header__nav-link {
      color: var(--site-text);
    }

    .ai-site-nav-item--has-children > .ai-site-header__nav-link {
      gap: 8px;
    }

    .ai-site-nav-item--has-children > .ai-site-header__nav-link::before {
      content: '▾';
      order: 2;
      font-size: 10px;
      line-height: 1;
      color: rgba(15, 23, 42, 0.46);
      transform: translateY(1px);
      transition:
        color 0.18s ease,
        transform 0.18s ease;
    }

    .ai-site-header__actions,
    .ai-site-footer__actions {
      display: flex;
      align-items: center;
      gap: 12px;
      justify-content: flex-end;
    }

    .ai-site-footer__actions {
      margin-top: 18px;
    }

    .ai-site-header__nav-link::after {
      content: '';
      position: absolute;
      left: 0;
      right: 0;
      bottom: 6px;
      height: 2px;
      background: transparent;
      transition: background-color 0.18s ease;
    }

    .ai-site-header__submenu {
      position: absolute;
      top: calc(100% + 10px);
      left: 50%;
      z-index: 24;
      min-width: 188px;
      display: grid;
      gap: 4px;
      padding: 12px;
      border: 1px solid rgba(148, 163, 184, 0.22);
      border-radius: 16px;
      background: rgba(255, 255, 255, 0.98);
      box-shadow: 0 20px 44px rgba(15, 23, 42, 0.12);
      backdrop-filter: blur(12px);
      opacity: 0;
      visibility: hidden;
      pointer-events: none;
      transform: translateX(-50%) translateY(8px);
      transition:
        opacity 0.18s ease,
        transform 0.18s ease,
        visibility 0.18s ease;
    }

    .ai-site-header__submenu-link {
      display: flex;
      align-items: center;
      min-height: 38px;
      padding: 0 12px;
      border-radius: 10px;
      color: rgba(15, 23, 42, 0.78);
      font-size: 13px;
      font-weight: 600;
      transition:
        background-color 0.18s ease,
        color 0.18s ease;
    }

    .ai-site-header__nav-link:hover,
    .ai-site-nav-item--has-children:hover > .ai-site-header__nav-link,
    .ai-site-nav-item--has-children:focus-within > .ai-site-header__nav-link {
      color: var(--site-primary);
      transform: translateY(-1px);
    }

    .ai-site-header__nav-link:hover::after,
    .ai-site-nav-item--has-children:hover > .ai-site-header__nav-link::after,
    .ai-site-nav-item--has-children:focus-within > .ai-site-header__nav-link::after {
      background: var(--site-primary);
    }

    .ai-site-nav-item:first-child > .ai-site-header__nav-link::after {
      background: rgba(37, 99, 235, 0.9);
    }

    .ai-site-nav-item--has-children:hover > .ai-site-header__nav-link::before,
    .ai-site-nav-item--has-children:focus-within > .ai-site-header__nav-link::before {
      color: var(--site-primary);
      transform: translateY(1px) rotate(180deg);
    }

    .ai-site-nav-item--has-children:hover > .ai-site-header__submenu,
    .ai-site-nav-item--has-children:focus-within > .ai-site-header__submenu {
      opacity: 1;
      visibility: visible;
      pointer-events: auto;
      transform: translateX(-50%) translateY(0);
    }

    .ai-site-header__submenu-link:hover,
    .ai-site-header__submenu-link:focus-visible {
      background: rgba(37, 99, 235, 0.08);
      color: var(--site-primary);
      outline: none;
    }

    .ai-site-header__nav-link:focus-visible,
    .ai-site-header__submenu-link:focus-visible,
    .ai-site-footer__links a:focus-visible {
      outline: 2px solid rgba(37, 99, 235, 0.4);
      outline-offset: 4px;
      border-radius: 8px;
    }

    .ai-site-header__actions .ai-site-button,
    .ai-site-footer__actions .ai-site-button {
      min-height: 40px;
      padding: 0 16px;
    }

    .ai-site-header__actions {
      flex-shrink: 0;
    }

    .ai-site-header__actions .ai-site-button {
      min-height: 38px;
      padding: 0 16px;
      font-size: 13px;
      font-weight: 700;
      min-width: 108px;
      white-space: nowrap;
      line-height: 1;
      box-shadow: 0 8px 18px rgba(37, 99, 235, 0.1);
    }

    .ai-site-header__actions .ai-site-button--primary {
      background: #2563eb;
      border: 1px solid #1d4ed8;
      color: #eff6ff;
      box-shadow: 0 10px 22px rgba(37, 99, 235, 0.22);
    }

    .ai-site-header__actions .ai-site-button--primary:hover {
      background: #1d4ed8;
      border-color: #1e40af;
      color: #eff6ff;
    }

    .ai-site-header--center-nav .ai-site-header__inner {
      grid-template-columns: 1fr;
      justify-items: center;
      text-align: center;
    }

    .ai-site-header--center-nav .ai-site-header__brand {
      flex-direction: column;
    }

    .ai-site-header--compact-bar .ai-site-header__inner {
      grid-template-columns: auto 1fr;
    }

    .ai-site-header--compact-bar .ai-site-header__meta p,
    .ai-site-header--compact-bar .ai-site-header__actions {
      display: none;
    }

    .ai-site-header--compact-bar .ai-site-header__nav {
      justify-content: flex-end;
    }

    .ai-site-header--brand-bar::before {
      background:
        linear-gradient(180deg, rgba(255, 255, 255, 0.96), rgba(255, 255, 255, 0.92)),
        linear-gradient(90deg, rgba(37, 99, 235, 0.04), transparent);
      border-bottom: 1px solid rgba(148, 163, 184, 0.12);
    }

    .ai-site-header--brand-bar .ai-site-header__inner {
      min-height: 78px;
      padding: 12px 24px;
      gap: 32px;
    }

    .ai-site-header--brand-bar .ai-site-header__brand {
      max-width: 420px;
      gap: 14px;
    }

    .ai-site-header--brand-bar .ai-site-header__logo {
      width: 48px;
      height: 48px;
      border-radius: 16px;
      box-shadow: 0 14px 26px rgba(15, 23, 42, 0.08);
    }

    .ai-site-header--brand-bar .ai-site-header__title {
      font-size: 19px;
    }

    .ai-site-header--brand-bar .ai-site-header__meta p {
      max-width: 28ch;
      white-space: normal;
      line-height: 1.45;
    }

    .ai-site-header--brand-bar .ai-site-header__nav {
      justify-content: flex-end;
      gap: 14px 22px;
    }

    .ai-site-header--brand-bar .ai-site-header__nav-link {
      font-weight: 500;
    }

    .ai-site-header--brand-bar .ai-site-header__actions .ai-site-button--primary {
      background: var(--site-primary);
      border-color: transparent;
      color: var(--site-primary-contrast);
      box-shadow: 0 12px 26px rgba(15, 23, 42, 0.12);
    }

    .ai-site-header--trust-nav::before {
      background: rgba(255, 255, 255, 0.98);
      border-bottom: 1px solid rgba(148, 163, 184, 0.18);
      box-shadow: 0 16px 34px rgba(15, 23, 42, 0.06);
    }

    .ai-site-header--trust-nav .ai-site-header__inner {
      min-height: 72px;
      padding: 10px 24px;
      gap: 22px;
    }

    .ai-site-header--trust-nav .ai-site-header__nav {
      justify-content: center;
      gap: 8px;
      padding: 4px 12px;
      border: 1px solid var(--site-border);
      background: var(--site-surface-muted);
      border-radius: 999px;
    }

    .ai-site-header--trust-nav .ai-site-header__nav-link {
      min-height: 34px;
      padding: 0 12px;
      font-size: 13px;
      font-weight: 600;
    }

    .ai-site-header--trust-nav .ai-site-header__actions .ai-site-button--primary {
      background: var(--site-surface);
      border-color: var(--site-border-strong);
      color: var(--site-primary);
      box-shadow: none;
    }

    .ai-site-header--showcase-nav::before {
      background:
        linear-gradient(180deg, rgba(255, 255, 255, 0.92), rgba(255, 255, 255, 0.96)),
        linear-gradient(90deg, rgba(15, 23, 42, 0.02), rgba(37, 99, 235, 0.03));
      border-bottom: 1px solid rgba(148, 163, 184, 0.1);
    }

    .ai-site-header--showcase-nav .ai-site-header__inner {
      min-height: 74px;
      padding: 10px 24px;
      gap: 20px;
    }

    .ai-site-header--showcase-nav .ai-site-header__meta p {
      display: none;
    }

    .ai-site-header--showcase-nav .ai-site-header__nav {
      justify-content: flex-start;
      gap: 12px 18px;
    }

    .ai-site-header--showcase-nav .ai-site-header__nav-link {
      font-weight: 500;
      color: rgba(15, 23, 42, 0.82);
    }

    .ai-site-header--showcase-nav .ai-site-header__actions .ai-site-button--primary {
      background: rgba(255, 255, 255, 0.84);
      border-color: var(--site-border-strong);
      color: var(--site-text);
      box-shadow: none;
    }

    .ai-site-footer--info-columns .ai-site-footer__inner {
      grid-template-columns: minmax(0, 1.2fr) minmax(0, 0.8fr);
      align-items: start;
    }

    .ai-site-footer--simple-bar .ai-site-footer__inner {
      grid-template-columns: auto 1fr;
      align-items: center;
    }

    .ai-site-footer--contact-footer .ai-site-footer__inner {
      grid-template-columns: minmax(0, 1fr) auto;
      align-items: center;
    }

    .ai-site-footer__links {
      display: grid;
      grid-template-columns: repeat(2, minmax(120px, 1fr));
      gap: 10px 24px;
      align-items: start;
    }

    .ai-site-footer__links a {
      display: inline-flex;
      align-items: center;
      min-height: 44px;
      padding: 0;
      border: 0;
      background: transparent;
      color: var(--site-text-muted);
      font-size: 14px;
      font-weight: 500;
      transition: color 0.18s ease;
    }

    .ai-site-footer__links a:hover {
      color: var(--site-primary);
    }

    .ai-site-footer--simple-bar .ai-site-footer__links {
      grid-template-columns: repeat(4, auto);
      justify-content: flex-end;
      gap: 14px 22px;
    }

    .ai-site-hero__main {
      display: grid;
      align-content: center;
    }

    .ai-site-hero__main > .ai-site-tag {
      margin-bottom: 10px;
    }

    .ai-site-hero__main > .ai-site-icon-badge {
      margin-bottom: 12px;
    }

    .ai-site-hero__aside {
      grid-template-rows: minmax(240px, 1fr) repeat(3, auto);
      gap: 12px;
    }

    .ai-site-hero__visual {
      min-height: 260px;
      box-shadow: var(--site-shadow-medium);
    }

    .ai-site-hero__aside .ai-site-metric {
      padding: 18px;
      background: var(--site-surface-muted);
      box-shadow: none;
      border-color: rgba(37, 99, 235, 0.1);
    }

    .ai-site-hero__aside .ai-site-metric span {
      display: block;
      min-height: auto;
      padding: 0;
      border: 0;
      background: transparent;
      color: var(--site-text-muted);
      letter-spacing: 0.08em;
    }

    .ai-site-hero__aside .ai-site-metric strong {
      margin-top: 8px;
      font-size: 24px;
    }

    .ai-site-hero,
    .ai-site-grid,
    .ai-site-steps,
    .ai-site-contact,
    .ai-site-logo-row,
    .ai-site-stats-strip,
    .ai-site-faq-list {
      display: grid;
      gap: ${density.sectionGap};
    }

    .ai-site-hero,
    .ai-site-panel,
    .ai-site-contact,
    .ai-site-card,
    .ai-site-price-card,
    .ai-site-quote,
    .ai-site-faq-item,
    .ai-site-step,
    .ai-site-metric {
      border: 1px solid var(--site-border);
      background: var(--site-surface);
      border-radius: var(--site-radius-lg);
      box-shadow: var(--site-shadow-soft);
    }

    .ai-site-hero {
      grid-template-columns: minmax(0, 1.15fr) minmax(280px, 0.85fr);
      padding: ${density.heroPadding};
      box-shadow: var(--site-shadow-medium);
    }

    .ai-site-hero__aside {
      display: grid;
      gap: 14px;
    }

    .ai-site-tag,
    .ai-site-card__label,
    .ai-site-metric span,
    .ai-site-step__index,
    .ai-site-logo {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-height: 28px;
      padding: 0 12px;
      border: 1px solid var(--site-border-strong);
      background: rgba(37, 99, 235, 0.08);
      color: var(--site-primary);
      border-radius: 999px;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
    }

    .ai-site-logo {
      min-height: 52px;
      background: var(--site-surface);
    }

    .ai-site-icon,
    .ai-site-item-icon {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 22px;
      height: 22px;
      color: var(--site-primary);
      flex-shrink: 0;
    }

    .ai-site-icon svg,
    .ai-site-item-icon svg {
      width: 100%;
      height: 100%;
      display: block;
      fill: none;
      stroke: currentColor;
      stroke-width: 1.8;
      stroke-linecap: round;
      stroke-linejoin: round;
    }

    .ai-site-icon--muted,
    .ai-site-icon-badge--muted,
    .ai-site-card__icon--muted,
    .ai-site-step__icon--muted,
    .ai-site-metric__icon--muted {
      opacity: 0.42;
      transform: scale(0.92);
    }

    .ai-site-icon-badge {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 46px;
      height: 46px;
      margin-bottom: 16px;
      border: 1px solid var(--site-border);
      background: rgba(37, 99, 235, 0.08);
      color: var(--site-primary);
      border-radius: var(--site-radius-sm);
    }

    .ai-site-media,
    .ai-site-item-media {
      display: block;
      overflow: hidden;
      border: 1px solid var(--site-border);
      background: var(--site-surface-muted);
      border-radius: var(--site-radius-md);
    }

    .ai-site-media img,
    .ai-site-item-media img {
      width: 100%;
      height: 100%;
      display: block;
      object-fit: cover;
    }

    .ai-site-media {
      min-height: 220px;
    }

    .ai-site-item-media {
      height: 160px;
      margin-bottom: 14px;
    }

    .ai-site-header__logo.ai-site-item-media {
      width: 36px;
      height: 36px;
      min-height: 36px;
      margin-bottom: 0;
      border-radius: 10px;
      flex-shrink: 0;
    }

    .ai-site-header__logo.ai-site-item-media img {
      object-fit: contain;
      padding: 6px;
    }

    .ai-site-footer__mark.ai-site-item-media {
      width: 40px;
      height: 40px;
      min-height: 40px;
      margin-bottom: 0;
      flex-shrink: 0;
    }

    .ai-site-footer__mark.ai-site-item-media img {
      object-fit: contain;
      padding: 7px;
    }

    .ai-site-feature-list__item,
    .ai-site-card,
    .ai-site-step,
    .ai-site-price-card,
    .ai-site-faq-item {
      position: relative;
    }

    .ai-site-card__icon,
    .ai-site-step__icon,
    .ai-site-metric__icon {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 40px;
      height: 40px;
      margin-bottom: 14px;
      border: 1px solid var(--site-border);
      background: rgba(37, 99, 235, 0.08);
      color: var(--site-primary);
      border-radius: var(--site-radius-sm);
    }

    .ai-site-icon-badge--muted,
    .ai-site-card__icon--muted,
    .ai-site-step__icon--muted,
    .ai-site-metric__icon--muted {
      border-color: rgba(148, 163, 184, 0.12);
      background: rgba(148, 163, 184, 0.06);
      color: color-mix(in srgb, var(--site-primary) 24%, #94a3b8 76%);
      box-shadow: none;
    }

    .ai-site-hero h1,
    .ai-site-card h2,
    .ai-site-card h3,
    .ai-site-panel h2,
    .ai-site-contact h2,
    .ai-site-price-card h3,
    .ai-site-faq-item h3,
    .ai-site-step h3 {
      margin: 0;
      color: var(--site-text);
      line-height: 1.08;
    }

    .ai-site-hero h1 {
      max-width: 11ch;
      margin-top: 18px;
      font-size: clamp(50px, 7vw, 92px);
      letter-spacing: -0.04em;
      text-transform: none;
    }

    .ai-site-hero p,
    .ai-site-card p,
    .ai-site-panel p,
    .ai-site-contact p,
    .ai-site-price-card p,
    .ai-site-quote p,
    .ai-site-faq-item p,
    .ai-site-step p {
      color: var(--site-text-muted);
      line-height: 1.72;
    }

    .ai-site-hero p {
      max-width: 54ch;
      margin: 18px 0 0;
      font-size: 17px;
    }

    .ai-site-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 14px;
      margin-top: 28px;
    }

    .ai-site-button {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-height: 44px;
      padding: 0 20px;
      border: 1px solid var(--site-border);
      background: var(--site-surface);
      color: var(--site-text);
      font-size: 14px;
      font-weight: 600;
      border-radius: 999px;
      transition:
        transform 0.18s ease,
        border-color 0.18s ease,
        background-color 0.18s ease,
        color 0.18s ease,
        box-shadow 0.18s ease;
    }

    .ai-site-button--primary {
      background: var(--site-primary);
      border-color: transparent;
      color: var(--site-primary-contrast);
      box-shadow: 0 12px 24px rgba(37, 99, 235, 0.18);
    }

    .ai-site-button--secondary {
      background: var(--site-surface);
    }

    .ai-site-button:hover {
      transform: translateY(-1px);
      border-color: var(--site-border-strong);
    }

    .ai-site-button--primary:hover {
      background: #1d4ed8;
    }

    .ai-site-section {
      margin-top: 0;
    }

    .ai-site-grid--2 {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .ai-site-grid--3,
    .ai-site-steps {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }

    .ai-site-stats-strip {
      grid-template-columns: repeat(4, minmax(0, 1fr));
    }

    .ai-site-section__header {
      display: grid;
      gap: 12px;
      margin-bottom: 0;
      max-width: 760px;
    }

    .ai-site-section__header h2 {
      margin-top: 0;
      font-size: clamp(30px, 4vw, 48px);
      line-height: 1.08;
      letter-spacing: -0.03em;
      text-transform: none;
    }

    .ai-site-section__header p {
      margin-top: 0;
      font-size: 16px;
    }

    .ai-site-text-section {
      padding: clamp(28px, 4vw, 42px);
    }

    .ai-site-text-section--centered .ai-site-section__header {
      margin: 0 auto;
      justify-items: center;
      text-align: center;
    }

    .ai-site-heading-block,
    .ai-site-paragraph-block,
    .ai-site-image-block,
    .ai-site-button-group,
    .ai-site-layout-slot,
    .ai-site-card-basic {
      padding: clamp(22px, 3vw, 34px);
    }

    .ai-site-heading-block__inner h2 {
      margin: 0;
      color: var(--site-text);
      font-size: clamp(28px, 4vw, 56px);
      line-height: 1.08;
      letter-spacing: -0.03em;
    }

    .ai-site-heading-block--centered {
      text-align: center;
    }

    .ai-site-paragraph-block__inner {
      max-width: 68ch;
    }

    .ai-site-paragraph-block__inner p {
      margin: 0;
      color: var(--site-text-muted);
      font-size: 16px;
      line-height: 1.78;
    }

    .ai-site-paragraph-block--centered .ai-site-paragraph-block__inner {
      margin: 0 auto;
      text-align: center;
    }

    .ai-site-image-block {
      gap: 16px;
    }

    .ai-site-image-block__media {
      min-height: 280px;
    }

    .ai-site-image-block--wide .ai-site-image-block__media {
      min-height: 360px;
    }

    .ai-site-image-block__caption {
      margin: 0;
      color: var(--site-text-muted);
      font-size: 14px;
      line-height: 1.7;
    }

    .ai-site-image-text-stack {
      display: grid;
      align-content: start;
      gap: 0;
    }

    .ai-site-image-text-stack__media {
      height: 220px;
      margin-bottom: 16px;
    }

    .ai-site-image-text-stack h3 {
      margin-top: 12px;
      color: var(--site-text);
      font-size: clamp(24px, 3vw, 30px);
      letter-spacing: -0.02em;
    }

    .ai-site-image-text-stack p {
      margin: 12px 0 0;
      color: var(--site-text-muted);
      line-height: 1.72;
    }

    .ai-site-image-text-stack--compact .ai-site-image-text-stack__media {
      height: 180px;
    }

    .ai-site-button-group {
      display: flex;
      flex-wrap: wrap;
      gap: 14px;
      align-items: center;
      background: transparent;
      border: 0;
      box-shadow: none;
      padding: 0;
    }

    .ai-site-button-group--stack {
      display: grid;
      justify-items: start;
    }

    .ai-site-action-single {
      display: flex;
      align-items: center;
      justify-content: flex-start;
      background: transparent;
      border: 0;
      box-shadow: none;
      padding: 0;
    }

    .ai-site-button--with-icon {
      gap: 10px;
    }

    .ai-site-button__icon {
      width: 18px;
      height: 18px;
    }

    .ai-site-inline-link-block {
      background: transparent;
      border: 0;
      box-shadow: none;
      padding: 0;
    }

    .ai-site-inline-link {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      color: var(--site-primary);
      font-size: 15px;
      font-weight: 700;
      line-height: 1.6;
      text-decoration: none;
      border-bottom: 1px solid transparent;
      transition:
        color 0.18s ease,
        border-color 0.18s ease,
        transform 0.18s ease;
    }

    .ai-site-inline-link:hover {
      color: color-mix(in srgb, var(--site-primary) 86%, #1e3a8a 14%);
      border-color: currentColor;
      transform: translateY(-1px);
    }

    .ai-site-inline-link-block--emphasis .ai-site-inline-link {
      font-size: 16px;
      letter-spacing: 0.02em;
    }

    .ai-site-layout-block {
      display: grid;
      gap: clamp(16px, 2vw, 22px);
    }

    .ai-site-layout-block--2 {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .ai-site-layout-block--sidebar {
      grid-template-columns: minmax(220px, 0.72fr) minmax(0, 1.28fr);
    }

    .ai-site-layout-block--3 {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }

    .ai-site-layout-block--feature-first {
      grid-template-columns: minmax(0, 1.2fr) repeat(2, minmax(0, 0.9fr));
    }

    .ai-site-layout-slot {
      display: grid;
      align-content: start;
      min-height: 180px;
      border: 1px dashed color-mix(in srgb, var(--site-primary) 22%, #cbd5e1 78%);
      background: color-mix(in srgb, var(--site-primary) 4%, var(--site-surface) 96%);
      box-shadow: none;
      position: relative;
    }

    .ai-site-layout-slot__placeholder {
      display: grid;
      gap: 10px;
      align-content: center;
      min-height: 180px;
      padding: clamp(22px, 3vw, 34px);
      text-align: center;
      pointer-events: none;
    }

    .ai-site-layout-slot:has(> :not(.ai-site-layout-slot__placeholder)) > .ai-site-layout-slot__placeholder {
      display: none;
    }

    .ai-site-layout-slot__placeholder strong {
      margin: 0;
      color: var(--site-text);
      font-size: clamp(22px, 3vw, 30px);
      line-height: 1.14;
    }

    .ai-site-layout-slot__placeholder p {
      margin: 0;
      color: var(--site-text-muted);
      line-height: 1.7;
    }

    .ai-site-layout-slot > :not(.ai-site-layout-slot__placeholder) {
      min-width: 0;
    }

    .ai-site-layout-slot > :not(.ai-site-layout-slot__placeholder) + :not(.ai-site-layout-slot__placeholder) {
      margin-top: 16px;
    }

    .ai-site-layout-slot p {
      margin: 10px 0 0;
      color: var(--site-text-muted);
      line-height: 1.7;
    }

    .ai-site-layout-slot--featured {
      background: color-mix(in srgb, var(--site-primary) 8%, var(--site-surface) 92%);
      border-style: solid;
      box-shadow: var(--site-shadow-soft);
    }

    .ai-site-card-basic {
      display: grid;
      align-content: start;
      gap: 0;
    }

    .ai-site-card-basic__media {
      height: 220px;
      margin-bottom: 16px;
    }

    .ai-site-card-basic h3 {
      margin-top: 12px;
      color: var(--site-text);
      font-size: clamp(24px, 3vw, 30px);
      letter-spacing: -0.02em;
    }

    .ai-site-card-basic p {
      margin: 12px 0 0;
      color: var(--site-text-muted);
      line-height: 1.72;
    }

    .ai-site-card-basic .ai-site-button {
      margin-top: 18px;
      width: fit-content;
    }

    .ai-site-card-basic--outlined {
      border-style: dashed;
      box-shadow: none;
      background: color-mix(in srgb, var(--site-primary) 2%, var(--site-surface) 98%);
    }

    .ai-site-quote-block {
      padding: clamp(28px, 4vw, 42px);
      border-left: 3px solid var(--site-primary);
      background: linear-gradient(180deg, rgba(37, 99, 235, 0.04), rgba(255, 255, 255, 0));
    }

    .ai-site-quote-block__content {
      margin: 0;
      color: var(--site-text);
      font-size: clamp(24px, 3vw, 36px);
      line-height: 1.5;
      letter-spacing: -0.02em;
    }

    .ai-site-quote-block__author {
      margin: 16px 0 0;
      color: var(--site-text-muted);
      font-size: 14px;
      font-weight: 600;
      letter-spacing: 0.04em;
    }

    .ai-site-quote-block--centered {
      text-align: center;
      border-left: 0;
      border-top: 3px solid var(--site-primary);
    }

    .ai-site-list-block__items {
      display: grid;
      gap: 12px;
      margin: 20px 0 0;
      padding: 0;
      list-style: none;
    }

    .ai-site-list-block__items li {
      position: relative;
      padding-left: 20px;
      color: var(--site-text-muted);
      line-height: 1.7;
    }

    .ai-site-list-block__items li::before {
      content: '';
      position: absolute;
      left: 0;
      top: 10px;
      width: 8px;
      height: 8px;
      border-radius: 999px;
      background: color-mix(in srgb, var(--site-primary) 70%, #dbeafe 30%);
    }

    .ai-site-list-block--checklist .ai-site-list-block__items li {
      padding-left: 28px;
    }

    .ai-site-list-block--checklist .ai-site-list-block__items li::before {
      width: 14px;
      height: 14px;
      top: 6px;
      border-radius: 4px;
      background:
        linear-gradient(135deg, var(--site-primary), color-mix(in srgb, var(--site-primary) 70%, #dbeafe 30%));
      box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.4);
    }

    .ai-site-gallery-block__grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: clamp(16px, 2vw, 22px);
      margin-top: 20px;
    }

    .ai-site-gallery-block__item {
      min-height: 220px;
    }

    .ai-site-gallery-block__media {
      height: 100%;
      min-height: 220px;
      margin-bottom: 0;
    }

    .ai-site-gallery-block--mosaic .ai-site-gallery-block__item--featured {
      grid-column: span 2;
      min-height: 320px;
    }

    .ai-site-gallery-block--mosaic .ai-site-gallery-block__item--featured .ai-site-gallery-block__media {
      min-height: 320px;
    }

    .ai-site-form-block__form {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 16px;
      margin-top: 20px;
    }

    .ai-site-form-block__field {
      display: grid;
      gap: 8px;
    }

    .ai-site-form-block__field--full {
      grid-column: 1 / -1;
    }

    .ai-site-form-block__field span {
      color: var(--site-text);
      font-size: 13px;
      font-weight: 700;
    }

    .ai-site-form-block__field input,
    .ai-site-form-block__field textarea {
      width: 100%;
      min-height: 46px;
      padding: 0 14px;
      border: 1px solid var(--site-border);
      border-radius: var(--site-radius-sm);
      background: var(--site-surface);
      color: var(--site-text);
      font: inherit;
    }

    .ai-site-form-block__field textarea {
      min-height: 120px;
      padding: 14px;
      resize: vertical;
    }

    .ai-site-form-block--inline .ai-site-form-block__form {
      grid-template-columns: repeat(3, minmax(0, 1fr));
      align-items: end;
    }

    .ai-site-form-block--inline .ai-site-form-block__field--full {
      grid-column: auto;
    }

    .ai-site-contact-info__list {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: clamp(16px, 2vw, 22px);
      margin-top: 20px;
    }

    .ai-site-contact-info__item {
      display: grid;
      gap: 8px;
      padding: 20px;
      border: 1px solid var(--site-border);
      border-radius: var(--site-radius-md);
      background: var(--site-surface);
      box-shadow: var(--site-shadow-soft);
    }

    .ai-site-contact-info__item strong {
      color: var(--site-text);
      font-size: 14px;
      font-weight: 700;
      letter-spacing: 0.04em;
    }

    .ai-site-contact-info__item p {
      margin: 0;
      color: var(--site-text-muted);
      line-height: 1.7;
    }

    .ai-site-contact-info--inline .ai-site-contact-info__list {
      grid-template-columns: 1fr;
    }

    .ai-site-contact-info--inline .ai-site-contact-info__item {
      padding: 16px 0;
      border: 0;
      border-bottom: 1px solid var(--site-border);
      border-radius: 0;
      box-shadow: none;
      background: transparent;
    }

    .ai-site-map-block {
      display: grid;
      gap: 20px;
    }

    .ai-site-map-block__media {
      min-height: 320px;
    }

    .ai-site-map-block--split {
      grid-template-columns: minmax(0, 0.82fr) minmax(320px, 1.18fr);
      align-items: center;
    }

    .ai-site-stat-block {
      display: grid;
      gap: 10px;
      justify-items: start;
      padding: clamp(24px, 3vw, 34px);
      text-align: left;
    }

    .ai-site-stat-block strong {
      color: var(--site-text);
      font-size: clamp(42px, 6vw, 72px);
      line-height: 1;
      letter-spacing: -0.04em;
    }

    .ai-site-stat-block span {
      color: var(--site-text-muted);
      font-size: 15px;
      line-height: 1.6;
    }

    .ai-site-stat-block--minimal {
      padding: 18px 22px;
      box-shadow: none;
      background: color-mix(in srgb, var(--site-primary) 3%, var(--site-surface) 97%);
    }

    .ai-site-stat-block--minimal strong {
      font-size: clamp(30px, 4vw, 48px);
    }

    .ai-site-quote-block {
      padding: clamp(28px, 4vw, 42px);
      border-left: 3px solid var(--site-primary);
      background: linear-gradient(180deg, rgba(37, 99, 235, 0.04), rgba(255, 255, 255, 0));
    }

    .ai-site-quote-block__content {
      margin: 0;
      color: var(--site-text);
      font-size: clamp(24px, 3vw, 36px);
      line-height: 1.5;
      letter-spacing: -0.02em;
    }

    .ai-site-quote-block__author {
      margin: 16px 0 0;
      color: var(--site-text-muted);
      font-size: 14px;
      font-weight: 600;
      letter-spacing: 0.04em;
    }

    .ai-site-quote-block--centered {
      text-align: center;
      border-left: 0;
      border-top: 3px solid var(--site-primary);
    }

    .ai-site-list-block__items {
      display: grid;
      gap: 12px;
      margin: 20px 0 0;
      padding: 0;
      list-style: none;
    }

    .ai-site-list-block__items li {
      position: relative;
      padding-left: 20px;
      color: var(--site-text-muted);
      line-height: 1.7;
    }

    .ai-site-list-block__items li::before {
      content: '';
      position: absolute;
      left: 0;
      top: 10px;
      width: 8px;
      height: 8px;
      border-radius: 999px;
      background: color-mix(in srgb, var(--site-primary) 70%, #dbeafe 30%);
    }

    .ai-site-list-block--checklist .ai-site-list-block__items li {
      padding-left: 28px;
    }

    .ai-site-list-block--checklist .ai-site-list-block__items li::before {
      width: 14px;
      height: 14px;
      top: 6px;
      border-radius: 4px;
      background:
        linear-gradient(135deg, var(--site-primary), color-mix(in srgb, var(--site-primary) 70%, #dbeafe 30%));
      box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.4);
    }

    .ai-site-gallery-block__grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: clamp(16px, 2vw, 22px);
      margin-top: 20px;
    }

    .ai-site-gallery-block__item {
      min-height: 220px;
    }

    .ai-site-gallery-block__media {
      height: 100%;
      min-height: 220px;
      margin-bottom: 0;
    }

    .ai-site-gallery-block--mosaic .ai-site-gallery-block__item--featured {
      grid-column: span 2;
      min-height: 320px;
    }

    .ai-site-gallery-block--mosaic .ai-site-gallery-block__item--featured .ai-site-gallery-block__media {
      min-height: 320px;
    }

    .ai-site-story {
      display: grid;
      grid-template-columns: minmax(0, 0.95fr) minmax(300px, 1.05fr);
      align-items: center;
      gap: clamp(20px, 3vw, 36px);
      padding: clamp(24px, 3.2vw, 40px);
    }

    .ai-site-story--media-first {
      grid-template-columns: minmax(300px, 1.05fr) minmax(0, 0.95fr);
    }

    .ai-site-story__copy {
      display: grid;
      gap: 14px;
      align-content: center;
    }

    .ai-site-story__copy h2 {
      margin: 0;
      font-size: clamp(28px, 4vw, 44px);
      line-height: 1.08;
      letter-spacing: -0.03em;
    }

    .ai-site-story__copy p {
      margin: 0;
      max-width: 44ch;
      color: var(--site-text-muted);
      line-height: 1.72;
    }

    .ai-site-story__visual {
      min-height: 280px;
      box-shadow: var(--site-shadow-medium);
    }

    .ai-site-story--feature-copy .ai-site-story__copy h2 {
      font-size: clamp(32px, 4.2vw, 52px);
    }

    .ai-site-story--feature-copy .ai-site-story__visual {
      min-height: 320px;
    }

    .ai-site-simple-list {
      display: grid;
      gap: 10px;
      margin: 6px 0 0;
      padding: 0;
      list-style: none;
    }

    .ai-site-simple-list li {
      position: relative;
      padding-left: 18px;
      color: var(--site-text-muted);
      line-height: 1.68;
    }

    .ai-site-simple-list li::before {
      content: '';
      position: absolute;
      left: 0;
      top: 10px;
      width: 8px;
      height: 8px;
      border-radius: 999px;
      background: rgba(37, 99, 235, 0.26);
    }

    .ai-site-divider {
      border: 0;
      box-shadow: none;
      background: transparent;
      padding: 8px 0;
    }

    .ai-site-divider__inner {
      width: min(100%, 1220px);
      margin: 0 auto;
      padding: 0 24px;
    }

    .ai-site-divider__line {
      height: 1px;
      background: var(--site-border);
    }

    .ai-site-divider__label {
      display: inline-flex;
      align-items: center;
      min-height: 28px;
      padding: 0 12px;
      margin: 0 auto 14px;
      border: 1px solid var(--site-border);
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.72);
      color: var(--site-text-muted);
      font-size: 12px;
      font-weight: 600;
    }

    .ai-site-divider--space .ai-site-divider__line {
      display: none;
    }

    .ai-site-divider--space .ai-site-divider__inner {
      min-height: 56px;
      display: grid;
      place-items: center;
    }

    .ai-site-card,
    .ai-site-price-card,
    .ai-site-quote,
    .ai-site-faq-item,
    .ai-site-step,
    .ai-site-metric {
      padding: ${density.cardPadding};
      transition:
        transform 0.18s ease,
        box-shadow 0.18s ease,
        border-color 0.18s ease;
    }

    .ai-site-card {
      position: relative;
    }

    .ai-site-card::before {
      display: none;
    }

    .ai-site-card:hover,
    .ai-site-price-card:hover,
    .ai-site-quote:hover,
    .ai-site-faq-item:hover,
    .ai-site-step:hover,
    .ai-site-metric:hover {
      transform: translateY(-2px);
      border-color: var(--site-border-strong);
      box-shadow: var(--site-shadow-medium);
    }

    .ai-site-card h3,
    .ai-site-price-card h3,
    .ai-site-faq-item h3,
    .ai-site-step h3 {
      margin-top: 14px;
      font-size: clamp(22px, 3vw, 30px);
      letter-spacing: -0.02em;
      text-transform: none;
    }

    .ai-site-card p,
    .ai-site-price-card p,
    .ai-site-faq-item p,
    .ai-site-step p {
      margin: 12px 0 0;
    }

    .ai-site-metric strong {
      display: block;
      margin-top: 14px;
      color: var(--site-text);
      font-size: 30px;
      line-height: 1;
      text-transform: none;
    }

    .ai-site-price-card strong {
      display: block;
      margin-top: 14px;
      color: var(--site-primary);
      font-size: 28px;
      font-weight: 700;
    }

    .ai-site-price-card .ai-site-button {
      margin-top: 18px;
    }

    .ai-site-contact {
      grid-template-columns: minmax(0, 1.1fr) minmax(260px, 0.9fr);
      align-items: center;
      padding: ${density.sectionPadding} 28px;
    }

    .ai-site-contact h2 {
      margin-top: 16px;
      font-size: 42px;
      text-transform: uppercase;
    }

    .ai-site-contact p {
      margin-top: 12px;
    }

    .ai-site-hero--centered {
      grid-template-columns: 1fr;
      text-align: center;
      justify-items: center;
    }

    .ai-site-hero--centered .ai-site-hero__main {
      max-width: 760px;
    }

    .ai-site-hero--centered .ai-site-actions,
    .ai-site-contact--centered .ai-site-button {
      justify-content: center;
    }

    .ai-site-hero--compact {
      grid-template-columns: 1fr;
      padding: calc(${density.heroPadding} - 6px);
    }

    .ai-site-hero--compact h1 {
      max-width: 14ch;
      font-size: clamp(36px, 5vw, 64px);
    }

    .ai-site-hero--immersive {
      position: relative;
      grid-template-columns: 1fr;
      min-height: clamp(480px, 72vh, 700px);
      padding: 0;
      overflow: hidden;
      border: 0;
      background: #0f172a;
      box-shadow: var(--site-shadow-large);
    }

    .ai-site-hero--immersive::before {
      content: '';
      position: absolute;
      inset: 0;
      z-index: 1;
      background:
        linear-gradient(90deg, rgba(15, 23, 42, 0.76), rgba(15, 23, 42, 0.18)),
        linear-gradient(180deg, rgba(15, 23, 42, 0.06), rgba(15, 23, 42, 0.54));
    }

    .ai-site-hero--immersive .ai-site-hero__visual {
      position: absolute;
      inset: 0;
      min-height: 100%;
      height: 100%;
      border: 0;
      border-radius: 0;
      box-shadow: none;
    }

    .ai-site-hero--immersive .ai-site-hero__visual img {
      height: 100%;
    }

    .ai-site-hero__main--overlay {
      position: relative;
      z-index: 2;
      min-height: clamp(480px, 72vh, 700px);
      max-width: 680px;
      padding: clamp(32px, 6vw, 64px);
      align-content: end;
    }

    .ai-site-hero--immersive .ai-site-tag,
    .ai-site-hero--immersive .ai-site-icon-badge {
      border-color: rgba(255, 255, 255, 0.22);
      background: rgba(255, 255, 255, 0.12);
      color: #ffffff;
    }

    .ai-site-hero--immersive h1,
    .ai-site-hero--immersive p {
      color: #ffffff;
    }

    .ai-site-hero--immersive h1 {
      max-width: 9ch;
      font-size: clamp(48px, 8vw, 96px);
    }

    .ai-site-hero--immersive p {
      max-width: 44ch;
      color: rgba(255, 255, 255, 0.82);
    }

    .ai-site-hero--immersive .ai-site-button--secondary {
      background: rgba(255, 255, 255, 0.12);
      border-color: rgba(255, 255, 255, 0.28);
      color: #ffffff;
    }

    .ai-site-hero--trust {
      grid-template-columns: minmax(0, 1fr) minmax(300px, 0.88fr);
      background: linear-gradient(135deg, rgba(37, 99, 235, 0.05), rgba(255, 255, 255, 0));
    }

    .ai-site-hero--trust h1 {
      max-width: 12ch;
      font-size: clamp(42px, 6vw, 76px);
    }

    .ai-site-hero__trust-card {
      padding: 20px;
      border: 1px solid var(--site-border);
      background: var(--site-surface);
      border-radius: var(--site-radius-md);
      box-shadow: var(--site-shadow-soft);
    }

    .ai-site-hero__trust-card strong {
      display: block;
      margin-top: 12px;
      color: var(--site-text);
      font-size: clamp(24px, 3.4vw, 32px);
      line-height: 1.1;
    }

    .ai-site-hero__trust-card p {
      margin: 12px 0 0;
      max-width: 32ch;
      color: var(--site-text-muted);
    }

    .ai-site-hero--product {
      grid-template-columns: minmax(0, 0.9fr) minmax(360px, 1.1fr);
      align-items: center;
      background: linear-gradient(135deg, rgba(255, 255, 255, 0), rgba(37, 99, 235, 0.05));
    }

    .ai-site-hero__aside--product {
      align-content: center;
    }

    .ai-site-hero__product-frame {
      position: relative;
      padding: 26px;
      border-radius: calc(var(--site-radius-xl) + 4px);
      background: linear-gradient(145deg, rgba(255, 255, 255, 0.7), rgba(37, 99, 235, 0.08));
      box-shadow: var(--site-shadow-large);
    }

    .ai-site-hero--product .ai-site-hero__visual {
      min-height: 360px;
      margin-bottom: 0;
      background: var(--site-surface);
      box-shadow: none;
    }

    .ai-site-hero__floating-note {
      position: absolute;
      left: 24px;
      bottom: 24px;
      max-width: 240px;
      padding: 16px 18px;
      border: 1px solid rgba(255, 255, 255, 0.3);
      background: rgba(255, 255, 255, 0.84);
      backdrop-filter: blur(10px);
      border-radius: var(--site-radius-md);
    }

    .ai-site-hero__floating-note strong {
      display: block;
      margin-top: 10px;
      color: var(--site-text);
      font-size: clamp(22px, 3vw, 28px);
      line-height: 1.12;
    }

    .ai-site-hero--editorial {
      grid-template-columns: minmax(0, 0.86fr) minmax(320px, 0.94fr);
      align-items: end;
      background: linear-gradient(135deg, rgba(15, 23, 42, 0.03), rgba(255, 255, 255, 0));
    }

    .ai-site-hero--editorial h1 {
      max-width: 12ch;
      font-size: clamp(44px, 6.2vw, 82px);
    }

    .ai-site-hero__aside--editorial {
      align-content: end;
    }

    .ai-site-hero__editorial-caption {
      margin: 0;
      padding-left: 14px;
      border-left: 2px solid var(--site-border-strong);
      color: var(--site-text-muted);
      font-size: 14px;
      line-height: 1.7;
    }

    .ai-site-logo-row {
      grid-template-columns: repeat(5, minmax(0, 1fr));
    }

    .ai-site-logo-row--grid {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }

    .ai-site-logo-cloud {
      gap: 14px;
      align-items: stretch;
    }

    .ai-site-logo-card {
      display: grid;
      gap: 10px;
      align-items: center;
      padding: 18px 16px;
      border: 1px solid var(--site-border);
      background: var(--site-surface);
      border-radius: var(--site-radius-md);
      box-shadow: var(--site-shadow-soft);
      text-align: center;
      transition:
        transform 0.18s ease,
        box-shadow 0.18s ease,
        border-color 0.18s ease;
    }

    .ai-site-logo-card__media {
      height: 60px;
      margin-bottom: 0;
      background: var(--site-surface);
    }

    .ai-site-logo-card__media img {
      object-fit: contain;
      padding: 10px 18px;
    }

    .ai-site-logo-card__label {
      color: var(--site-text);
      font-size: 13px;
      font-weight: 700;
      letter-spacing: 0.04em;
      text-transform: none;
    }

    .ai-site-feature-list {
      display: grid;
      gap: ${density.sectionGap};
    }

    .ai-site-feature-grid {
      gap: clamp(16px, 2vw, 22px);
    }

    .ai-site-feature-grid--default {
      grid-template-columns: minmax(0, 1.1fr) repeat(2, minmax(0, 0.95fr));
    }

    .ai-site-feature-list__item {
      border: 1px solid var(--site-border);
      background: var(--site-surface);
      padding: ${density.cardPadding};
      border-radius: var(--site-radius-md);
      box-shadow: var(--site-shadow-soft);
      transition:
        transform 0.18s ease,
        box-shadow 0.18s ease,
        border-color 0.18s ease;
    }

    .ai-site-feature-list__item h3 {
      margin: 16px 0 0;
      color: var(--site-text);
      font-size: 28px;
      text-transform: none;
      letter-spacing: -0.02em;
    }

    .ai-site-feature-card {
      display: grid;
      align-content: start;
      gap: 0;
      background: var(--site-surface);
    }

    .ai-site-feature-card--primary {
      background: var(--site-surface-muted);
      border-color: rgba(37, 99, 235, 0.14);
      box-shadow: var(--site-shadow-medium);
    }

    .ai-site-feature-card h3 {
      margin-top: 12px;
      font-size: clamp(24px, 3vw, 30px);
      letter-spacing: -0.02em;
    }

    .ai-site-feature-card p {
      max-width: 30ch;
    }

    .ai-site-feature-card--primary .ai-site-item-media {
      height: 220px;
    }

    .ai-site-feature-grid--service-panels {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .ai-site-feature-panel {
      display: grid;
      grid-template-columns: minmax(160px, 0.7fr) minmax(0, 1fr);
      gap: 18px;
      align-items: stretch;
      padding: ${density.cardPadding};
      border: 1px solid var(--site-border);
      background: var(--site-surface);
      border-radius: var(--site-radius-md);
      box-shadow: var(--site-shadow-soft);
      transition:
        transform 0.18s ease,
        box-shadow 0.18s ease,
        border-color 0.18s ease;
    }

    .ai-site-feature-panel:hover {
      transform: translateY(-2px);
      border-color: var(--site-border-strong);
      box-shadow: var(--site-shadow-medium);
    }

    .ai-site-feature-panel__media {
      height: 100%;
      min-height: 220px;
      margin-bottom: 0;
    }

    .ai-site-feature-panel__body {
      display: grid;
      align-content: start;
    }

    .ai-site-feature-panel__body h3 {
      margin-top: 12px;
      font-size: clamp(24px, 3vw, 30px);
      letter-spacing: -0.02em;
    }

    .ai-site-feature-panel__body p {
      margin-top: 12px;
      max-width: 30ch;
    }

    .ai-site-feature-grid--lifestyle {
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: clamp(16px, 2vw, 22px);
    }

    .ai-site-feature-card--lifestyle {
      background: linear-gradient(180deg, rgba(255, 255, 255, 0.56), rgba(37, 99, 235, 0.04));
    }

    .ai-site-feature-card--lifestyle .ai-site-item-media {
      height: 220px;
      border-radius: calc(var(--site-radius-md) + 2px);
    }

    .ai-site-feature-card--lifestyle-featured {
      grid-column: span 2;
      box-shadow: var(--site-shadow-medium);
    }

    .ai-site-feature-card--lifestyle-featured .ai-site-item-media {
      height: 280px;
    }

    .ai-site-feature-card--lifestyle p {
      max-width: none;
    }

    .ai-site-feature-grid--product-highlights {
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: clamp(16px, 2vw, 22px);
    }

    .ai-site-feature-card--product {
      background: linear-gradient(180deg, rgba(255, 255, 255, 0.72), rgba(37, 99, 235, 0.03));
    }

    .ai-site-feature-card--product .ai-site-item-media {
      height: 190px;
      background: #ffffff;
    }

    .ai-site-feature-card--product-primary {
      border-color: rgba(37, 99, 235, 0.18);
      box-shadow: var(--site-shadow-medium);
    }

    .ai-site-feature-card--product-primary .ai-site-item-media {
      height: 240px;
    }

    .ai-site-feature-list__media {
      height: 140px;
      margin-bottom: 12px;
    }

    .ai-site-logo-card:hover,
    .ai-site-feature-list__item:hover {
      transform: translateY(-2px);
      border-color: var(--site-border-strong);
      box-shadow: var(--site-shadow-medium);
    }

    .ai-site-stats-cards {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .ai-site-metric--inline {
      display: grid;
      gap: 4px;
      align-content: start;
      padding: 20px;
      background: linear-gradient(180deg, rgba(37, 99, 235, 0.05), rgba(255, 255, 255, 0));
    }

    .ai-site-metric--inline span {
      display: block;
      min-height: auto;
      padding: 0;
      border: 0;
      background: transparent;
      color: var(--site-text-muted);
      letter-spacing: 0.08em;
    }

    .ai-site-stats-strip .ai-site-metric--inline {
      min-height: 160px;
    }

    .ai-site-steps--timeline {
      grid-template-columns: 1fr;
    }

    .ai-site-step {
      background: linear-gradient(180deg, rgba(37, 99, 235, 0.04), rgba(255, 255, 255, 0));
    }

    .ai-site-step__index {
      width: 42px;
      min-height: 42px;
      padding: 0;
      border-radius: 999px;
    }

    .ai-site-steps--timeline .ai-site-step {
      position: relative;
      padding-left: 72px;
    }

    .ai-site-steps--timeline .ai-site-step::before {
      content: '';
      position: absolute;
      left: 33px;
      top: 18px;
      bottom: -18px;
      width: 1px;
      background: ${theme.borderColor};
    }

    .ai-site-steps--timeline .ai-site-step:last-child::before {
      display: none;
    }

    .ai-site-steps--timeline .ai-site-step__index {
      position: absolute;
      left: 18px;
      top: 18px;
    }

    .ai-site-steps--checklist {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .ai-site-showcase-spotlight {
      display: grid;
      grid-template-columns: minmax(0, 1.15fr) minmax(280px, 0.85fr);
      gap: ${density.sectionGap};
    }

    .ai-site-showcase-spotlight__side {
      display: grid;
      gap: ${density.sectionGap};
    }

    .ai-site-card--spotlight {
      min-height: 100%;
      box-shadow: var(--site-shadow-large);
    }

    .ai-site-showcase-spotlight .ai-site-item-media,
    .ai-site-card--large .ai-site-item-media {
      height: 220px;
    }

    .ai-site-card--large .ai-site-item-media {
      height: 210px;
    }

    .ai-site-card--spotlight .ai-site-item-media {
      height: 280px;
    }

    .ai-site-card--spotlight h3 {
      font-size: clamp(28px, 4vw, 40px);
    }

    .ai-site-showcase-editorial {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: clamp(16px, 2vw, 22px);
    }

    .ai-site-showcase-card--editorial {
      background: linear-gradient(180deg, rgba(255, 255, 255, 0.74), rgba(37, 99, 235, 0.025));
    }

    .ai-site-showcase-card--editorial .ai-site-item-media {
      height: 220px;
    }

    .ai-site-showcase-card--editorial-featured {
      grid-column: span 2;
      display: grid;
      grid-template-columns: minmax(320px, 0.96fr) minmax(0, 1.04fr);
      gap: 24px;
      align-items: center;
    }

    .ai-site-showcase-card--editorial-featured .ai-site-item-media {
      height: 320px;
      margin-bottom: 0;
      grid-column: 1;
      grid-row: 1 / span 3;
    }

    .ai-site-showcase-card--editorial-featured .ai-site-card__label,
    .ai-site-showcase-card--editorial-featured h3,
    .ai-site-showcase-card--editorial-featured p {
      grid-column: 2;
    }

    .ai-site-showcase-gallery {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: clamp(16px, 2vw, 22px);
    }

    .ai-site-showcase-gallery__item {
      position: relative;
      min-height: 320px;
      overflow: hidden;
      border: 1px solid var(--site-border);
      border-radius: var(--site-radius-lg);
      background: #0f172a;
      box-shadow: var(--site-shadow-soft);
    }

    .ai-site-showcase-gallery__item::after {
      content: '';
      position: absolute;
      inset: 0;
      background: linear-gradient(180deg, rgba(15, 23, 42, 0.08), rgba(15, 23, 42, 0.74));
      pointer-events: none;
    }

    .ai-site-showcase-gallery__item--featured {
      grid-column: span 2;
      min-height: 420px;
    }

    .ai-site-showcase-gallery__media {
      height: 100%;
      min-height: 100%;
      margin-bottom: 0;
      border: 0;
      border-radius: 0;
    }

    .ai-site-showcase-gallery__media img {
      height: 100%;
    }

    .ai-site-showcase-gallery__content {
      position: absolute;
      inset: auto 0 0;
      z-index: 1;
      display: grid;
      gap: 8px;
      padding: 24px;
    }

    .ai-site-showcase-gallery__content .ai-site-card__label {
      width: fit-content;
      border-color: rgba(255, 255, 255, 0.24);
      background: rgba(255, 255, 255, 0.12);
      color: #ffffff;
    }

    .ai-site-showcase-gallery__content h3,
    .ai-site-showcase-gallery__content p {
      margin: 0;
      color: #ffffff;
    }

    .ai-site-showcase-gallery__content p {
      color: rgba(255, 255, 255, 0.82);
      line-height: 1.66;
    }

    .ai-site-quote--spotlight {
      margin-bottom: ${density.sectionGap};
    }

    .ai-site-quote__media {
      width: 72px;
      height: 72px;
      margin-bottom: 16px;
      border-radius: 999px;
      overflow: hidden;
    }

    .ai-site-quote--spotlight .ai-site-quote__media {
      width: 88px;
      height: 88px;
    }

    .ai-site-quote {
      position: relative;
      background: linear-gradient(180deg, rgba(37, 99, 235, 0.04), rgba(255, 255, 255, 0));
    }

    .ai-site-quote::before {
      content: '“';
      position: absolute;
      top: 14px;
      right: 18px;
      color: rgba(37, 99, 235, 0.18);
      font-size: 56px;
      line-height: 1;
      font-weight: 700;
    }

    .ai-site-quote p {
      position: relative;
      margin-top: 10px;
      font-size: 16px;
    }

    .ai-site-testimonials-editorial {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: clamp(16px, 2vw, 22px);
    }

    .ai-site-quote--editorial {
      display: grid;
      align-content: start;
      gap: 12px;
      padding: clamp(22px, 3vw, 30px);
      background: linear-gradient(180deg, rgba(255, 255, 255, 0.76), rgba(37, 99, 235, 0.03));
    }

    .ai-site-quote--editorial .ai-site-quote__media {
      width: 100%;
      height: 220px;
      border-radius: var(--site-radius-md);
    }

    .ai-site-quote--editorial p {
      font-size: clamp(18px, 2.2vw, 24px);
      line-height: 1.65;
    }

    .ai-site-quote--editorial-featured {
      grid-column: span 2;
      grid-template-columns: minmax(260px, 0.82fr) minmax(0, 1.18fr);
      align-items: center;
      gap: 24px;
      box-shadow: var(--site-shadow-medium);
    }

    .ai-site-quote--editorial-featured .ai-site-quote__media {
      height: 280px;
      margin-bottom: 0;
    }

    .ai-site-quote--editorial-featured p {
      font-size: clamp(22px, 2.8vw, 30px);
      margin: 0;
    }

    .ai-site-testimonials-trust {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: clamp(16px, 2vw, 22px);
    }

    .ai-site-quote--trust {
      display: grid;
      gap: 12px;
      padding: 22px;
      border-left: 3px solid var(--site-primary);
      background: linear-gradient(180deg, rgba(37, 99, 235, 0.04), rgba(255, 255, 255, 0));
    }

    .ai-site-quote--trust .ai-site-quote__head {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .ai-site-quote--trust .ai-site-quote__media {
      width: 64px;
      height: 64px;
      margin-bottom: 0;
    }

    .ai-site-quote--trust .ai-site-card__label {
      width: fit-content;
    }

    .ai-site-testimonials-brand {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: clamp(16px, 2vw, 22px);
    }

    .ai-site-quote--brand {
      display: grid;
      gap: 10px;
      padding: 20px;
      background: linear-gradient(180deg, rgba(255, 255, 255, 0.82), rgba(37, 99, 235, 0.03));
    }

    .ai-site-quote--brand .ai-site-quote__media {
      width: 100%;
      height: 180px;
      border-radius: var(--site-radius-md);
    }

    .ai-site-quote--brand p {
      font-size: 15px;
      line-height: 1.7;
    }

    .ai-site-price-card__media {
      height: 190px;
      margin-bottom: 16px;
    }

    .ai-site-pricing-grid {
      gap: clamp(16px, 2vw, 22px);
      align-items: stretch;
    }

    .ai-site-price-card {
      display: grid;
      align-content: start;
      background: linear-gradient(180deg, rgba(37, 99, 235, 0.05), rgba(255, 255, 255, 0));
    }

    .ai-site-price-card--featured {
      border-color: rgba(37, 99, 235, 0.2);
      box-shadow: var(--site-shadow-large);
      transform: translateY(-4px);
    }

    .ai-site-price-card p {
      max-width: 28ch;
    }

    .ai-site-price-card .ai-site-button {
      width: 100%;
      margin-top: 20px;
    }

    .ai-site-pricing-grid--comparison .ai-site-price-card--featured {
      border-color: ${theme.primaryColor};
      box-shadow: inset 0 0 0 1px ${theme.primaryColor};
    }

    .ai-site-faq-list--split {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .ai-site-faq-list {
      gap: 14px;
    }

    .ai-site-faq-item {
      display: grid;
      align-content: start;
      background: linear-gradient(180deg, rgba(37, 99, 235, 0.03), rgba(255, 255, 255, 0));
    }

    .ai-site-faq-item h3 {
      margin-top: 10px;
      font-size: clamp(20px, 3vw, 26px);
    }

    .ai-site-faq-item p {
      max-width: 44ch;
    }

    .ai-site-faq-item__media {
      height: 132px;
      margin-bottom: 16px;
    }

    .ai-site-team-grid--row {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .ai-site-team-card {
      padding-top: 14px;
      background: linear-gradient(180deg, rgba(37, 99, 235, 0.035), rgba(255, 255, 255, 0));
    }

    .ai-site-team-card .ai-site-item-media {
      height: 230px;
    }

    .ai-site-team-card__role {
      display: inline-flex;
      align-items: center;
      min-height: 26px;
      padding: 0 10px;
      margin-top: 6px;
      border: 1px solid var(--site-border);
      border-radius: 999px;
      color: var(--site-text-muted);
      font-size: 12px;
      font-weight: 600;
      background: rgba(255, 255, 255, 0.66);
    }

    .ai-site-contact--centered {
      grid-template-columns: 1fr;
      justify-items: center;
      text-align: center;
    }

    .ai-site-contact--compact {
      grid-template-columns: minmax(0, 1fr) auto;
    }

    .ai-site-contact {
      gap: 28px;
      padding: clamp(24px, 3.2vw, 40px);
      background: linear-gradient(135deg, rgba(37, 99, 235, 0.08), rgba(255, 255, 255, 0));
      box-shadow: var(--site-shadow-large);
    }

    .ai-site-contact__content {
      max-width: 620px;
    }

    .ai-site-contact__aside {
      display: grid;
      gap: 16px;
      align-self: stretch;
    }

    .ai-site-contact__aside .ai-site-button {
      width: 100%;
    }

    .ai-site-hero--centered .ai-site-hero__visual,
    .ai-site-contact--centered .ai-site-contact__aside {
      width: min(100%, 560px);
    }

    .ai-site-contact__visual {
      min-height: 220px;
      box-shadow: var(--site-shadow-medium);
    }

    .ai-site-footer {
      box-shadow: none;
      border-radius: 22px 22px 16px 16px;
    }

    .ai-site-footer__brand {
      align-items: flex-start;
    }

    .ai-site-footer__meta p {
      max-width: 38ch;
    }

    .ai-site-footer__links a {
      min-height: 40px;
    }

    @media (max-width: 900px) {
      .ai-site-page {
        padding: 24px 18px 72px;
      }

      .ai-site-hero,
      .ai-site-grid--2,
      .ai-site-grid--3,
      .ai-site-layout-block--2,
      .ai-site-layout-block--3,
      .ai-site-layout-block--sidebar,
      .ai-site-layout-block--feature-first,
      .ai-site-gallery-block__grid,
      .ai-site-contact-info__list,
      .ai-site-map-block--split,
      .ai-site-stats-strip,
      .ai-site-steps,
      .ai-site-contact,
      .ai-site-stats-cards,
      .ai-site-showcase-spotlight,
      .ai-site-showcase-editorial,
      .ai-site-showcase-gallery,
      .ai-site-testimonials-editorial,
      .ai-site-testimonials-trust,
      .ai-site-testimonials-brand,
      .ai-site-faq-list--split,
      .ai-site-team-grid--row,
      .ai-site-steps--checklist,
      .ai-site-story,
      .ai-site-story--media-first,
      .ai-site-logo-row,
      .ai-site-logo-row--grid,
      .ai-site-header__inner,
      .ai-site-footer__inner,
      .ai-site-footer--info-columns .ai-site-footer__inner,
      .ai-site-footer--simple-bar .ai-site-footer__inner,
      .ai-site-footer--contact-footer .ai-site-footer__inner {
        grid-template-columns: 1fr;
      }

      .ai-site-hero h1 {
        max-width: 100%;
      }

      .ai-site-header__inner {
        min-height: auto;
        padding: 12px 18px;
        gap: 14px;
      }

      .ai-site-header__brand {
        max-width: none;
      }

      .ai-site-header__nav {
        justify-content: flex-start;
        gap: 14px 20px;
      }

      .ai-site-nav-item {
        width: 100%;
      }

      .ai-site-nav-item--has-children {
        flex-direction: column;
        align-items: stretch;
      }

      .ai-site-header__nav-link {
        width: 100%;
        justify-content: space-between;
      }

      .ai-site-header__submenu {
        position: static;
        left: auto;
        top: auto;
        min-width: 0;
        width: 100%;
        padding: 8px 0 0 14px;
        border: 0;
        border-radius: 0;
        background: transparent;
        box-shadow: none;
        backdrop-filter: none;
        opacity: 1;
        visibility: visible;
        pointer-events: auto;
        transform: none;
      }

      .ai-site-header__submenu-link {
        min-height: 34px;
        padding: 0;
      }

      .ai-site-hero {
        padding: 24px 20px;
      }

      .ai-site-hero--immersive {
        min-height: auto;
      }

      .ai-site-hero__main--overlay {
        min-height: 420px;
        padding: 24px 20px;
      }

      .ai-site-showcase-card--editorial-featured {
        grid-template-columns: 1fr;
      }

      .ai-site-showcase-card--editorial-featured .ai-site-item-media,
      .ai-site-showcase-card--editorial-featured .ai-site-card__label,
      .ai-site-showcase-card--editorial-featured h3,
      .ai-site-showcase-card--editorial-featured p {
        grid-column: auto;
        grid-row: auto;
      }

      .ai-site-quote--editorial-featured {
        grid-template-columns: 1fr;
      }

      .ai-site-hero__aside {
        grid-template-rows: none;
      }

      .ai-site-hero__visual,
      .ai-site-contact__visual {
        min-height: 220px;
      }

      .ai-site-feature-grid--default,
      .ai-site-feature-grid--split,
      .ai-site-feature-grid--service-panels,
      .ai-site-feature-grid--lifestyle,
      .ai-site-feature-grid--product-highlights,
      .ai-site-pricing-grid,
      .ai-site-team-grid--row {
        grid-template-columns: 1fr;
      }

      .ai-site-feature-panel {
        grid-template-columns: 1fr;
      }

      .ai-site-form-block__form,
      .ai-site-form-block--inline .ai-site-form-block__form {
        grid-template-columns: 1fr;
      }

      .ai-site-form-block--inline .ai-site-form-block__field--full {
        grid-column: 1 / -1;
      }

      .ai-site-story__visual,
      .ai-site-story--feature-copy .ai-site-story__visual {
        min-height: 240px;
      }

      .ai-site-price-card--featured {
        transform: none;
      }

      .ai-site-showcase-spotlight .ai-site-item-media,
      .ai-site-card--large .ai-site-item-media,
      .ai-site-card--spotlight .ai-site-item-media {
        height: 220px;
      }

      .ai-site-showcase-gallery__item--featured {
        min-height: 320px;
      }

      .ai-site-contact {
        padding: 24px 20px;
      }

      .ai-site-footer__inner {
        padding: 22px 18px 18px;
      }

      .ai-site-header__nav,
      .ai-site-header__actions,
      .ai-site-footer__actions,
      .ai-site-footer__links {
        justify-content: flex-start;
      }

      .ai-site-footer__links,
      .ai-site-footer--simple-bar .ai-site-footer__links {
        grid-template-columns: 1fr;
      }
    }

    @media (max-width: 640px) {
      .ai-site-page {
        padding: 18px 14px 56px;
      }

      .ai-site-divider__inner {
        padding: 0 14px;
      }

      .ai-site-header__inner {
        padding: 14px;
      }

      .ai-site-header__brand,
      .ai-site-footer__brand {
        align-items: flex-start;
      }

      .ai-site-header__nav-link,
      .ai-site-header__submenu-link,
      .ai-site-footer__links a {
        width: 100%;
      }

      .ai-site-header__logo {
        width: 38px;
        height: 38px;
      }

      .ai-site-actions {
        flex-direction: column;
      }

      .ai-site-actions .ai-site-button,
      .ai-site-header__actions .ai-site-button,
      .ai-site-footer__actions .ai-site-button,
      .ai-site-contact__aside .ai-site-button,
      .ai-site-button-group .ai-site-button {
        width: 100%;
      }

      .ai-site-hero h1 {
        font-size: clamp(38px, 12vw, 54px);
      }

      .ai-site-hero--immersive h1,
      .ai-site-hero--product h1,
      .ai-site-hero--editorial h1,
      .ai-site-hero--trust h1 {
        font-size: clamp(34px, 11vw, 50px);
      }

      .ai-site-section__header h2,
      .ai-site-contact h2 {
        font-size: clamp(28px, 9vw, 38px);
      }

      .ai-site-showcase-spotlight .ai-site-item-media,
      .ai-site-card--large .ai-site-item-media,
      .ai-site-card--spotlight .ai-site-item-media,
      .ai-site-feature-card--lifestyle-featured .ai-site-item-media,
      .ai-site-team-card .ai-site-item-media {
        height: 190px;
      }
    }
  `
}

export function buildThemeStyle(theme: AiThemeDefinition): string {
  return `${THEME_STYLE_START}\n${buildCanvasStyle(theme)}\n${THEME_STYLE_END}`
}

export function stripThemeStyle(css: string): string {
  const startIndex = css.indexOf(THEME_STYLE_START)
  const endIndex = css.indexOf(THEME_STYLE_END)

  if (startIndex === -1 || endIndex === -1 || endIndex < startIndex) {
    return css.trim()
  }

  const before = css.slice(0, startIndex).trim()
  const after = css.slice(endIndex + THEME_STYLE_END.length).trim()

  return [before, after].filter(Boolean).join('\n\n')
}

export function mergeThemeStyle(
  theme: AiThemeDefinition,
  css: string,
): string {
  const customCss = stripThemeStyle(css)
  return [customCss, buildThemeStyle(theme)].filter(Boolean).join('\n\n')
}

export const CANVAS_STYLE = buildThemeStyle(DEFAULT_THEME)

const iconEntries = iconCatalog as IconCatalogEntry[]
export const ICON_CATALOG = iconEntries
const iconMap = new Map(ICON_CATALOG.map((icon) => [icon.id, icon]))

const blockContentMap: Record<string, string> = {
  hero: `
    <section class="ai-site-hero">
      <div class="ai-site-hero__main">
        <span class="ai-site-tag">HERO</span>
        <h1>鎼缓涓€鐗堟竻鏅扮殑椤甸潰棣栧睆</h1>
        <p>閫氳繃鏍囬銆佹弿杩板拰琛屽姩鎸夐挳锛岃璁垮蹇€熺煡閬撲綘鏄皝銆佸仛浠€涔堛€佷笅涓€姝ヨ鍋氫粈涔堛€?/p>
        <div class="ai-site-actions">
          <a class="ai-site-button ai-site-button--primary" href="#contact">绔嬪嵆鍜ㄨ</a>
          <a class="ai-site-button ai-site-button--secondary" href="#content">鏌ョ湅璇︽儏</a>
        </div>
      </div>
      <div class="ai-site-hero__aside">
        <article class="ai-site-metric">
          <span>MODULE</span>
          <strong>HERO</strong>
        </article>
        <article class="ai-site-metric">
          <span>STYLE</span>
          <strong>BLUE</strong>
        </article>
        <article class="ai-site-metric">
          <span>MODE</span>
          <strong>EDITABLE</strong>
        </article>
      </div>
    </section>
  `,
  'logo-cloud': `
    <section class="ai-site-section ai-site-panel">
      <div class="ai-site-section__header">
        <span class="ai-site-tag">TRUST</span>
        <h2>鍚堜綔鍝佺墝</h2>
        <p>閫傚悎鏀惧鎴枫€佸悎浣滀紮浼村拰鐢熸€佸搧鐗屻€?/p>
      </div>
      <div class="ai-site-logo-row">
        <span class="ai-site-logo">NEXA</span>
        <span class="ai-site-logo">VECTOR</span>
        <span class="ai-site-logo">ORBIT</span>
        <span class="ai-site-logo">GRIDLINE</span>
        <span class="ai-site-logo">FOCUS LAB</span>
      </div>
    </section>
  `,
  'feature-grid': `
    <section id="content" class="ai-site-section ai-site-grid ai-site-grid--3">
      <article class="ai-site-card">
        <span class="ai-site-card__label">SECTION A</span>
        <h3>鏍稿績鑳藉姏</h3>
        <p>閫傚悎灞曠ず浜у搧鑳藉姏銆佹湇鍔℃ā鍧楀拰鍏抽敭鍗栫偣銆?/p>
      </article>
      <article class="ai-site-card">
        <span class="ai-site-card__label">SECTION B</span>
        <h3>鍔熻兘浜偣</h3>
        <p>閫傚悎璇存槑宸紓鍖栫壒鎬у拰浣跨敤浠峰€笺€?/p>
      </article>
      <article class="ai-site-card">
        <span class="ai-site-card__label">SECTION C</span>
        <h3>搴旂敤鍦烘櫙</h3>
        <p>閫傚悎杩炴帴琛屼笟鍦烘櫙鍜屼笟鍔＄粨鏋溿€?/p>
      </article>
    </section>
  `,
  'stats-strip': `
    <section class="ai-site-section ai-site-stats-strip">
      <article class="ai-site-metric ai-site-metric--inline">
        <span>UPTIME</span>
        <strong>99.8%</strong>
      </article>
      <article class="ai-site-metric ai-site-metric--inline">
        <span>DELIVERY</span>
        <strong>24H</strong>
      </article>
      <article class="ai-site-metric ai-site-metric--inline">
        <span>CLIENTS</span>
        <strong>300+</strong>
      </article>
    </section>
  `,
  'process-steps': `
    <section class="ai-site-section ai-site-panel">
      <div class="ai-site-section__header">
        <span class="ai-site-tag">PROCESS</span>
        <h2>浜や粯娴佺▼</h2>
        <p>閫傚悎璇存槑椤圭洰鎺ㄨ繘鏂瑰紡鍜屽伐浣滄楠ゃ€?/p>
      </div>
      <div class="ai-site-steps">
        <article class="ai-site-step">
          <span class="ai-site-step__index">01</span>
          <h3>闇€姹傛⒊鐞?/h3>
          <p>鍏堟槑纭〉闈㈢洰鏍囥€佸彈浼楀拰妯″潡鑼冨洿銆?/p>
        </article>
        <article class="ai-site-step">
          <span class="ai-site-step__index">02</span>
          <h3>鏂规鎼缓</h3>
          <p>鎸夌粨鏋勬嫾鍑洪〉闈紝鍐嶈ˉ鏂囨鍜岃瑙夈€?/p>
        </article>
        <article class="ai-site-step">
          <span class="ai-site-step__index">03</span>
          <h3>涓婄嚎浜や粯</h3>
          <p>瀹屾垚鏍￠獙鍜屽彂甯冿紝鎸佺画杩唬浼樺寲銆?/p>
        </article>
      </div>
    </section>
  `,
  'showcase-grid': `
    <section class="ai-site-section ai-site-grid ai-site-grid--2">
      <article class="ai-site-card ai-site-card--large">
        <span class="ai-site-card__label">CASE</span>
        <h3>椤圭洰妗堜緥 A</h3>
        <p>閫傚悎灞曠ず椤圭洰鑳屾櫙銆佹柟娉曞拰涓氬姟缁撴灉銆?/p>
      </article>
      <article class="ai-site-card ai-site-card--large">
        <span class="ai-site-card__label">CASE</span>
        <h3>椤圭洰妗堜緥 B</h3>
        <p>閫傚悎灞曠ず浠ｈ〃鎬у満鏅拰鎴愬姛缁忛獙銆?/p>
      </article>
    </section>
  `,
  'testimonial-grid': `
    <section class="ai-site-section ai-site-panel">
      <div class="ai-site-section__header">
        <span class="ai-site-tag">REVIEWS</span>
        <h2>瀹㈡埛璇勪环</h2>
        <p>閫傚悎澧炲姞淇′换鎰熷拰鎴愪氦鏁堢巼銆?/p>
      </div>
      <div class="ai-site-grid ai-site-grid--3">
        <article class="ai-site-quote">
          <span class="ai-site-card__label">VOICE 01</span>
          <p>鈥滀氦浠樻晥鐜囧緢楂橈紝椤甸潰璐ㄩ噺瓒呴鏈熴€傗€?/p>
        </article>
        <article class="ai-site-quote">
          <span class="ai-site-card__label">VOICE 02</span>
          <p>鈥滈渶姹傜悊瑙ｅ噯纭紝娌熼€氭垚鏈緢浣庛€傗€?/p>
        </article>
        <article class="ai-site-quote">
          <span class="ai-site-card__label">VOICE 03</span>
          <p>鈥滀笂绾垮悗杞寲鏁堟灉鏄庢樉鎻愬崌銆傗€?/p>
        </article>
      </div>
    </section>
  `,
  'pricing-grid': `
    <section class="ai-site-section ai-site-grid ai-site-grid--3">
      <article class="ai-site-price-card">
        <span class="ai-site-card__label">PLAN 01</span>
        <h3>鍩虹鐗?/h3>
        <strong>鎸夐渶鎶ヤ环</strong>
        <p>閫傚悎杞婚噺椤圭洰蹇€熶笂绾裤€?/p>
        <a class="ai-site-button ai-site-button--primary" href="#contact">鍜ㄨ鏂规</a>
      </article>
      <article class="ai-site-price-card">
        <span class="ai-site-card__label">PLAN 02</span>
        <h3>涓撲笟鐗?/h3>
        <strong>鎸夐渶鎶ヤ环</strong>
        <p>閫傚悎鍔熻兘鏇村畬鏁寸殑涓氬姟椤甸潰銆?/p>
        <a class="ai-site-button ai-site-button--primary" href="#contact">鍜ㄨ鏂规</a>
      </article>
      <article class="ai-site-price-card">
        <span class="ai-site-card__label">PLAN 03</span>
        <h3>浼佷笟鐗?/h3>
        <strong>鎸夐渶鎶ヤ环</strong>
        <p>閫傚悎澶嶆潅鍦烘櫙鍜岄暱鏈熻繍钀ラ渶姹傘€?/p>
        <a class="ai-site-button ai-site-button--primary" href="#contact">鍜ㄨ鏂规</a>
      </article>
    </section>
  `,
  'faq-list': `
    <section class="ai-site-section ai-site-panel">
      <div class="ai-site-section__header">
        <span class="ai-site-tag">FAQ</span>
        <h2>甯歌闂</h2>
        <p>閫傚悎鎻愬墠鍥炵瓟瀹㈡埛椤捐檻銆?/p>
      </div>
      <div class="ai-site-faq-list">
        <article class="ai-site-faq-item">
          <h3>澶氫箙鑳戒笂绾匡紵</h3>
          <p>鍙互鏍规嵁椤甸潰瑙勬ā鍜屾ā鍧楁暟閲忕伒娲诲畨鎺掋€?/p>
        </article>
        <article class="ai-site-faq-item">
          <h3>鏄惁鏀寔瀹氬埗锛?/h3>
          <p>鏀寔鎸変笟鍔″満鏅户缁繁搴﹀畾鍒躲€?/p>
        </article>
        <article class="ai-site-faq-item">
          <h3>鍚庣画鏄惁鎻愪緵缁存姢锛?/h3>
          <p>鍙互鎸夊懆鏈熸彁渚涗紭鍖栧拰缁存姢鏈嶅姟銆?/p>
        </article>
      </div>
    </section>
  `,
  'team-grid': `
    <section class="ai-site-section ai-site-panel">
      <div class="ai-site-section__header">
        <span class="ai-site-tag">TEAM</span>
        <h2>鍥㈤槦浠嬬粛</h2>
        <p>閫傚悎璇存槑瑙掕壊鍒嗗伐鍜屼笓涓氳儗鏅€?/p>
      </div>
      <div class="ai-site-grid ai-site-grid--3">
        <article class="ai-site-card">
          <span class="ai-site-card__label">TEAM</span>
          <h3>绛栫暐璐熻矗浜?/h3>
          <p>璐熻矗椤圭洰鏂瑰悜銆佷俊鎭粨鏋勫拰鐩爣杞寲璁捐銆?/p>
        </article>
        <article class="ai-site-card">
          <span class="ai-site-card__label">TEAM</span>
          <h3>璁捐璐熻矗浜?/h3>
          <p>璐熻矗椤甸潰瑙嗚銆佹ā鍧楄妭濂忓拰瑙嗚琛ㄨ揪銆?/p>
        </article>
        <article class="ai-site-card">
          <span class="ai-site-card__label">TEAM</span>
          <h3>浜や粯璐熻矗浜?/h3>
          <p>璐熻矗鎼缓銆佽仈璋冨拰涓婄嚎浜や粯銆?/p>
        </article>
      </div>
    </section>
  `,
  'contact-cta': `
    <section id="contact" class="ai-site-section ai-site-contact">
      <div>
        <span class="ai-site-tag">CONTACT</span>
        <h2>鎶婁笅涓€姝ュ姩浣滄斁鍦ㄨ繖閲?/h2>
        <p>閫傚悎鏀捐〃鍗曘€佺數璇濄€佸井淇°€侀绾︽紨绀烘垨閿€鍞挩璇㈠叆鍙ｃ€?/p>
      </div>
      <a class="ai-site-button ai-site-button--primary" href="#">绔嬪嵆鑱旂郴</a>
    </section>
  `,
}

export function renderAiSiteResult(
  theme: AiThemeDefinition,
  blocks: AiSelectedBlock[],
  options?: { profileId?: string | null },
): { html: string; css: string } {
  const html = buildPageMarkup(
    blocks
      .sort((left, right) => left.order - right.order)
      .map((block) => ({
        type: block.type,
        content: renderAiBlock({
          ...block,
          profileId: block.profileId ?? options?.profileId ?? null,
        }),
      })),
  )

  return {
    html,
    css: buildThemeStyle(theme),
  }
}

export function renderAiBlock(
  block: AiSelectedBlock,
  options?: { preserveHtml?: string },
): string {
  const markup = decorateRenderedBlock(block, renderBlock(block))
  return isLayoutBlockType(block.type)
    ? preserveLayoutSlotContent(markup, options?.preserveHtml)
    : markup
}

export function getBlockDefinition(type: string): BlockDefinition | undefined {
  return blockMap.get(type)
}

export function getBlockVariantOptions(type: string): BlockVariantDefinition[] {
  return getBlockDefinition(type)?.variants ?? []
}

export function extractEditableBlockState(
  type: string,
  attributes: Record<string, string>,
  html: string,
): AiSelectedBlock | null {
  const definition = getBlockDefinition(type)
  if (!definition) {
    return null
  }

  const payload = decodePayload(attributes['data-block-payload'])
  const fallback = createDefaultStaticBlockState(definition)
  const state: AiSelectedBlock = {
    ...fallback,
    ...payload,
    type: definition.id,
    label: definition.label,
    category: definition.category,
    description: definition.description,
    order: Number.parseInt(attributes['data-block-order'] ?? `${payload?.order ?? fallback.order}`, 10) || fallback.order,
    variant: attributes['data-block-variant'] ?? payload?.variant ?? fallback.variant,
    density: attributes['data-block-density'] ?? payload?.density ?? fallback.density,
    profileId: payload?.profileId ?? fallback.profileId ?? null,
    navigationItems: payload?.navigationItems ?? fallback.navigationItems ?? [],
    image: payload?.image ?? fallback.image ?? null,
    itemImages: payload?.itemImages ?? fallback.itemImages ?? [],
    icon: payload?.icon ?? fallback.icon ?? null,
    itemIcons: payload?.itemIcons ?? fallback.itemIcons ?? [],
  }

  if (typeof DOMParser === 'undefined') {
    return state
  }

  const document = new DOMParser().parseFromString(html, 'text/html')

  switch (type) {
    case 'hero': {
      state.title = textContent(document, 'h1') || state.title
      state.body = textContent(document, '.ai-site-hero__main p') || state.body
      const actions = Array.from(document.querySelectorAll('.ai-site-button')).map((element) =>
        sanitizeText(element.textContent ?? ''),
      )
      state.primaryAction = actions[0] || state.primaryAction
      state.secondaryAction = actions[1] || state.secondaryAction
      state.items = [state.primaryAction ?? '', state.secondaryAction ?? ''].filter(Boolean)
      state.image = readMediaAsset(document.querySelector('.ai-site-hero__visual')) ?? state.image
      state.icon =
        document.querySelector('.ai-site-icon-badge, .ai-site-icon')?.getAttribute('data-icon') ??
        state.icon
      return state
    }
    case 'site-header': {
      state.title = textContent(document, '.ai-site-header__title') || state.title
      state.body = textContent(document, '.ai-site-header__meta p') || state.body
      const navigationItems = readNavigationItems(
        document.querySelector('.ai-site-header__nav'),
      )
      if (navigationItems.length > 0) {
        state.navigationItems = navigationItems
        state.items = navigationItems.map((item) => item.label)
      } else {
        state.items = Array.from(document.querySelectorAll('.ai-site-header__nav > a')).map(
          (element) => sanitizeText(element.textContent ?? ''),
        )
      }
      state.primaryAction = textContent(document, '.ai-site-header__actions .ai-site-button') || state.primaryAction
      state.items = state.items.filter(Boolean)
      state.image = readMediaAsset(document.querySelector('.ai-site-header__logo')) ?? state.image
      return state
    }
    case 'heading-only': {
      state.title = textContent(document, 'h2') || state.title
      return state
    }
    case 'paragraph-only': {
      state.body = textContent(document, 'p') || state.body
      return state
    }
    case 'single-image': {
      state.body = textContent(document, '.ai-site-image-block__caption') || state.body
      state.image = readMediaAsset(document.querySelector('.ai-site-image-block__media')) ?? state.image
      return state
    }
    case 'image-text-stack': {
      state.title = textContent(document, 'h3') || state.title
      state.body = textContent(document, 'p') || state.body
      state.image =
        readMediaAsset(document.querySelector('.ai-site-image-text-stack__media')) ?? state.image
      return state
    }
    case 'button-group': {
      const actions = Array.from(document.querySelectorAll('.ai-site-button')).map((element) =>
        sanitizeText(element.textContent ?? ''),
      )
      state.items = actions.filter(Boolean)
      state.primaryAction = actions[0] || state.primaryAction
      state.secondaryAction = actions[1] || state.secondaryAction
      return state
    }
    case 'button': {
      state.primaryAction = textContent(document, '.ai-site-button') || state.primaryAction
      state.body =
        normalizeInlineText(document.querySelector('.ai-site-button')?.getAttribute('href') ?? '') ||
        state.body
      return state
    }
    case 'icon-button': {
      state.primaryAction = textContent(document, '.ai-site-button') || state.primaryAction
      state.body =
        normalizeInlineText(document.querySelector('.ai-site-button')?.getAttribute('href') ?? '') ||
        state.body
      state.icon =
        document.querySelector('.ai-site-button__icon, .ai-site-icon')?.getAttribute('data-icon') ??
        state.icon
      return state
    }
    case 'link-inline': {
      state.primaryAction = textContent(document, '.ai-site-inline-link') || state.primaryAction
      state.body =
        normalizeInlineText(document.querySelector('.ai-site-inline-link')?.getAttribute('href') ?? '') ||
        state.body
      return state
    }
    case 'layout-2col':
    case 'layout-3col': {
      state.items = Array.from(document.querySelectorAll('.ai-site-layout-slot')).map((element) =>
        sanitizeText(element.getAttribute('data-slot-label') ?? ''),
      )
      state.body =
        textContent(document, '.ai-site-layout-slot__placeholder p') || state.body
      return state
    }
    case 'card-basic': {
      state.title = textContent(document, 'h3') || state.title
      state.body = textContent(document, 'p') || state.body
      state.primaryAction = textContent(document, '.ai-site-button') || state.primaryAction
      state.image = readMediaAsset(document.querySelector('.ai-site-card-basic__media')) ?? state.image
      return state
    }
    case 'quote': {
      state.body = textContent(document, '.ai-site-quote-block__content') || state.body
      state.body = stripQuotes(state.body)
      state.title = textContent(document, '.ai-site-quote-block__author') || state.title
      return state
    }
    case 'list-block': {
      state.title = textContent(document, '.ai-site-section__header h2') || state.title
      state.body = textContent(document, '.ai-site-section__header p') || state.body
      state.items = Array.from(document.querySelectorAll('.ai-site-list-block__items li')).map(
        (element) => sanitizeText(element.textContent ?? ''),
      )
      return state
    }
    case 'gallery-grid': {
      state.title = textContent(document, '.ai-site-section__header h2') || state.title
      state.body = textContent(document, '.ai-site-section__header p') || state.body
      state.itemImages =
        readMediaAssets(document, '.ai-site-gallery-block__media').length > 0
          ? readMediaAssets(document, '.ai-site-gallery-block__media')
          : state.itemImages
      return state
    }
    case 'form-basic': {
      state.title = textContent(document, '.ai-site-section__header h2') || state.title
      state.body = textContent(document, '.ai-site-section__header p') || state.body
      state.items = Array.from(document.querySelectorAll('.ai-site-form-block__field span')).map(
        (element) => sanitizeText(element.textContent ?? ''),
      )
      state.primaryAction =
        textContent(document, '.ai-site-form-block .ai-site-button') || state.primaryAction
      return state
    }
    case 'contact-info': {
      state.title = textContent(document, '.ai-site-section__header h2') || state.title
      state.body = textContent(document, '.ai-site-section__header p') || state.body
      state.items = Array.from(document.querySelectorAll('.ai-site-contact-info__item p')).map(
        (element) => sanitizeText(element.textContent ?? ''),
      )
      return state
    }
    case 'map-block': {
      state.title = textContent(document, '.ai-site-section__header h2') || state.title
      state.body = textContent(document, '.ai-site-section__header p') || state.body
      state.image = readMediaAsset(document.querySelector('.ai-site-map-block__media')) ?? state.image
      return state
    }
    case 'stat-basic': {
      state.title = textContent(document, 'strong') || state.title
      state.body = textContent(document, 'span') || state.body
      return state
    }
    case 'text-section': {
      state.title = textContent(document, '.ai-site-section__header h2') || state.title
      state.body =
        textContent(document, '.ai-site-section__header p') ||
        textContent(document, '.ai-site-text-section p') ||
        state.body
      state.items = Array.from(document.querySelectorAll('.ai-site-simple-list li')).map((element) =>
        sanitizeText(element.textContent ?? ''),
      )
      return state
    }
    case 'text-media':
    case 'media-text': {
      state.title = textContent(document, '.ai-site-story__copy h2') || state.title
      state.body = textContent(document, '.ai-site-story__copy p') || state.body
      state.items = Array.from(document.querySelectorAll('.ai-site-simple-list li')).map((element) =>
        sanitizeText(element.textContent ?? ''),
      )
      state.image = readMediaAsset(document.querySelector('.ai-site-story__visual')) ?? state.image
      return state
    }
    case 'logo-cloud': {
      state.title = textContent(document, '.ai-site-section__header h2') || state.title
      state.body = textContent(document, '.ai-site-section__header p') || state.body
      const logoLabels = Array.from(document.querySelectorAll('[data-logo-label]')).map((element) =>
        sanitizeText(
          element.getAttribute('data-logo-label') ??
          element.querySelector('.ai-site-logo-card__label')?.textContent ??
          element.textContent ??
          '',
        ),
      )
      state.items =
        logoLabels.length > 0
          ? logoLabels
          : Array.from(document.querySelectorAll('.ai-site-logo')).map((element) =>
              sanitizeText(element.textContent ?? ''),
            )
      const parsedLogoImages = readMediaAssets(document, '.ai-site-logo-card__media')
      if (parsedLogoImages.length > 0) {
        state.itemImages = parsedLogoImages
      }
      return state
    }
    case 'feature-grid':
    case 'showcase-grid':
    case 'team-grid':
    case 'process-steps':
    case 'faq-list': {
      state.title = textContent(document, '.ai-site-section__header h2') || state.title
      state.body =
        textContent(document, '.ai-site-section__header p') ||
        textContent(document, '.ai-site-card p') ||
        textContent(document, '.ai-site-step p') ||
        state.body
      state.items = Array.from(document.querySelectorAll('h3')).map((element) =>
        sanitizeText(element.textContent ?? ''),
      )
      state.itemIcons = Array.from(
        document.querySelectorAll('.ai-site-card__icon, .ai-site-step__icon'),
      ).map((element) => element.getAttribute('data-icon') ?? '')
      const parsedItemImages = readMediaAssets(document, '.ai-site-item-media')
      if (parsedItemImages.length > 0) {
        state.itemImages = parsedItemImages
      }
      return state
    }
    case 'testimonial-grid': {
      state.title = textContent(document, '.ai-site-section__header h2') || state.title
      state.body = textContent(document, '.ai-site-section__header p') || state.body
      state.items = Array.from(document.querySelectorAll('.ai-site-quote p')).map((element) =>
        stripQuotes(sanitizeText(element.textContent ?? '')),
      )
      const parsedQuoteImages = readMediaAssets(document, '.ai-site-quote__media')
      if (parsedQuoteImages.length > 0) {
        state.itemImages = parsedQuoteImages
      }
      return state
    }
    case 'stats-strip': {
      state.items = Array.from(document.querySelectorAll('.ai-site-metric--inline')).map((element) => {
        const label = sanitizeText(element.querySelector('span')?.textContent ?? '')
        const value = sanitizeText(element.querySelector('strong')?.textContent ?? '')
        return `${value}|${label}`
      })
      state.itemIcons = Array.from(
        document.querySelectorAll('.ai-site-metric--inline .ai-site-metric__icon'),
      ).map((element) => element.getAttribute('data-icon') ?? '')
      return state
    }
    case 'pricing-grid': {
      state.body = textContent(document, '.ai-site-price-card p') || state.body
      state.items = Array.from(document.querySelectorAll('.ai-site-price-card h3')).map((element) =>
        sanitizeText(element.textContent ?? ''),
      )
      const parsedPricingImages = readMediaAssets(document, '.ai-site-price-card__media')
      if (parsedPricingImages.length > 0) {
        state.itemImages = parsedPricingImages
      }
      state.primaryAction =
        textContent(document, '.ai-site-price-card .ai-site-button') || state.primaryAction
      return state
    }
    case 'contact-cta': {
      state.title = textContent(document, 'h2') || state.title
      state.body = textContent(document, 'p') || state.body
      state.primaryAction = textContent(document, '.ai-site-button') || state.primaryAction
      state.items = [state.primaryAction ?? ''].filter(Boolean)
      state.image = readMediaAsset(document.querySelector('.ai-site-contact__visual')) ?? state.image
      state.icon =
        document.querySelector('.ai-site-icon-badge, .ai-site-icon')?.getAttribute('data-icon') ??
        state.icon
      return state
    }
    case 'site-footer': {
      state.title = textContent(document, '.ai-site-footer__title') || state.title
      state.body = textContent(document, '.ai-site-footer__meta p') || state.body
      state.items = Array.from(document.querySelectorAll('.ai-site-footer__links a')).map((element) =>
        sanitizeText(element.textContent ?? ''),
      )
      state.primaryAction = textContent(document, '.ai-site-footer__actions .ai-site-button') || state.primaryAction
      state.image = readMediaAsset(document.querySelector('.ai-site-footer__mark')) ?? state.image
      return state
    }
    case 'divider-spacer': {
      state.title = textContent(document, '.ai-site-divider__label') || state.title
      return state
    }
    default:
      return state
  }
}

function renderBlock(block: AiSelectedBlock): string {
  switch (block.type) {
    case 'site-header':
      return renderSiteHeaderBlock(block)
    case 'heading-only':
      return renderHeadingOnlyBlock(block)
    case 'paragraph-only':
      return renderParagraphOnlyBlock(block)
    case 'single-image':
      return renderSingleImageBlock(block)
    case 'image-text-stack':
      return renderImageTextStackBlock(block)
    case 'button-group':
      return renderButtonGroupBlock(block)
    case 'button':
      return renderButtonBlock(block)
    case 'icon-button':
      return renderIconButtonBlock(block)
    case 'link-inline':
      return renderInlineLinkBlock(block)
    case 'quote':
      return renderQuoteBlock(block)
    case 'list-block':
      return renderListBlock(block)
    case 'layout-2col':
      return renderLayout2ColBlock(block)
    case 'gallery-grid':
      return renderGalleryGridBlock(block)
    case 'form-basic':
      return renderFormBasicBlock(block)
    case 'contact-info':
      return renderContactInfoBlock(block)
    case 'map-block':
      return renderMapBlock(block)
    case 'stat-basic':
      return renderStatBasicBlock(block)
    case 'layout-3col':
      return renderLayout3ColBlock(block)
    case 'card-basic':
      return renderCardBasicBlock(block)
    case 'text-section':
      return renderTextSectionBlock(block)
    case 'text-media':
      return renderTextMediaBlock(block)
    case 'media-text':
      return renderMediaTextBlock(block)
    case 'hero':
      return renderHeroBlock(block)
    case 'logo-cloud':
      return renderLogoCloudBlock(block)
    case 'feature-grid':
      return renderFeatureGridBlock(block)
    case 'stats-strip':
      return renderStatsBlock(block)
    case 'process-steps':
      return renderProcessBlock(block)
    case 'showcase-grid':
      return renderShowcaseBlock(block)
    case 'testimonial-grid':
      return renderTestimonialBlock(block)
    case 'pricing-grid':
      return renderPricingBlock(block)
    case 'faq-list':
      return renderFaqBlock(block)
    case 'team-grid':
      return renderTeamBlock(block)
    case 'contact-cta':
      return renderContactBlock(block)
    case 'site-footer':
      return renderSiteFooterBlock(block)
    case 'divider-spacer':
      return renderDividerSpacerBlock(block)
    default:
      return ''
  }
}

const iconSvgPaths: Record<string, string> = {
  factory:
    '<path d="M3 21h18"/><path d="M5 21V9l5 3V9l5 3V4h4v17"/><path d="M9 21v-6h6v6"/><path d="M7 8V5h4v5"/>',
  cpu:
    '<rect x="7" y="7" width="10" height="10" rx="2"/><path d="M9 1v4M15 1v4M9 19v4M15 19v4M19 9h4M19 15h4M1 9h4M1 15h4"/>',
  bot:
    '<rect x="6" y="8" width="12" height="10" rx="3"/><path d="M12 3v5"/><circle cx="10" cy="12" r="1"/><circle cx="14" cy="12" r="1"/><path d="M9 16h6"/>',
  chart:
    '<path d="M4 19h16"/><path d="M7 16V9"/><path d="M12 16V5"/><path d="M17 16v-4"/>',
  shield:
    '<path d="M12 3l7 3v5c0 5-3.5 8-7 10-3.5-2-7-5-7-10V6l7-3z"/><path d="M9 12l2 2 4-4"/>',
  gear:
    '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.2a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.2a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3h.1a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.2a1.6 1.6 0 0 0 1 1.5h.1a1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8v.1a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.2a1.6 1.6 0 0 0-1.5 1z"/>',
  bolt:
    '<path d="M13 2L4 14h6l-1 8 9-12h-6l1-8z"/>',
  network:
    '<circle cx="6" cy="12" r="2"/><circle cx="18" cy="6" r="2"/><circle cx="18" cy="18" r="2"/><path d="M8 12h4"/><path d="M14 11l2-3"/><path d="M14 13l2 3"/>',
  clock:
    '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/>',
  spark:
    '<path d="M12 3l1.8 4.2L18 9l-4.2 1.8L12 15l-1.8-4.2L6 9l4.2-1.8L12 3z"/><path d="M5 17l.8 1.8L8 20l-2.2.8L5 23l-.8-2.2L2 20l2.2-.8L5 17z"/>',
  message:
    '<path d="M4 5h16v10H8l-4 4V5z"/>',
  check:
    '<path d="M5 13l4 4L19 7"/>',
}

function renderIcon(icon: string | null | undefined, className = 'ai-site-icon'): string {
  if (!icon) {
    return ''
  }

  const normalized = iconMap.has(icon) ? icon : null
  if (!normalized) {
    return ''
  }

  const paths = iconSvgPaths[normalized]
  if (!paths) {
    return ''
  }

  return `
    <span class="${className}" data-icon="${escapeAttribute(normalized)}">
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        ${paths}
      </svg>
    </span>
  `
}

function resolveBlockIconPolicy(block: AiSelectedBlock): string {
  return catalogEntryMap.get(block.type)?.iconPolicy ?? 'none'
}

function resolveProfileIconDensity(block: AiSelectedBlock): string {
  const profile = block.profileId ? getIndustryProfile(block.profileId) : undefined

  return profile?.iconDensity ?? 'minimal'
}

function resolveBlockIconRenderMode(block: AiSelectedBlock): IconRenderMode {
  const iconPolicy = resolveBlockIconPolicy(block)
  const iconDensity = resolveProfileIconDensity(block)

  if (iconPolicy === 'none' || iconDensity === 'none') {
    return 'none'
  }

  if (iconPolicy === 'decorative') {
    return 'muted'
  }

  if (iconDensity === 'minimal') {
    return 'muted'
  }

  return 'full'
}

function renderBlockIcon(
  block: AiSelectedBlock,
  icon: string | null | undefined,
  className = 'ai-site-icon',
): string {
  const mode = resolveBlockIconRenderMode(block)
  if (mode === 'none' || !icon) {
    return ''
  }

  const attributes =
    mode === 'muted'
      ? `${className} ${className}--muted ai-site-icon--muted`
      : className

  return renderIcon(icon, attributes)
}

function renderBlockIndexedIcon(
  block: AiSelectedBlock,
  icons: string[] | undefined,
  index: number,
  className: string,
): string {
  return renderBlockIcon(block, icons?.[index], className)
}

function renderMedia(
  asset: AiMediaAsset | null | undefined,
  fallbackText: string,
  className = 'ai-site-item-media',
): string {
  const resolved = resolveMediaAsset(asset, fallbackText)
  const src = resolved.src ?? createPlaceholderImageDataUri(resolved.alt, resolved.hint ?? resolved.alt)
  const attributes = [
    `class="${className}"`,
    `data-media-alt="${escapeAttribute(resolved.alt)}"`,
    `data-media-hint="${escapeAttribute(resolved.hint ?? '')}"`,
  ]

  if (resolved.src) {
    attributes.push(`data-media-src="${escapeAttribute(resolved.src)}"`)
  }

  return `
    <div ${attributes.join(' ')}>
      <img
        src="${escapeAttribute(src)}"
        alt="${escapeAttribute(resolved.alt)}"
        loading="lazy"
        decoding="async"
      />
    </div>
  `
}

function renderIndexedMedia(
  assets: AiMediaAsset[] | undefined,
  index: number,
  fallbackText: string,
  className = 'ai-site-item-media',
): string {
  return renderMedia(assets?.[index], fallbackText, className)
}

function resolveMediaAsset(
  asset: AiMediaAsset | null | undefined,
  fallbackText: string,
): AiMediaAsset {
  const fallback = normalizeInlineText(fallbackText) || 'Section Visual'
  const alt = normalizeInlineText(asset?.alt ?? '') || fallback
  const hint = normalizeInlineText(asset?.hint ?? '') || alt
  const src = normalizeInlineText(asset?.src ?? '') || null

  return {
    src,
    alt,
    hint,
  }
}

function readMediaAsset(element: Element | null): AiMediaAsset | null {
  if (!element) {
    return null
  }

  const imageElement = element.querySelector('img')
  const explicitSrc = normalizeInlineText(element.getAttribute('data-media-src') ?? '')
  const inlineSrc = normalizeInlineText(imageElement?.getAttribute('src') ?? '')
  const src = (inlineSrc.startsWith('data:image/svg+xml') ? '' : inlineSrc) || explicitSrc || null
  const alt =
    normalizeInlineText(
      imageElement?.getAttribute('alt') ?? element.getAttribute('data-media-alt') ?? '',
    ) || 'Section Visual'
  const hint =
    normalizeInlineText(element.getAttribute('data-media-hint') ?? '') ||
    normalizeInlineText(imageElement?.getAttribute('alt') ?? '') ||
    alt

  return {
    src,
    alt,
    hint,
  }
}

function readMediaAssets(document: Document, selector: string): AiMediaAsset[] {
  return Array.from(document.querySelectorAll(selector))
    .map((element) => readMediaAsset(element))
    .filter((asset): asset is AiMediaAsset => Boolean(asset))
}

function createPlaceholderImageDataUri(title: string, subtitle: string): string {
  const safeTitle = escapeSvgText(title)
  const safeSubtitle = escapeSvgText(subtitle)
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 520" role="img" aria-label="${safeTitle}">
      <rect width="800" height="520" fill="#f8fbff"/>
      <rect x="40" y="40" width="720" height="440" rx="28" fill="#eaf1ff" stroke="#2563eb" stroke-opacity="0.22"/>
      <g fill="none" stroke="#2563eb" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" opacity="0.58">
        <path d="M128 384h544"/>
        <path d="M168 332l74-88 92 54 108-126 110 74 80-92"/>
        <rect x="164" y="132" width="156" height="88" rx="16"/>
        <rect x="356" y="258" width="118" height="70" rx="14"/>
        <circle cx="590" cy="184" r="46"/>
      </g>
      <text x="84" y="416" fill="#0f172a" font-size="34" font-family="Segoe UI, PingFang SC, Microsoft YaHei, sans-serif" font-weight="700">${safeTitle}</text>
      <text x="84" y="454" fill="#64748b" font-size="22" font-family="Segoe UI, PingFang SC, Microsoft YaHei, sans-serif">${safeSubtitle}</text>
    </svg>
  `.trim()

  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`
}

function createBrandMarkDataUri(
  brand: string,
  mode: 'header' | 'footer',
): string {
  const safeBrand = escapeSvgText(brand)
  const accent = mode === 'header' ? '#2563eb' : '#1d4ed8'
  const background = mode === 'header' ? '#f8fbff' : '#eff6ff'
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160" role="img" aria-label="${safeBrand}">
      <rect width="160" height="160" rx="30" fill="${background}"/>
      <rect x="18" y="18" width="124" height="124" rx="24" fill="none" stroke="${accent}" stroke-opacity="0.14"/>
      <g fill="none" stroke="${accent}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round">
        <path d="M42 104V58l20 18 18-18 16 16 24-28"/>
        <path d="M42 118h76"/>
        <path d="M96 42h22"/>
      </g>
      <circle cx="118" cy="96" r="14" fill="none" stroke="${accent}" stroke-width="8"/>
    </svg>
  `.trim()

  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`
}

function escapeSvgText(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

function normalizeInlineText(value: string): string {
  return value.replace(/\s+/g, ' ').trim()
}

function decorateRenderedBlock(block: AiSelectedBlock, markup: string): string {
  const payload = encodePayload(block)
  const attributes = [
    `data-block-type="${escapeAttribute(block.type)}"`,
    `data-block-order="${block.order}"`,
    `data-block-variant="${escapeAttribute(block.variant)}"`,
    `data-block-density="${escapeAttribute(block.density)}"`,
    `data-block-payload="${escapeAttribute(payload)}"`,
  ].join(' ')

  return markup.replace('<section ', `<section ${attributes} `)
}

function decorateStaticBlockMarkup(
  entry: BlockCatalogEntry,
  markup: string,
): string {
  return decorateRenderedBlock(createDefaultStaticBlockState(entry), markup)
}

function createDefaultStaticBlockState(entry: BlockCatalogEntry): AiSelectedBlock {
  const override =
    defaultStructuredContentOverrides[entry.id] ??
    defaultStaticContentOverrides[entry.id]

  return {
    type: entry.id,
    order: 0,
    label: entry.label,
    category: entry.category,
    description: entry.description,
    reason: '手动插入区块',
    variant: override?.variant ?? entry.defaultVariant,
    density: override?.density ?? 'comfortable',
    title: override?.title ?? entry.label,
    body: override?.body ?? entry.description,
    items: override?.items ?? [],
    profileId: override?.profileId ?? null,
    navigationItems: override?.navigationItems ?? [],
    image: override?.image ?? null,
    itemImages: override?.itemImages ?? [],
    icon: override?.icon ?? null,
    itemIcons: override?.itemIcons ?? [],
    primaryAction: override?.primaryAction ?? null,
    secondaryAction: override?.secondaryAction ?? null,
  }
}

const defaultStructuredContentOverrides: Record<
  string,
  Partial<AiSelectedBlock>
> = {
  'site-header': {
    title: '蓝峰工业',
    body: '工业自动化与数字化升级解决方案',
    items: ['首页', '解决方案', '案例', '团队', '联系'],
    navigationItems: [
      {
        label: '首页',
        href: '#home',
      },
      {
        label: '解决方案',
        href: '#solutions',
        children: [
          {
            label: '产线自动化',
            href: '#automation',
          },
          {
            label: '数字化工厂',
            href: '#digital-factory',
          },
          {
            label: '设备联网',
            href: '#connectivity',
          },
        ],
      },
      {
        label: '案例',
        href: '#cases',
      },
      {
        label: '团队',
        href: '#team',
      },
      {
        label: '联系',
        href: '#contact',
      },
    ],
    image: {
      src: createBrandMarkDataUri('蓝峰工业', 'header'),
      alt: '品牌标识',
      hint: '蓝色工业品牌标识与几何徽记',
    },
    primaryAction: '预约咨询',
    variant: 'nav-cta',
    density: 'compact',
  },
  'heading-only': {
    title: '在这里输入标题',
    body: '',
    items: [],
    variant: 'left',
  },
  'paragraph-only': {
    title: '正文块',
    body: '在这里输入一段说明文字。适合自由补充介绍、说明、须知或页面过渡内容。',
    items: [],
    variant: 'narrow',
  },
  'single-image': {
    title: '图片说明',
    body: '这是一张独立图片，可用于插入视觉内容或展示重点画面。',
    items: [],
    image: {
      alt: '图片示意',
      hint: '简洁明亮的品牌视觉占位图',
    },
    variant: 'standard',
  },
  'image-text-stack': {
    title: '图文卡片',
    body: '适合放置一张图片和一段简短说明，作为轻量图文内容使用。',
    items: [],
    image: {
      alt: '图文卡片示意',
      hint: '明亮简洁的图文卡片占位图',
    },
    variant: 'stacked',
  },
  'button-group': {
    title: '按钮组',
    body: '',
    items: ['立即咨询', '查看案例'],
    primaryAction: '立即咨询',
    secondaryAction: '查看案例',
    variant: 'inline',
    density: 'compact',
  },
  button: {
    title: '按钮',
    body: '#contact',
    items: [],
    primaryAction: '立即咨询',
    variant: 'primary',
    density: 'compact',
  },
  'icon-button': {
    title: '图标按钮',
    body: '#contact',
    items: [],
    icon: 'message',
    primaryAction: '联系顾问',
    variant: 'filled',
    density: 'compact',
  },
  'link-inline': {
    title: '链接',
    body: '#content',
    items: [],
    primaryAction: '查看详情',
    variant: 'inline',
    density: 'compact',
  },
  'layout-2col': {
    title: '双列布局',
    body: '将区块拖到这里，作为手动排版容器使用。',
    items: ['左侧区域', '右侧区域'],
    variant: 'equal',
  },
  'layout-3col': {
    title: '三列布局',
    body: '将区块拖到这里，作为手动排版容器使用。',
    items: ['第一列', '第二列', '第三列'],
    variant: 'equal',
  },
  'card-basic': {
    title: '基础卡片',
    body: '适合放置标题、描述和一个动作按钮，作为可自由复用的信息卡片。',
    items: [],
    image: {
      alt: '卡片图片示意',
      hint: '简洁明亮的卡片主图占位',
    },
    primaryAction: '了解更多',
    variant: 'media-top',
  },
  quote: {
    title: '引言署名',
    body: '一句值得被强调的观点、评价或品牌主张，会在这里更醒目地呈现出来。',
    items: [],
    variant: 'pullquote',
  },
  'list-block': {
    title: '列表说明',
    body: '适合放卖点、步骤、规则或服务范围说明。',
    items: ['列表项一', '列表项二', '列表项三'],
    variant: 'bullets',
  },
  'gallery-grid': {
    title: '图片画廊',
    body: '适合补充多张图片，作为手动设计页面时的纯视觉区块。',
    items: ['画廊一', '画廊二', '画廊三'],
    itemImages: [
      { alt: '画廊图片一', hint: '明亮通透的品牌场景占位图一' },
      { alt: '画廊图片二', hint: '明亮通透的品牌场景占位图二' },
      { alt: '画廊图片三', hint: '明亮通透的品牌场景占位图三' },
    ],
    variant: 'grid',
  },
  'form-basic': {
    title: '联系表单',
    body: '适合手动设计联系、预约或收集需求的轻量表单区域。',
    items: ['姓名', '电话', '需求说明'],
    primaryAction: '立即提交',
    variant: 'stacked',
  },
  'contact-info': {
    title: '联系方式',
    body: '适合补充电话、邮箱、地址和营业时间等联系信息。',
    items: ['电话：400-000-0000', '邮箱：hello@example.com', '地址：上海市静安区示例路 88 号'],
    variant: 'cards',
  },
  'map-block': {
    title: '到店位置',
    body: '适合展示地理位置、导航说明或到达方式。',
    items: [],
    image: {
      alt: '地图位置示意',
      hint: '简洁明亮的地图占位图与位置标记',
    },
    variant: 'standard',
  },
  'stat-basic': {
    title: '98%',
    body: '满意度',
    items: [],
    variant: 'highlight',
    density: 'compact',
  },
  'text-section': {
    title: '补充说明',
    body: '这一段用于放置简洁说明文字，承接前后内容，补充用户理解页面所需的信息。',
    items: ['支持模块化编辑', '适合补充文案说明'],
    variant: 'contained',
  },
  'text-media': {
    title: '图文介绍',
    body: '适合放一段带配图的说明内容，用来解释产品能力、方案结构或业务场景。',
    items: ['图文配合更容易建立理解', '适合产品说明和公司介绍'],
    image: {
      alt: '图文介绍示意',
      hint: '工业设备与蓝色界面结合的配图说明',
    },
    variant: 'balanced',
  },
  'media-text': {
    title: '内容说明',
    body: '适合用图片先建立视觉感受，再用文字补充重点信息和业务解释。',
    items: ['适合穿插到长页面中', '可用来打破重复布局节奏'],
    image: {
      alt: '内容说明示意',
      hint: '工业场景配图与右侧说明文字组合',
    },
    variant: 'balanced',
  },
  'divider-spacer': {
    title: '内容分隔',
    body: '',
    items: [],
    variant: 'line',
    density: 'compact',
  },
  hero: {
    title: '搭建一版清晰的页面首屏',
    body: '通过标题、描述和行动按钮，让访客快速知道你是谁、做什么、下一步该做什么。',
    items: ['立即咨询', '查看详情'],
    image: {
      alt: '工业产线总览',
      hint: '蓝色工业控制台与产线监控大屏',
    },
    icon: 'spark',
    itemIcons: ['factory', 'cpu', 'shield'],
    primaryAction: '立即咨询',
    secondaryAction: '查看详情',
    variant: 'split-metric',
  },
  'logo-cloud': {
    title: '合作品牌',
    body: '适合放客户、合作伙伴和生态品牌。',
    items: ['NEXA', 'VECTOR', 'ORBIT', 'GRIDLINE', 'FOCUS LAB'],
    itemImages: [
      { alt: 'NEXA', hint: '蓝色科技品牌标识牌匾' },
      { alt: 'VECTOR', hint: '工业软件合作品牌标识' },
      { alt: 'ORBIT', hint: '自动化平台品牌 logo 墙' },
      { alt: 'GRIDLINE', hint: '制造业系统厂商品牌 logo' },
      { alt: 'FOCUS LAB', hint: '实验室与工业生态品牌标识' },
    ],
    variant: 'row',
    density: 'compact',
  },
  'feature-grid': {
    title: '核心能力',
    body: '适合展示产品能力、服务模块和关键卖点。',
    items: ['核心能力', '功能亮点', '应用场景'],
    itemImages: [
      { alt: '核心能力示意', hint: '工业核心模块与蓝色芯片细节' },
      { alt: '功能亮点示意', hint: '生产数据界面与控制按钮' },
      { alt: '应用场景示意', hint: '工厂设备与自动化产线全景' },
    ],
    itemIcons: ['cpu', 'bolt', 'network'],
    variant: 'three-column',
  },
  'stats-strip': {
    title: '关键指标',
    body: '适合强调结果、效率和业务数据。',
    items: ['99.8%|UPTIME', '24H|DELIVERY', '300+|CLIENTS'],
    itemIcons: ['shield', 'clock', 'chart'],
    variant: 'four-stats',
    density: 'compact',
  },
  'process-steps': {
    title: '交付流程',
    body: '适合说明项目推进方式和工作步骤。',
    items: ['需求梳理', '方案搭建', '上线交付'],
    itemImages: [
      { alt: '需求梳理', hint: '团队围绕工业项目白板讨论' },
      { alt: '方案搭建', hint: '工程师配置系统面板与流程图' },
      { alt: '上线交付', hint: '工厂现场完成系统联调与验收' },
    ],
    itemIcons: ['message', 'gear', 'check'],
    variant: 'numbered',
  },
  'showcase-grid': {
    title: '案例展示',
    body: '适合展示项目背景、方法和业务结果。',
    items: ['项目案例 A', '项目案例 B'],
    itemImages: [
      { alt: '案例一', hint: '智能产线升级后的监控界面' },
      { alt: '案例二', hint: '工业车间改造后的设备协同场景' },
    ],
    variant: 'two-column',
  },
  'testimonial-grid': {
    title: '客户评价',
    body: '适合增加信任感和成交效率。',
    items: ['交付效率很高，页面质量超预期。', '需求理解准确，沟通成本很低。', '上线后转化效果明显提升。'],
    itemImages: [
      { alt: '客户评价一', hint: '制造业客户负责人肖像头像' },
      { alt: '客户评价二', hint: '工厂运营经理头像与品牌背景' },
      { alt: '客户评价三', hint: '企业客户代表头像与数据大屏' },
    ],
    variant: 'three-column',
  },
  'pricing-grid': {
    title: '价格方案',
    body: '适合展示套餐、价格层级和方案差异。',
    items: ['基础版', '专业版', '企业版'],
    itemImages: [
      { alt: '基础版套餐', hint: '基础方案卡片与轻量系统插图' },
      { alt: '专业版套餐', hint: '专业方案卡片与工业控制台插图' },
      { alt: '企业版套餐', hint: '企业方案卡片与产线调度大屏插图' },
    ],
    primaryAction: '咨询方案',
    variant: 'three-tier',
  },
  'faq-list': {
    title: '常见问题',
    body: '适合提前回答客户顾虑。',
    items: ['多久能上线？', '是否支持定制？', '后续是否提供维护？'],
    itemImages: [
      { alt: '上线周期问题', hint: '项目排期与交付日程看板' },
      { alt: '定制能力问题', hint: '工程师配置工业系统流程图' },
      { alt: '运维服务问题', hint: '售后支持与设备维护工作台' },
    ],
    variant: 'list',
  },
  'team-grid': {
    title: '团队介绍',
    body: '适合说明角色分工和专业背景。',
    items: ['策略负责人', '设计负责人', '交付负责人'],
    itemImages: [
      { alt: '策略负责人', hint: '工业项目顾问肖像与作战板' },
      { alt: '设计负责人', hint: '设计师面对蓝色系统界面原型' },
      { alt: '交付负责人', hint: '实施工程师在现场调试设备' },
    ],
    variant: 'cards',
  },
  'contact-cta': {
    title: '把下一步动作放在这里',
    body: '适合放表单、电话、微信、预约演示或销售咨询入口。',
    items: ['立即联系'],
    image: {
      alt: '业务沟通入口',
      hint: '销售顾问与工业客户在控制室沟通方案',
    },
    icon: 'message',
    primaryAction: '立即联系',
    variant: 'split',
  },
  'site-footer': {
    title: '蓝峰工业',
    body: '版权所有 2026，聚焦工业自动化、产线数字化与设备协同升级。',
    items: ['解决方案', '案例中心', '服务支持', '隐私政策'],
    image: {
      src: createBrandMarkDataUri('蓝峰工业', 'footer'),
      alt: '页脚品牌标记',
      hint: '工业品牌底部徽记与蓝色识别图形',
    },
    primaryAction: '获取方案',
    variant: 'info-columns',
    density: 'compact',
  },
}

const defaultStaticContentOverrides: Record<
  string,
  Partial<AiSelectedBlock>
> = {}
const structuredStaticBlockIds = new Set([
  'site-header',
  'heading-only',
  'paragraph-only',
  'single-image',
  'image-text-stack',
  'button-group',
  'button',
  'icon-button',
  'link-inline',
  'quote',
  'list-block',
  'layout-2col',
  'gallery-grid',
  'form-basic',
  'contact-info',
  'map-block',
  'stat-basic',
  'layout-3col',
  'card-basic',
  'text-section',
  'text-media',
  'media-text',
  'divider-spacer',
  'hero',
  'logo-cloud',
  'feature-grid',
  'process-steps',
  'showcase-grid',
  'stats-strip',
  'testimonial-grid',
  'pricing-grid',
  'faq-list',
  'team-grid',
  'contact-cta',
  'site-footer',
])

const catalogEntries = blockCatalog as BlockCatalogEntry[]
const catalogEntryMap = new Map(catalogEntries.map((entry) => [entry.id, entry]))

export const BLOCK_LIBRARY: BlockDefinition[] = catalogEntries.map((entry) => ({
  ...entry,
  content: structuredStaticBlockIds.has(entry.id)
    ? renderAiBlock(createDefaultStaticBlockState(entry))
    : decorateStaticBlockMarkup(entry, blockContentMap[entry.id] ?? ''),
}))

const blockMap = new Map(BLOCK_LIBRARY.map((block) => [block.id, block]))

function buildPageFromBlocks(blockIds: string[]): string {
  return buildPageMarkup(
    blockIds
      .map((id) => ({
        type: id,
        content: blockMap.get(id)?.content ?? '',
      }))
      .filter((entry) => Boolean(entry.content)),
  )
}

function buildPageMarkup(
  sections: Array<{ type: string; content: string }>,
): string {
  const header = sections
    .filter((entry) => entry.type === 'site-header')
    .map((entry) => entry.content)
    .join('\n\n')
  const footer = sections
    .filter((entry) => entry.type === 'site-footer')
    .map((entry) => entry.content)
    .join('\n\n')
  const mainSections = sections
    .filter((entry) => entry.type !== 'site-header' && entry.type !== 'site-footer')
    .map((entry) => entry.content)
    .join('\n\n')

  return `<div class="ai-site-shell">\n${header}\n<main class="ai-site-page">\n${mainSections}\n</main>\n${footer}\n</div>`
}

function encodePayload(block: AiSelectedBlock): string {
  return encodeURIComponent(
    JSON.stringify({
      order: block.order,
      variant: block.variant,
      density: block.density,
      title: block.title,
      body: block.body,
      items: block.items,
      profileId: block.profileId ?? null,
      navigationItems: block.navigationItems ?? [],
      image: block.image ?? null,
      itemImages: block.itemImages ?? [],
      icon: block.icon ?? null,
      itemIcons: block.itemIcons ?? [],
      primaryAction: block.primaryAction ?? null,
      secondaryAction: block.secondaryAction ?? null,
    }),
  )
}

function decodePayload(payload: string | undefined): Partial<AiSelectedBlock> | null {
  if (!payload) {
    return null
  }

  try {
    return JSON.parse(decodeURIComponent(payload)) as Partial<AiSelectedBlock>
  } catch {
    return null
  }
}

function textContent(
  document: Document,
  selector: string,
): string | undefined {
  const element = document.querySelector(selector)
  if (!element?.textContent) {
    return undefined
  }

  return sanitizeText(element.textContent)
}

function sanitizeText(value: string): string {
  return value.replace(/\s+/g, ' ').trim()
}

function stripQuotes(value: string): string {
  return value.replace(/^["“”]+|["“”]+$/g, '')
}

function escapeAttribute(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
}

function sanitizeLinkHref(value: string | null | undefined): string {
  const candidate = value?.trim()
  if (!candidate) {
    return '#'
  }

  return /^(#|\/|https?:\/\/|mailto:|tel:)/i.test(candidate) ? candidate : '#'
}

function createNavigationItemsFromLabels(labels: string[]): AiNavigationItem[] {
  return labels
    .filter((label) => sanitizeText(label))
    .slice(0, 6)
    .map((label) => ({
      label: sanitizeText(label),
      href: '#',
      children: [],
    }))
}

function normalizeNavigationItemsForHeader(block: AiSelectedBlock): AiNavigationItem[] {
  const candidateItems =
    block.navigationItems && block.navigationItems.length > 0
      ? block.navigationItems
      : createNavigationItemsFromLabels(block.items)
  const normalized: AiNavigationItem[] = []

  candidateItems.forEach((item) => {
    const label = sanitizeText(item.label ?? '')
    if (!label || normalized.length >= 6) {
      return
    }

    const children: AiNavigationItem[] = []
    ;(item.children ?? []).forEach((child) => {
      const childLabel = sanitizeText(child.label ?? '')
      if (!childLabel || children.length >= 6) {
        return
      }

      children.push({
        label: childLabel,
        href: sanitizeLinkHref(child.href),
        children: [],
      })
    })

    normalized.push({
      label,
      href: sanitizeLinkHref(item.href),
      children,
    })
  })

  return normalized
}

function renderHeaderNavigationItem(item: AiNavigationItem, index: number): string {
  const children = (item.children ?? []).filter((child) => sanitizeText(child.label ?? ''))
  const hasChildren = children.length > 0
  const itemClass = hasChildren
    ? 'ai-site-nav-item ai-site-nav-item--has-children'
    : 'ai-site-nav-item'
  const linkClass = hasChildren
    ? 'ai-site-header__nav-link ai-site-header__nav-link--toggle'
    : 'ai-site-header__nav-link'
  const submenu = hasChildren
    ? `
        <div class="ai-site-header__submenu">
          ${children
            .map(
              (child) =>
                `<a class="ai-site-header__submenu-link" href="${escapeAttribute(sanitizeLinkHref(child.href))}">${escapeHtml(child.label)}</a>`,
            )
            .join('\n')}
        </div>
      `
    : ''

  return `
    <div class="${itemClass}" data-nav-index="${index}">
      <a class="${linkClass}" href="${escapeAttribute(sanitizeLinkHref(item.href))}">
        ${escapeHtml(item.label)}
      </a>
      ${submenu}
    </div>
  `
}

function readNavigationItems(root: Element | null): AiNavigationItem[] {
  if (!root) {
    return []
  }

  const items: AiNavigationItem[] = []

  Array.from(root.querySelectorAll(':scope > .ai-site-nav-item')).forEach((element) => {
    const link = element.querySelector(':scope > .ai-site-header__nav-link')
    const label = sanitizeText(link?.textContent ?? '')
    if (!label) {
      return
    }

    const children: AiNavigationItem[] = []
    Array.from(
      element.querySelectorAll(':scope > .ai-site-header__submenu > .ai-site-header__submenu-link'),
    ).forEach((child) => {
      const childLabel = sanitizeText(child.textContent ?? '')
      if (!childLabel) {
        return
      }

      children.push({
        label: childLabel,
        href: sanitizeLinkHref(child.getAttribute('href')),
        children: [],
      })
    })

    items.push({
      label,
      href: sanitizeLinkHref(link?.getAttribute('href')),
      children,
    })
  })

  return items
}

function renderSiteHeaderBlock(block: AiSelectedBlock): string {
  const brandVisual = renderMedia(
    block.image,
    block.title,
    'ai-site-item-media ai-site-header__logo',
  )
  const navigationItems = normalizeNavigationItemsForHeader(block)
  const navItems = (navigationItems.length > 0
    ? navigationItems
    : createNavigationItemsFromLabels(['首页', '方案', '案例', '联系'])
  )
    .map((item, index) => renderHeaderNavigationItem(item, index))
    .join('\n')
  const action = block.primaryAction
    ? `<div class="ai-site-header__actions"><a class="ai-site-button ai-site-button--primary" href="#contact">${escapeHtml(block.primaryAction)}</a></div>`
    : '<div class="ai-site-header__actions"></div>'
  const className =
    block.variant === 'center-nav'
      ? 'ai-site-header ai-site-header--center-nav'
      : block.variant === 'sticky-nav'
        ? 'ai-site-header ai-site-header--sticky-nav'
        : block.variant === 'brand-bar'
          ? 'ai-site-header ai-site-header--brand-bar'
          : block.variant === 'trust-nav'
            ? 'ai-site-header ai-site-header--trust-nav'
            : block.variant === 'showcase-nav'
              ? 'ai-site-header ai-site-header--showcase-nav'
      : block.variant === 'compact-bar'
        ? 'ai-site-header ai-site-header--compact-bar'
        : 'ai-site-header ai-site-header--nav-cta'

  return `
    <section${getSectionIdAttribute(block)} class="${className}">
      <div class="ai-site-header__inner">
        <div class="ai-site-header__brand">
          ${brandVisual}
          <div class="ai-site-header__meta">
            <h2 class="ai-site-header__title">${escapeHtml(block.title)}</h2>
            <p>${escapeHtml(block.body)}</p>
          </div>
        </div>
        <nav class="ai-site-header__nav">
          ${navItems}
        </nav>
        ${action}
      </div>
    </section>
  `
}

function renderSectionHeader(tag: string, title: string, body: string): string {
  return `
    <div class="ai-site-section__header">
      <span class="ai-site-tag">${escapeHtml(tag)}</span>
      <h2>${escapeHtml(title)}</h2>
      <p>${escapeHtml(body)}</p>
    </div>
  `
}

function renderSimpleList(items: string[]): string {
  if (!items.length) {
    return ''
  }

  return `
    <ul class="ai-site-simple-list">
      ${items.map((item) => `<li>${escapeHtml(item)}</li>`).join('\n')}
    </ul>
  `
}

function withFallbackItems(items: string[], defaults: string[], count: number): string[] {
  const source = items.length > 0 ? items : defaults
  return source.slice(0, count)
}

function getBlockSectionAnchorId(block: AiSelectedBlock): string | null {
  return block.type === 'hero'
    ? 'home'
    : block.type === 'feature-grid'
      ? 'services'
      : block.type === 'showcase-grid'
        ? 'cases'
        : block.type === 'testimonial-grid'
          ? 'testimonials'
          : block.type === 'team-grid' || block.type === 'text-section'
            ? 'about'
            : block.type === 'pricing-grid'
              ? 'pricing'
              : block.type === 'faq-list'
                ? 'faq'
                : block.type === 'process-steps'
                  ? 'process'
                  : block.type === 'logo-cloud'
                    ? 'brands'
                    : block.type === 'contact-cta'
                      ? 'contact'
                      : null
}

function getSectionIdAttribute(block: AiSelectedBlock): string {
  const anchorId = getBlockSectionAnchorId(block)
  return anchorId ? ` id="${anchorId}"` : ''
}

function parseDetailedItem(item: string): { title: string; body: string } {
  const [title, ...rest] = item.split('|')
  return {
    title: (title ?? item).trim(),
    body: rest.join('|').trim(),
  }
}

function buildItemBody(block: AiSelectedBlock, item: string, index: number): string {
  const detail = parseDetailedItem(item)
  if (detail.body) {
    return detail.body
  }

  if (block.type === 'feature-grid') {
    return `围绕${detail.title}展开更具体的内容说明与执行重点，让访客更快理解这一部分的价值。`
  }

  if (block.type === 'showcase-grid') {
    return `通过${detail.title}展示项目背景、方案亮点与最终呈现效果，让案例内容更有辨识度。`
  }

  if (block.type === 'process-steps') {
    const stepBodies = [
      '先沟通需求、风格偏好与关键节点，确认整体方向与核心目标。',
      '根据前期信息完善方案内容，并同步关键细节与资源安排。',
      '进入执行准备阶段，逐项核对物料、时间与现场环节。',
      '在正式执行阶段完成现场统筹与节奏把控，确保最终呈现稳定落地。',
    ]

    return stepBodies[index] ?? `围绕${detail.title}推进具体执行内容，并确保这一阶段的结果清晰可控。`
  }

  return block.body
}

function isLayoutBlockType(type: string): boolean {
  return type === 'layout-2col' || type === 'layout-3col'
}

function renderLayoutSlot(
  label: string,
  description: string,
  options?: { featured?: boolean },
): string {
  const classes = [
    'ai-site-layout-slot',
    options?.featured ? 'ai-site-layout-slot--featured' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return `
    <div
      class="${classes}"
      data-gjs-type="ai-layout-slot"
      data-slot-label="${escapeAttribute(label)}"
    >
      <div class="ai-site-layout-slot__placeholder" data-gjs-type="ai-layout-slot-placeholder">
        <strong>${escapeHtml(label)}</strong>
        <p>${escapeHtml(description)}</p>
      </div>
    </div>
  `
}

function preserveLayoutSlotContent(nextMarkup: string, currentHtml: string | undefined): string {
  if (!currentHtml || typeof DOMParser === 'undefined') {
    return nextMarkup
  }

  const currentDocument = new DOMParser().parseFromString(currentHtml, 'text/html')
  const nextDocument = new DOMParser().parseFromString(nextMarkup, 'text/html')
  const currentSlots = Array.from(currentDocument.querySelectorAll('.ai-site-layout-slot'))
  const nextSlots = Array.from(nextDocument.querySelectorAll('.ai-site-layout-slot'))

  nextSlots.forEach((nextSlot, index) => {
    const currentSlot = currentSlots[index]
    if (!currentSlot) {
      return
    }

    const preservedChildren = Array.from(currentSlot.children)
      .filter((child) => !child.classList.contains('ai-site-layout-slot__placeholder'))
      .map((child) => child.outerHTML)
      .join('\n')

    if (!preservedChildren.trim()) {
      return
    }

    const placeholder = nextSlot.querySelector('.ai-site-layout-slot__placeholder')?.outerHTML ?? ''
    nextSlot.innerHTML = [placeholder, preservedChildren].filter(Boolean).join('\n')
  })

  return nextDocument.body.innerHTML.trim()
}

function renderHeadingOnlyBlock(block: AiSelectedBlock): string {
  const className =
    block.variant === 'centered'
      ? 'ai-site-section ai-site-panel ai-site-heading-block ai-site-heading-block--centered'
      : 'ai-site-section ai-site-panel ai-site-heading-block'

  return `
    <section class="${className}">
      <div class="ai-site-heading-block__inner">
        <h2>${escapeHtml(block.title)}</h2>
      </div>
    </section>
  `
}

function renderParagraphOnlyBlock(block: AiSelectedBlock): string {
  const className =
    block.variant === 'centered'
      ? 'ai-site-section ai-site-panel ai-site-paragraph-block ai-site-paragraph-block--centered'
      : 'ai-site-section ai-site-panel ai-site-paragraph-block'

  return `
    <section class="${className}">
      <div class="ai-site-paragraph-block__inner">
        <p>${escapeHtml(block.body)}</p>
      </div>
    </section>
  `
}

function renderSingleImageBlock(block: AiSelectedBlock): string {
  const className =
    block.variant === 'wide'
      ? 'ai-site-section ai-site-panel ai-site-image-block ai-site-image-block--wide'
      : 'ai-site-section ai-site-panel ai-site-image-block'

  return `
    <section class="${className}">
      ${renderMedia(block.image, block.title, 'ai-site-media ai-site-image-block__media')}
      <p class="ai-site-image-block__caption">${escapeHtml(block.body)}</p>
    </section>
  `
}

function renderImageTextStackBlock(block: AiSelectedBlock): string {
  const className =
    block.variant === 'compact'
      ? 'ai-site-section ai-site-card ai-site-image-text-stack ai-site-image-text-stack--compact'
      : 'ai-site-section ai-site-card ai-site-image-text-stack'

  return `
    <section class="${className}">
      ${renderMedia(block.image, block.title, 'ai-site-item-media ai-site-image-text-stack__media')}
      <span class="ai-site-card__label">FEATURE</span>
      <h3>${escapeHtml(block.title)}</h3>
      <p>${escapeHtml(block.body)}</p>
    </section>
  `
}

function renderButtonGroupBlock(block: AiSelectedBlock): string {
  const actions = withFallbackItems(
    block.items,
    [block.primaryAction ?? '主按钮', block.secondaryAction ?? '次按钮'],
    3,
  ).filter(Boolean)
  const className =
    block.variant === 'stack'
      ? 'ai-site-section ai-site-panel ai-site-button-group ai-site-button-group--stack'
      : 'ai-site-section ai-site-panel ai-site-button-group'

  return `
    <section class="${className}">
      ${actions
        .map(
          (item, index) => `
            <a class="ai-site-button ${index === 0 ? 'ai-site-button--primary' : 'ai-site-button--secondary'}" href="#contact">
              ${escapeHtml(item)}
            </a>
          `,
        )
        .join('\n')}
    </section>
  `
}

function renderButtonBlock(block: AiSelectedBlock): string {
  const className =
    block.variant === 'secondary'
      ? 'ai-site-section ai-site-panel ai-site-action-single'
      : 'ai-site-section ai-site-panel ai-site-action-single'
  const buttonClass =
    block.variant === 'secondary'
      ? 'ai-site-button ai-site-button--secondary'
      : 'ai-site-button ai-site-button--primary'

  return `
    <section class="${className}">
      <a class="${buttonClass}" href="${escapeAttribute(sanitizeLinkHref(block.body))}">
        ${escapeHtml(block.primaryAction ?? '点击按钮')}
      </a>
    </section>
  `
}

function renderIconButtonBlock(block: AiSelectedBlock): string {
  const buttonClass =
    block.variant === 'ghost'
      ? 'ai-site-button ai-site-button--secondary ai-site-button--with-icon'
      : 'ai-site-button ai-site-button--primary ai-site-button--with-icon'

  return `
    <section class="ai-site-section ai-site-panel ai-site-action-single">
      <a class="${buttonClass}" href="${escapeAttribute(sanitizeLinkHref(block.body))}">
        ${renderBlockIcon(block, block.icon, 'ai-site-button__icon')}
        <span>${escapeHtml(block.primaryAction ?? '按钮操作')}</span>
      </a>
    </section>
  `
}

function renderInlineLinkBlock(block: AiSelectedBlock): string {
  const className =
    block.variant === 'emphasis'
      ? 'ai-site-section ai-site-inline-link-block ai-site-inline-link-block--emphasis'
      : 'ai-site-section ai-site-inline-link-block'

  return `
    <section class="${className}">
      <a class="ai-site-inline-link" href="${escapeAttribute(sanitizeLinkHref(block.body))}">
        ${escapeHtml(block.primaryAction ?? '查看详情')}
      </a>
    </section>
  `
}

function renderQuoteBlock(block: AiSelectedBlock): string {
  const className =
    block.variant === 'centered'
      ? 'ai-site-section ai-site-panel ai-site-quote-block ai-site-quote-block--centered'
      : 'ai-site-section ai-site-panel ai-site-quote-block'

  return `
    <section class="${className}">
      <blockquote class="ai-site-quote-block__content">“${escapeHtml(block.body)}”</blockquote>
      <p class="ai-site-quote-block__author">${escapeHtml(block.title)}</p>
    </section>
  `
}

function renderListBlock(block: AiSelectedBlock): string {
  const items = withFallbackItems(block.items, ['列表项一', '列表项二', '列表项三'], 6)
  const className =
    block.variant === 'checklist'
      ? 'ai-site-section ai-site-panel ai-site-list-block ai-site-list-block--checklist'
      : 'ai-site-section ai-site-panel ai-site-list-block'
  const tag = block.variant === 'checklist' ? 'CHECKLIST' : 'LIST'

  return `
    <section class="${className}">
      ${renderSectionHeader(tag, block.title, block.body)}
      <ul class="ai-site-list-block__items">
        ${items.map((item) => `<li>${escapeHtml(item)}</li>`).join('\n')}
      </ul>
    </section>
  `
}

function renderLayout2ColBlock(block: AiSelectedBlock): string {
  const items = withFallbackItems(block.items, ['左侧区域', '右侧区域'], 2)
  const className =
    block.variant === 'sidebar'
      ? 'ai-site-section ai-site-layout-block ai-site-layout-block--2 ai-site-layout-block--sidebar'
      : 'ai-site-section ai-site-layout-block ai-site-layout-block--2'

  return `
    <section data-gjs-type="ai-layout-block" class="${className}">
      ${items.map((item) => renderLayoutSlot(item, block.body)).join('\n')}
    </section>
  `
}

function renderGalleryGridBlock(block: AiSelectedBlock): string {
  const items = withFallbackItems(block.items, ['画廊一', '画廊二', '画廊三'], 6)
  const className =
    block.variant === 'mosaic'
      ? 'ai-site-section ai-site-panel ai-site-gallery-block ai-site-gallery-block--mosaic'
      : 'ai-site-section ai-site-panel ai-site-gallery-block'

  return `
    <section class="${className}">
      ${renderSectionHeader('GALLERY', block.title, block.body)}
      <div class="ai-site-gallery-block__grid">
        ${items
          .map(
            (item, index) => `
              <article class="ai-site-gallery-block__item ${index === 0 && block.variant === 'mosaic' ? 'ai-site-gallery-block__item--featured' : ''}">
                ${renderIndexedMedia(block.itemImages, index, item, 'ai-site-item-media ai-site-gallery-block__media')}
              </article>
            `,
          )
          .join('\n')}
      </div>
    </section>
  `
}

function renderFormBasicBlock(block: AiSelectedBlock): string {
  const fields = withFallbackItems(block.items, ['姓名', '电话', '需求说明'], 4)
  const className =
    block.variant === 'inline-submit'
      ? 'ai-site-section ai-site-panel ai-site-form-block ai-site-form-block--inline'
      : 'ai-site-section ai-site-panel ai-site-form-block'

  return `
    <section class="${className}">
      ${renderSectionHeader('FORM', block.title, block.body)}
      <form class="ai-site-form-block__form">
        ${fields
          .map(
            (item, index) => `
              <label class="ai-site-form-block__field ${index === fields.length - 1 ? 'ai-site-form-block__field--full' : ''}">
                <span>${escapeHtml(item)}</span>
                ${index === fields.length - 1
                  ? `<textarea rows="4" placeholder="请输入${escapeHtml(item)}"></textarea>`
                  : `<input type="text" placeholder="请输入${escapeHtml(item)}" />`}
              </label>
            `,
          )
          .join('\n')}
        <button type="button" class="ai-site-button ai-site-button--primary">${escapeHtml(block.primaryAction ?? '立即提交')}</button>
      </form>
    </section>
  `
}

function renderContactInfoBlock(block: AiSelectedBlock): string {
  const items = withFallbackItems(
    block.items,
    ['电话：400-000-0000', '邮箱：hello@example.com', '地址：上海市静安区示例路 88 号'],
    6,
  )
  const className =
    block.variant === 'inline'
      ? 'ai-site-section ai-site-panel ai-site-contact-info ai-site-contact-info--inline'
      : 'ai-site-section ai-site-panel ai-site-contact-info'

  return `
    <section class="${className}">
      ${renderSectionHeader('CONTACT', block.title, block.body)}
      <div class="ai-site-contact-info__list">
        ${items
          .map(
            (item) => `
              <article class="ai-site-contact-info__item">
                <strong>${escapeHtml(item.split('：')[0] || '信息')}</strong>
                <p>${escapeHtml(item)}</p>
              </article>
            `,
          )
          .join('\n')}
      </div>
    </section>
  `
}

function renderMapBlock(block: AiSelectedBlock): string {
  const mapMedia = renderMedia(block.image, block.title, 'ai-site-media ai-site-map-block__media')

  if (block.variant === 'split') {
    return `
      <section class="ai-site-section ai-site-panel ai-site-map-block ai-site-map-block--split">
        <div class="ai-site-map-block__copy">
          ${renderSectionHeader('MAP', block.title, block.body)}
        </div>
        ${mapMedia}
      </section>
    `
  }

  return `
    <section class="ai-site-section ai-site-panel ai-site-map-block">
      ${renderSectionHeader('MAP', block.title, block.body)}
      ${mapMedia}
    </section>
  `
}

function renderStatBasicBlock(block: AiSelectedBlock): string {
  const className =
    block.variant === 'minimal'
      ? 'ai-site-section ai-site-panel ai-site-stat-block ai-site-stat-block--minimal'
      : 'ai-site-section ai-site-panel ai-site-stat-block'

  return `
    <section class="${className}">
      <strong>${escapeHtml(block.title)}</strong>
      <span>${escapeHtml(block.body)}</span>
    </section>
  `
}

function renderLayout3ColBlock(block: AiSelectedBlock): string {
  const items = withFallbackItems(block.items, ['第一列', '第二列', '第三列'], 3)
  const className =
    block.variant === 'feature-first'
      ? 'ai-site-section ai-site-layout-block ai-site-layout-block--3 ai-site-layout-block--feature-first'
      : 'ai-site-section ai-site-layout-block ai-site-layout-block--3'

  return `
    <section data-gjs-type="ai-layout-block" class="${className}">
      ${items
        .map((item, index) =>
          renderLayoutSlot(item, block.body, {
            featured: index === 0 && block.variant === 'feature-first',
          }),
        )
        .join('\n')}
    </section>
  `
}

function renderCardBasicBlock(block: AiSelectedBlock): string {
  const className =
    block.variant === 'outlined'
      ? 'ai-site-section ai-site-card ai-site-card-basic ai-site-card-basic--outlined'
      : 'ai-site-section ai-site-card ai-site-card-basic ai-site-card-basic--media-top'
  const media =
    block.variant === 'outlined'
      ? ''
      : renderMedia(block.image, block.title, 'ai-site-item-media ai-site-card-basic__media')
  const action = block.primaryAction
    ? `<a class="ai-site-button ai-site-button--primary" href="#contact">${escapeHtml(block.primaryAction)}</a>`
    : ''

  return `
    <section class="${className}">
      ${media}
      <span class="ai-site-card__label">CARD</span>
      <h3>${escapeHtml(block.title)}</h3>
      <p>${escapeHtml(block.body)}</p>
      ${action}
    </section>
  `
}

function renderTextSectionBlock(block: AiSelectedBlock): string {
  const className =
    block.variant === 'centered'
      ? 'ai-site-section ai-site-panel ai-site-text-section ai-site-text-section--centered'
      : 'ai-site-section ai-site-panel ai-site-text-section'

  return `
    <section class="${className}">
      <div class="ai-site-section__header">
        <span class="ai-site-tag">TEXT</span>
        <h2>${escapeHtml(block.title)}</h2>
        <p>${escapeHtml(block.body)}</p>
      </div>
      ${renderSimpleList(block.items)}
    </section>
  `
}

function renderTextMediaBlock(block: AiSelectedBlock): string {
  const className =
    block.variant === 'feature-copy'
      ? 'ai-site-section ai-site-panel ai-site-story ai-site-story--feature-copy'
      : 'ai-site-section ai-site-panel ai-site-story'

  return `
    <section class="${className}">
      <div class="ai-site-story__copy">
        <span class="ai-site-tag">CONTENT</span>
        <h2>${escapeHtml(block.title)}</h2>
        <p>${escapeHtml(block.body)}</p>
        ${renderSimpleList(block.items)}
      </div>
      ${renderMedia(block.image, block.title, 'ai-site-media ai-site-story__visual')}
    </section>
  `
}

function renderMediaTextBlock(block: AiSelectedBlock): string {
  const className =
    block.variant === 'feature-copy'
      ? 'ai-site-section ai-site-panel ai-site-story ai-site-story--media-first ai-site-story--feature-copy'
      : 'ai-site-section ai-site-panel ai-site-story ai-site-story--media-first'

  return `
    <section class="${className}">
      ${renderMedia(block.image, block.title, 'ai-site-media ai-site-story__visual')}
      <div class="ai-site-story__copy">
        <span class="ai-site-tag">CONTENT</span>
        <h2>${escapeHtml(block.title)}</h2>
        <p>${escapeHtml(block.body)}</p>
        ${renderSimpleList(block.items)}
      </div>
    </section>
  `
}

function renderHeroBlock(block: AiSelectedBlock): string {
  const primaryAction = escapeHtml(block.primaryAction ?? '立即咨询')
  const secondaryAction = escapeHtml(block.secondaryAction ?? '查看详情')
  const title = escapeHtml(block.title)
  const body = escapeHtml(block.body)
  const heroIcon = renderBlockIcon(block, block.icon, 'ai-site-icon-badge')
  const heroMedia = renderMedia(block.image, block.title, 'ai-site-media ai-site-hero__visual')
  const metricCards = `
    <article class="ai-site-metric">
      ${renderBlockIcon(block, block.itemIcons?.[0], 'ai-site-metric__icon')}
      <span>FOCUS</span>
      <strong>${escapeHtml(shortMetric(block.title))}</strong>
    </article>
    <article class="ai-site-metric">
      ${renderBlockIcon(block, block.itemIcons?.[1], 'ai-site-metric__icon')}
      <span>STYLE</span>
      <strong>${escapeHtml(block.variant.toUpperCase())}</strong>
    </article>
    <article class="ai-site-metric">
      ${renderBlockIcon(block, block.itemIcons?.[2], 'ai-site-metric__icon')}
      <span>DENSITY</span>
      <strong>${escapeHtml(block.density.toUpperCase())}</strong>
    </article>
  `

  if (block.variant === 'immersive-story') {
    return `
      <section id="home" class="ai-site-hero ai-site-hero--immersive">
        ${heroMedia}
        <div class="ai-site-hero__main ai-site-hero__main--overlay">
          ${heroIcon}
          <span class="ai-site-tag">仪式体验</span>
          <h1>${title}</h1>
          <p>${body}</p>
          <div class="ai-site-actions">
            <a class="ai-site-button ai-site-button--primary" href="#contact">${primaryAction}</a>
            <a class="ai-site-button ai-site-button--secondary" href="#content">${secondaryAction}</a>
          </div>
        </div>
      </section>
    `
  }

  if (block.variant === 'trust-intro') {
    return `
      <section id="home" class="ai-site-hero ai-site-hero--trust">
        <div class="ai-site-hero__main">
          ${heroIcon}
          <span class="ai-site-tag">专业服务</span>
          <h1>${title}</h1>
          <p>${body}</p>
          <div class="ai-site-actions">
            <a class="ai-site-button ai-site-button--primary" href="#contact">${primaryAction}</a>
            <a class="ai-site-button ai-site-button--secondary" href="#content">${secondaryAction}</a>
          </div>
        </div>
        <div class="ai-site-hero__aside">
          ${heroMedia}
          <article class="ai-site-hero__trust-card">
            <span class="ai-site-card__label">WHY CHOOSE US</span>
            <strong>${title}</strong>
            <p>${body}</p>
          </article>
        </div>
      </section>
    `
  }

  if (block.variant === 'product-spotlight') {
    return `
      <section id="home" class="ai-site-hero ai-site-hero--product">
        <div class="ai-site-hero__main">
          ${heroIcon}
          <span class="ai-site-tag">产品主推</span>
          <h1>${title}</h1>
          <p>${body}</p>
          <div class="ai-site-actions">
            <a class="ai-site-button ai-site-button--primary" href="#contact">${primaryAction}</a>
            <a class="ai-site-button ai-site-button--secondary" href="#content">${secondaryAction}</a>
          </div>
        </div>
        <div class="ai-site-hero__aside ai-site-hero__aside--product">
          <div class="ai-site-hero__product-frame">
            ${heroMedia}
            <article class="ai-site-hero__floating-note">
              <span class="ai-site-card__label">主推亮点</span>
              <strong>${title}</strong>
            </article>
          </div>
        </div>
      </section>
    `
  }

  if (block.variant === 'editorial-profile') {
    return `
      <section id="home" class="ai-site-hero ai-site-hero--editorial">
        <div class="ai-site-hero__main">
          ${heroIcon}
          <span class="ai-site-tag">人物主张</span>
          <h1>${title}</h1>
          <p>${body}</p>
          <div class="ai-site-actions">
            <a class="ai-site-button ai-site-button--primary" href="#contact">${primaryAction}</a>
            <a class="ai-site-button ai-site-button--secondary" href="#content">${secondaryAction}</a>
          </div>
        </div>
        <div class="ai-site-hero__aside ai-site-hero__aside--editorial">
          ${heroMedia}
          <p class="ai-site-hero__editorial-caption">${body}</p>
        </div>
      </section>
    `
  }

  if (block.variant === 'centered') {
    return `
      <section id="home" class="ai-site-hero ai-site-hero--centered">
        <div class="ai-site-hero__main">
          ${heroIcon}
          <span class="ai-site-tag">品牌主张</span>
          <h1>${title}</h1>
          <p>${body}</p>
          ${heroMedia}
          <div class="ai-site-actions">
            <a class="ai-site-button ai-site-button--primary" href="#contact">${primaryAction}</a>
            <a class="ai-site-button ai-site-button--secondary" href="#content">${secondaryAction}</a>
          </div>
        </div>
      </section>
    `
  }

  if (block.variant === 'compact') {
    return `
      <section id="home" class="ai-site-hero ai-site-hero--compact">
        <div class="ai-site-hero__main">
          ${heroIcon}
          <span class="ai-site-tag">核心亮点</span>
          <h1>${title}</h1>
          <p>${body}</p>
          ${heroMedia}
        </div>
        <div class="ai-site-actions">
          <a class="ai-site-button ai-site-button--primary" href="#contact">${primaryAction}</a>
          <a class="ai-site-button ai-site-button--secondary" href="#content">${secondaryAction}</a>
        </div>
      </section>
    `
  }

  return `
    <section id="home" class="ai-site-hero ai-site-hero--split">
      <div class="ai-site-hero__main">
        ${heroIcon}
        <span class="ai-site-tag">核心信息</span>
        <h1>${title}</h1>
        <p>${body}</p>
        <div class="ai-site-actions">
          <a class="ai-site-button ai-site-button--primary" href="#contact">${primaryAction}</a>
          <a class="ai-site-button ai-site-button--secondary" href="#content">${secondaryAction}</a>
        </div>
      </div>
      <div class="ai-site-hero__aside">
        ${heroMedia}
        ${metricCards}
      </div>
    </section>
  `
}

function renderLogoCloudBlock(block: AiSelectedBlock): string {
  const className =
    block.variant === 'grid'
      ? 'ai-site-logo-row ai-site-logo-row--grid ai-site-logo-cloud'
      : 'ai-site-logo-row ai-site-logo-cloud'

  return `
    <section class="ai-site-section ai-site-panel">
      <div class="ai-site-section__header">
        <span class="ai-site-tag">TRUST</span>
        <h2>${escapeHtml(block.title)}</h2>
        <p>${escapeHtml(block.body)}</p>
      </div>
      <div class="${className}">
        ${block.items.map((item, index) => `
          <article class="ai-site-logo-card" data-logo-label="${escapeAttribute(item)}">
            ${renderIndexedMedia(block.itemImages, index, item, 'ai-site-item-media ai-site-logo-card__media')}
            <span class="ai-site-logo-card__label">${escapeHtml(item)}</span>
          </article>
        `).join('\n')}
      </div>
    </section>
  `
}

function renderFeatureGridBlock(block: AiSelectedBlock): string {
  if (block.variant === 'service-panels') {
    return `
      <section${getSectionIdAttribute(block)} class="ai-site-section ai-site-panel">
        ${renderSectionHeader('核心服务', block.title, block.body)}
        <div class="ai-site-feature-grid ai-site-feature-grid--service-panels">
          ${block.items.map((item, index) => `
            <article class="ai-site-feature-panel">
              ${renderIndexedMedia(block.itemImages, index, item, 'ai-site-item-media ai-site-feature-panel__media')}
              <div class="ai-site-feature-panel__body">
                ${renderBlockIndexedIcon(block, block.itemIcons, index, 'ai-site-card__icon')}
                <span class="ai-site-card__label">服务 0${index + 1}</span>
                <h3>${escapeHtml(parseDetailedItem(item).title)}</h3>
                <p>${escapeHtml(buildItemBody(block, item, index))}</p>
              </div>
            </article>
          `).join('\n')}
        </div>
      </section>
    `
  }

  if (block.variant === 'lifestyle-cards') {
    return `
      <section${getSectionIdAttribute(block)} class="ai-site-section ai-site-panel">
        ${renderSectionHeader('精选服务', block.title, block.body)}
        <div class="ai-site-feature-grid ai-site-feature-grid--lifestyle">
          ${block.items.map((item, index) => `
            <article class="ai-site-card ai-site-feature-card ai-site-feature-card--lifestyle ${index === 0 ? 'ai-site-feature-card--lifestyle-featured' : ''}">
              ${renderIndexedMedia(block.itemImages, index, item)}
              ${renderBlockIndexedIcon(block, block.itemIcons, index, 'ai-site-card__icon')}
              <span class="ai-site-card__label">${index === 0 ? '主打服务' : `精选 0${index + 1}`}</span>
              <h3>${escapeHtml(parseDetailedItem(item).title)}</h3>
              <p>${escapeHtml(buildItemBody(block, item, index))}</p>
            </article>
          `).join('\n')}
        </div>
      </section>
    `
  }

  if (block.variant === 'product-highlights') {
    return `
      <section${getSectionIdAttribute(block)} class="ai-site-section ai-site-panel">
        ${renderSectionHeader('产品亮点', block.title, block.body)}
        <div class="ai-site-feature-grid ai-site-feature-grid--product-highlights">
          ${block.items.map((item, index) => `
            <article class="ai-site-card ai-site-feature-card ai-site-feature-card--product ${index === 0 ? 'ai-site-feature-card--product-primary' : ''}">
              ${renderIndexedMedia(block.itemImages, index, item)}
              ${renderBlockIndexedIcon(block, block.itemIcons, index, 'ai-site-card__icon')}
              <span class="ai-site-card__label">亮点 0${index + 1}</span>
              <h3>${escapeHtml(parseDetailedItem(item).title)}</h3>
              <p>${escapeHtml(buildItemBody(block, item, index))}</p>
            </article>
          `).join('\n')}
        </div>
      </section>
    `
  }

  if (block.variant === 'feature-list') {
    return `
      <section${getSectionIdAttribute(block)} class="ai-site-section ai-site-panel">
        ${renderSectionHeader('功能模块', block.title, block.body)}
        <div class="ai-site-feature-list">
          ${block.items.map((item, index) => `
            <article class="ai-site-feature-list__item">
              ${renderIndexedMedia(block.itemImages, index, item, 'ai-site-item-media ai-site-feature-list__media')}
              ${renderBlockIndexedIcon(block, block.itemIcons, index, 'ai-site-card__icon')}
              <span class="ai-site-card__label">条目</span>
              <h3>${escapeHtml(parseDetailedItem(item).title)}</h3>
              <p>${escapeHtml(buildItemBody(block, item, index))}</p>
            </article>
          `).join('\n')}
        </div>
      </section>
    `
  }

  if (block.variant === 'split-cards') {
    return `
      <section${getSectionIdAttribute(block)} class="ai-site-section ai-site-grid ai-site-grid--2 ai-site-feature-grid ai-site-feature-grid--split">
        ${block.items.map((item, index) => `
          <article class="ai-site-card ai-site-feature-card ${index === 0 ? 'ai-site-feature-card--primary' : ''}">
            ${renderIndexedMedia(block.itemImages, index, item)}
            ${renderBlockIndexedIcon(block, block.itemIcons, index, 'ai-site-card__icon')}
            <span class="ai-site-card__label">模块 0${index + 1}</span>
            <h3>${escapeHtml(parseDetailedItem(item).title)}</h3>
            <p>${escapeHtml(buildItemBody(block, item, index))}</p>
          </article>
        `).join('\n')}
      </section>
    `
  }

  return `
    <section${getSectionIdAttribute(block)} class="ai-site-section ai-site-grid ai-site-grid--3 ai-site-feature-grid ai-site-feature-grid--default">
      ${block.items.map((item, index) => `
        <article class="ai-site-card ai-site-feature-card ${index === 0 ? 'ai-site-feature-card--primary' : ''}">
          ${renderIndexedMedia(block.itemImages, index, item)}
          ${renderBlockIndexedIcon(block, block.itemIcons, index, 'ai-site-card__icon')}
          <span class="ai-site-card__label">模块 0${index + 1}</span>
          <h3>${escapeHtml(parseDetailedItem(item).title)}</h3>
          <p>${escapeHtml(buildItemBody(block, item, index))}</p>
        </article>
      `).join('\n')}
    </section>
  `
}

function renderStatsBlock(block: AiSelectedBlock): string {
  const cards = block.items.map((item, index) => {
    const [value, label] = item.split('|').map((part) => part.trim())

    return `
      <article class="ai-site-metric ai-site-metric--inline">
        ${renderBlockIndexedIcon(block, block.itemIcons, index, 'ai-site-metric__icon')}
        <span>${escapeHtml(label || '指标')}</span>
        <strong>${escapeHtml(value || item)}</strong>
      </article>
    `
  }).join('\n')

  if (block.variant === 'cards') {
    return `
      <section class="ai-site-section ai-site-grid ai-site-grid--2 ai-site-stats-cards">
        ${cards}
      </section>
    `
  }

  return `
    <section class="ai-site-section ai-site-stats-strip">
      ${cards}
    </section>
  `
}

function renderProcessBlock(block: AiSelectedBlock): string {
  const stepClass =
    block.variant === 'timeline'
      ? 'ai-site-steps ai-site-steps--timeline'
      : block.variant === 'checklist'
        ? 'ai-site-steps ai-site-steps--checklist'
        : 'ai-site-steps'

  return `
    <section${getSectionIdAttribute(block)} class="ai-site-section ai-site-panel">
      <div class="ai-site-section__header">
        <span class="ai-site-tag">流程</span>
        <h2>${escapeHtml(block.title)}</h2>
        <p>${escapeHtml(block.body)}</p>
      </div>
      <div class="${stepClass}">
        ${block.items.map((item, index) => `
          <article class="ai-site-step">
            ${renderIndexedMedia(block.itemImages, index, item)}
            ${renderBlockIndexedIcon(block, block.itemIcons, index, 'ai-site-step__icon')}
            <span class="ai-site-step__index">0${index + 1}</span>
            <h3>${escapeHtml(parseDetailedItem(item).title)}</h3>
            <p>${escapeHtml(buildItemBody(block, item, index))}</p>
          </article>
        `).join('\n')}
      </div>
    </section>
  `
}

function renderShowcaseBlock(block: AiSelectedBlock): string {
  if (block.variant === 'editorial-cases') {
    return `
      <section${getSectionIdAttribute(block)} class="ai-site-section ai-site-panel">
        ${renderSectionHeader('案例作品', block.title, block.body)}
        <div class="ai-site-showcase-editorial">
          ${block.items.map((item, index) => `
            <article class="ai-site-card ai-site-showcase-card ai-site-showcase-card--editorial ${index === 0 ? 'ai-site-showcase-card--editorial-featured' : ''}">
              ${renderIndexedMedia(block.itemImages, index, item)}
              <span class="ai-site-card__label">${index === 0 ? '代表案例' : `案例 0${index + 1}`}</span>
              <h3>${escapeHtml(parseDetailedItem(item).title)}</h3>
              <p>${escapeHtml(buildItemBody(block, item, index))}</p>
            </article>
          `).join('\n')}
        </div>
      </section>
    `
  }

  if (block.variant === 'gallery-grid') {
    return `
      <section${getSectionIdAttribute(block)} class="ai-site-section ai-site-panel">
        ${renderSectionHeader('画廊', block.title, block.body)}
        <div class="ai-site-showcase-gallery">
          ${block.items.map((item, index) => `
            <article class="ai-site-showcase-gallery__item ${index === 0 ? 'ai-site-showcase-gallery__item--featured' : ''}">
              ${renderIndexedMedia(block.itemImages, index, item, 'ai-site-item-media ai-site-showcase-gallery__media')}
              <div class="ai-site-showcase-gallery__content">
                <span class="ai-site-card__label">${index === 0 ? '精选画面' : `画面 0${index + 1}`}</span>
                <h3>${escapeHtml(parseDetailedItem(item).title)}</h3>
                <p>${escapeHtml(buildItemBody(block, item, index))}</p>
              </div>
            </article>
          `).join('\n')}
        </div>
      </section>
    `
  }

  if (block.variant === 'spotlight') {
    const [first, ...rest] = block.items
    return `
      <section${getSectionIdAttribute(block)} class="ai-site-section ai-site-showcase-spotlight">
        <article class="ai-site-card ai-site-card--spotlight">
          ${renderIndexedMedia(block.itemImages, 0, first ?? block.title)}
          <span class="ai-site-card__label">案例</span>
          <h3>${escapeHtml(parseDetailedItem(first ?? block.title).title)}</h3>
          <p>${escapeHtml(buildItemBody(block, first ?? block.title, 0))}</p>
        </article>
        <div class="ai-site-showcase-spotlight__side">
          ${rest.map((item, index) => `
            <article class="ai-site-card">
              ${renderIndexedMedia(block.itemImages, index + 1, item)}
              <span class="ai-site-card__label">案例</span>
              <h3>${escapeHtml(parseDetailedItem(item).title)}</h3>
              <p>${escapeHtml(buildItemBody(block, item, index + 1))}</p>
            </article>
          `).join('\n')}
        </div>
      </section>
    `
  }

  const gridClass = block.variant === 'three-column'
    ? 'ai-site-grid ai-site-grid--3'
    : 'ai-site-grid ai-site-grid--2'

  return `
    <section${getSectionIdAttribute(block)} class="ai-site-section ${gridClass}">
      ${block.items.map((item, index) => `
        <article class="ai-site-card ai-site-card--large">
          ${renderIndexedMedia(block.itemImages, index, item)}
          <span class="ai-site-card__label">案例</span>
          <h3>${escapeHtml(parseDetailedItem(item).title)}</h3>
          <p>${escapeHtml(buildItemBody(block, item, index))}</p>
        </article>
      `).join('\n')}
    </section>
  `
}

function renderTestimonialBlock(block: AiSelectedBlock): string {
  if (block.variant === 'editorial-quotes') {
    return `
      <section${getSectionIdAttribute(block)} class="ai-site-section ai-site-panel">
        ${renderSectionHeader('新人证言', block.title, block.body)}
        <div class="ai-site-testimonials-editorial">
          ${block.items.map((item, index) => `
            <article class="ai-site-quote ai-site-quote--editorial ${index === 0 ? 'ai-site-quote--editorial-featured' : ''}">
              ${renderIndexedMedia(block.itemImages, index, item, 'ai-site-item-media ai-site-quote__media')}
              <div>
                <span class="ai-site-card__label">${index === 0 ? '重点评价' : `评价 0${index + 1}`}</span>
                <p>${escapeHtml(stripQuotes(item))}</p>
              </div>
            </article>
          `).join('\n')}
        </div>
      </section>
    `
  }

  if (block.variant === 'trust-reviews') {
    return `
      <section${getSectionIdAttribute(block)} class="ai-site-section ai-site-panel">
        ${renderSectionHeader('客户评价', block.title, block.body)}
        <div class="ai-site-testimonials-trust">
          ${block.items.map((item, index) => `
            <article class="ai-site-quote ai-site-quote--trust">
              <div class="ai-site-quote__head">
                ${renderIndexedMedia(block.itemImages, index, item, 'ai-site-item-media ai-site-quote__media')}
                <span class="ai-site-card__label">客户 0${index + 1}</span>
              </div>
              <p>${escapeHtml(stripQuotes(item))}</p>
            </article>
          `).join('\n')}
        </div>
      </section>
    `
  }

  if (block.variant === 'brand-testimonials') {
    return `
      <section${getSectionIdAttribute(block)} class="ai-site-section ai-site-panel">
        ${renderSectionHeader('口碑评价', block.title, block.body)}
        <div class="ai-site-testimonials-brand">
          ${block.items.map((item, index) => `
            <article class="ai-site-quote ai-site-quote--brand">
              ${renderIndexedMedia(block.itemImages, index, item, 'ai-site-item-media ai-site-quote__media')}
              <span class="ai-site-card__label">评价 0${index + 1}</span>
              <p>${escapeHtml(stripQuotes(item))}</p>
            </article>
          `).join('\n')}
        </div>
      </section>
    `
  }

  if (block.variant === 'spotlight') {
    const [first, ...rest] = block.items
    return `
      <section${getSectionIdAttribute(block)} class="ai-site-section ai-site-panel">
        <div class="ai-site-section__header">
          <span class="ai-site-tag">评价</span>
          <h2>${escapeHtml(block.title)}</h2>
          <p>${escapeHtml(block.body)}</p>
        </div>
        <article class="ai-site-quote ai-site-quote--spotlight">
          ${renderIndexedMedia(block.itemImages, 0, first ?? block.title, 'ai-site-item-media ai-site-quote__media')}
          <span class="ai-site-card__label">评价 01</span>
          <p>${escapeHtml(stripQuotes(first ?? ''))}</p>
        </article>
        <div class="ai-site-grid ai-site-grid--2">
          ${rest.map((item, index) => `
            <article class="ai-site-quote">
              ${renderIndexedMedia(block.itemImages, index + 1, item, 'ai-site-item-media ai-site-quote__media')}
              <span class="ai-site-card__label">评价 0${index + 2}</span>
              <p>${escapeHtml(stripQuotes(item))}</p>
            </article>
          `).join('\n')}
        </div>
      </section>
    `
  }

  return `
    <section${getSectionIdAttribute(block)} class="ai-site-section ai-site-panel">
      <div class="ai-site-section__header">
        <span class="ai-site-tag">评价</span>
        <h2>${escapeHtml(block.title)}</h2>
        <p>${escapeHtml(block.body)}</p>
      </div>
      <div class="ai-site-grid ai-site-grid--3">
        ${block.items.map((item, index) => `
          <article class="ai-site-quote">
            ${renderIndexedMedia(block.itemImages, index, item, 'ai-site-item-media ai-site-quote__media')}
            <span class="ai-site-card__label">评价 0${index + 1}</span>
            <p>${escapeHtml(stripQuotes(item))}</p>
          </article>
        `).join('\n')}
      </div>
    </section>
  `
}

function renderPricingBlock(block: AiSelectedBlock): string {
  const gridClass = block.variant === 'comparison'
    ? 'ai-site-grid ai-site-grid--2 ai-site-pricing-grid ai-site-pricing-grid--comparison'
    : 'ai-site-grid ai-site-grid--3 ai-site-pricing-grid'

  return `
    <section${getSectionIdAttribute(block)} class="ai-site-section ${gridClass}">
      ${block.items.map((item, index) => `
        <article class="ai-site-price-card ${index === 1 && block.variant === 'comparison' ? 'ai-site-price-card--featured' : ''}">
          ${renderIndexedMedia(block.itemImages, index, item, 'ai-site-item-media ai-site-price-card__media')}
          <span class="ai-site-card__label">方案 0${index + 1}</span>
          <h3>${escapeHtml(parseDetailedItem(item).title)}</h3>
          <strong>${escapeHtml(index === 1 && block.variant === 'comparison' ? '推荐方案' : '按需报价')}</strong>
          <p>${escapeHtml(block.body)}</p>
          <a class="ai-site-button ${index === 1 || block.variant !== 'comparison' ? 'ai-site-button--primary' : 'ai-site-button--secondary'}" href="#contact">${escapeHtml(block.primaryAction ?? '咨询方案')}</a>
        </article>
      `).join('\n')}
    </section>
  `
}

function renderFaqBlock(block: AiSelectedBlock): string {
  const listClass =
    block.variant === 'split' ? 'ai-site-faq-list ai-site-faq-list--split' : 'ai-site-faq-list'

  return `
    <section${getSectionIdAttribute(block)} class="ai-site-section ai-site-panel">
      <div class="ai-site-section__header">
        <span class="ai-site-tag">常见问题</span>
        <h2>${escapeHtml(block.title)}</h2>
        <p>${escapeHtml(block.body)}</p>
      </div>
      <div class="${listClass}">
        ${block.items.map((item, index) => `
          <article class="ai-site-faq-item">
            ${renderIndexedMedia(block.itemImages, index, item, 'ai-site-item-media ai-site-faq-item__media')}
            <span class="ai-site-card__label">问题 0${index + 1}</span>
            <h3>${escapeHtml(parseDetailedItem(item).title)}</h3>
            <p>${escapeHtml(block.body)}</p>
          </article>
        `).join('\n')}
      </div>
    </section>
  `
}

function renderTeamBlock(block: AiSelectedBlock): string {
  const gridClass = block.variant === 'row'
    ? 'ai-site-grid ai-site-grid--2 ai-site-team-grid--row'
    : 'ai-site-grid ai-site-grid--3'

  return `
    <section${getSectionIdAttribute(block)} class="ai-site-section ai-site-panel">
      <div class="ai-site-section__header">
        <span class="ai-site-tag">团队</span>
        <h2>${escapeHtml(block.title)}</h2>
        <p>${escapeHtml(block.body)}</p>
      </div>
      <div class="${gridClass}">
        ${block.items.map((item, index) => `
          <article class="ai-site-card ai-site-team-card">
            ${renderIndexedMedia(block.itemImages, index, item)}
            <span class="ai-site-card__label">团队</span>
            <h3>${escapeHtml(parseDetailedItem(item).title)}</h3>
            <span class="ai-site-team-card__role">核心成员 0${index + 1}</span>
            <p>${escapeHtml(block.body)}</p>
          </article>
        `).join('\n')}
      </div>
    </section>
  `
}

function renderContactBlock(block: AiSelectedBlock): string {
  const className =
    block.variant === 'centered'
      ? 'ai-site-section ai-site-contact ai-site-contact--centered'
      : block.variant === 'compact'
        ? 'ai-site-section ai-site-contact ai-site-contact--compact'
        : 'ai-site-section ai-site-contact'
  const contactVisual = renderMedia(
    block.image,
    block.title,
    'ai-site-media ai-site-contact__visual',
  )

  return `
    <section id="contact" class="${className}">
      <div class="ai-site-contact__content">
        ${renderBlockIcon(block, block.icon, 'ai-site-icon-badge')}
        <span class="ai-site-tag">预约咨询</span>
        <h2>${escapeHtml(block.title)}</h2>
        <p>${escapeHtml(block.body)}</p>
      </div>
      <div class="ai-site-contact__aside">
        ${contactVisual}
        <a class="ai-site-button ai-site-button--primary" href="#">${escapeHtml(block.primaryAction ?? '立即联系')}</a>
      </div>
    </section>
  `
}

function renderSiteFooterBlock(block: AiSelectedBlock): string {
  const markVisual = renderMedia(
    block.image,
    block.title,
    'ai-site-item-media ai-site-footer__mark',
  )
  const links = (block.items.length > 0 ? block.items : ['服务条款', '隐私政策', '案例库'])
    .slice(0, 6)
    .map((item) => `<a href="#">${escapeHtml(item)}</a>`)
    .join('\n')
  const action = block.primaryAction
    ? `<div class="ai-site-footer__actions"><a class="ai-site-button ${block.variant === 'contact-footer' ? 'ai-site-button--primary' : 'ai-site-button--secondary'}" href="#contact">${escapeHtml(block.primaryAction)}</a></div>`
    : '<div class="ai-site-footer__actions"></div>'
  const className =
    block.variant === 'simple-bar'
      ? 'ai-site-footer ai-site-footer--simple-bar'
      : block.variant === 'contact-footer'
        ? 'ai-site-footer ai-site-footer--contact-footer'
        : 'ai-site-footer ai-site-footer--info-columns'

  if (block.variant === 'simple-bar') {
    return `
      <section class="${className}">
        <div class="ai-site-footer__inner">
          <div class="ai-site-footer__brand">
            ${markVisual}
            <div class="ai-site-footer__meta">
              <h2 class="ai-site-footer__title">${escapeHtml(block.title)}</h2>
              <p>${escapeHtml(block.body)}</p>
            </div>
          </div>
          <div class="ai-site-footer__links">
            ${links}
          </div>
        </div>
      </section>
    `
  }

  return `
    <section class="${className}">
      <div class="ai-site-footer__inner">
        <div class="ai-site-footer__brand">
          ${markVisual}
          <div class="ai-site-footer__meta">
              <h2 class="ai-site-footer__title">${escapeHtml(block.title)}</h2>
              <p>${escapeHtml(block.body)}</p>
          </div>
        </div>
        <div>
          <div class="ai-site-footer__links">
            ${links}
          </div>
          ${action}
        </div>
      </div>
    </section>
  `
}

function renderDividerSpacerBlock(block: AiSelectedBlock): string {
  const className =
    block.variant === 'space'
      ? 'ai-site-divider ai-site-divider--space'
      : 'ai-site-divider ai-site-divider--line'

  return `
    <section class="${className}">
      <div class="ai-site-divider__inner">
        <span class="ai-site-divider__label">${escapeHtml(block.title || '内容分隔')}</span>
        <div class="ai-site-divider__line"></div>
      </div>
    </section>
  `
}

function shortMetric(value: string): string {
  return value.length > 12 ? value.slice(0, 12) : value
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

export const STARTER_COMPONENTS = buildPageFromBlocks([
  'site-header',
  'hero',
  'feature-grid',
  'stats-strip',
  'process-steps',
  'contact-cta',
  'site-footer',
])

export const EMPTY_COMPONENTS = `
  <main class="ai-site-page">
    <section class="ai-site-panel">
      <div class="ai-site-section__header">
        <span class="ai-site-tag">EMPTY</span>
        <h2>从这里开始搭建</h2>
        <p>从左侧拖入一个区块，或者点击上方 AI 建站，让系统自动选择区块来生成页面。</p>
      </div>
    </section>
  </main>
`
