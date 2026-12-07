// Build a T3 Code theme that reproduces the Codex desktop "Codex" appearance preset.
// The math mirrors Codex's appearance module (surface/ink/accent/contrast -> tokens).
const fs = require('fs');
const out = process.argv[2];

const BLACK = { r: 0, g: 0, b: 0 }, WHITE = { r: 255, g: 255, b: 255 };
const DEFAULT_CONTRAST = { dark: 60, light: 45 };
const hex = (h) => ({ r: parseInt(h.slice(1, 3), 16), g: parseInt(h.slice(3, 5), 16), b: parseInt(h.slice(5, 7), 16) });
const toHex = (c) => '#' + [c.r, c.g, c.b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const clamp = (x) => Math.min(1, Math.max(0, x));
const mix = (a, b, t) => { t = clamp(t); return { r: Math.round(a.r + (b.r - a.r) * t), g: Math.round(a.g + (b.g - a.g) * t), b: Math.round(a.b + (b.b - a.b) * t) }; };
// rgba(ink, alpha) composited over a background, as the eye sees it
const over = (bg, fg, alpha) => mix(bg, fg, alpha);
const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
function onAccent(c) {
  if (c.b > c.r && c.b > c.g) {
    const t = c.b - Math.min(c.r, c.g), h = ((c.r - c.g) / t + 4) * 60;
    if ((t / c.b >= 0.8 && h >= 205 && h <= 212) || (t / c.b >= 0.6 && h >= 218 && h <= 233 && lum(c) <= 0.21)) return WHITE;
  }
  return lum(c) > 0.179 ? BLACK : WHITE;
}
function normContrast(x, variant) {
  const F = DEFAULT_CONTRAST[variant], L = F / 100, D = x / 100 + ((x - F) / 60) * 0.7;
  return x <= F ? D : L + (D - L) * 2;
}

function codexTokens(theme, variant) {
  const c = normContrast(theme.contrast, variant);
  const S = hex(theme.surface), I = hex(theme.ink), A = hex(theme.accent);
  const surfaceUnder = variant === 'light'
    ? mix(S, I, 0.04 + (theme.contrast - 45) * 0.0012)
    : mix(S, BLACK, 0.16 + (theme.contrast - 60) * 0.0015);
  const editor = variant === 'light' ? mix(S, WHITE, 0.12) : mix(S, I, 0.07);
  const text = theme.textOverride ? hex(theme.textOverride) : I;
  const t = {
    surface: S, surfaceUnder, editor, ink: I, text, accent: A, onAccent: onAccent(A),
    textSecondary: over(S, I, 0.65 + 0.1 * c),
    textTertiary: over(S, I, variant === 'light' ? 0.45 + 0.1 * c : 0.42 + 0.13 * c),
    border: over(S, I, 0.06 + 0.04 * c),
    borderLight: over(S, I, variant === 'light' ? 0.04 + 0.02 * c : 0.03 + 0.02 * c),
    borderHeavy: over(S, I, variant === 'light' ? 0.09 + 0.06 * c : 0.12 + 0.06 * c),
    userMessage: over(S, text, 0.05),
  };
  if (variant === 'light') {
    t.control = mix(S, WHITE, 0.09 + 0.04 * c);
    t.elevated = mix(S, WHITE, 0.16 + 0.12 * c);
    t.elevatedSecondary = mix(S, WHITE, 0.08 + 0.08 * c);
    t.secondaryBtn = over(S, I, 0.04 + 0.02 * c);
    t.secondaryBtnActive = over(S, I, 0.03 + 0.02 * c);
    t.tertiaryHover = over(S, I, 0.08 + 0.04 * c);
    t.tertiaryActive = over(S, I, 0.16 + 0.08 * c);
    t.focus = A;
    t.textAccent = A;
    t.primaryBtn = I; t.primaryBtnText = S; t.primaryBtnHover = over(S, I, 0.85);
    t.accentBg = mix(S, A, 0.11 + 0.04 * c);
  } else {
    const K = mix(A, WHITE, 0.3 + 0.15 * c);
    t.control = mix(S, I, 0.06 + 0.05 * c);
    t.elevated = mix(S, I, 0.08 + 0.08 * c);
    t.elevatedSecondary = mix(S, I, 0.04 + 0.05 * c);
    t.secondaryBtn = over(S, I, 0.04 + 0.02 * c);
    t.secondaryBtnActive = over(S, I, 0.09 + 0.05 * c);
    t.tertiaryHover = over(S, I, 0.05 + 0.03 * c);
    t.tertiaryActive = over(S, I, 0.07 + 0.05 * c);
    t.focus = over(S, K, 0.7 + 0.1 * c);
    t.textAccent = K;
    // Codex dark sends with a light filled circle (ink on surface)
    t.primaryBtn = text; t.primaryBtnText = mix(S, BLACK, 0.45); t.primaryBtnHover = mix(text, WHITE, 0.35);
    t.accentBg = mix(BLACK, A, 0.2 + 0.08 * c);
  }
  t.diffAdded = hex(theme.diffAdded); t.diffRemoved = hex(theme.diffRemoved);
  return t;
}

function t3Colors(t, variant) {
  const dark = variant === 'dark';
  const sb = t.surfaceUnder;
  const H = toHex;
  return {
    canvas: H(t.surface),
    chrome: H(sb),
    toolbar: H(t.surface),
    toolbarForeground: H(t.text),
    toolbarBorder: H(t.borderLight),
    toolbarControl: H(t.surface),
    toolbarControlForeground: H(t.textSecondary),
    toolbarControlHover: H(t.tertiaryHover),
    surface: H(dark ? t.control : t.surface),
    surfaceRaised: H(dark ? t.elevatedSecondary : t.surface),
    surfaceOverlay: H(dark ? t.elevated : t.elevated),
    text: H(t.text),
    textMuted: H(t.textSecondary),
    border: H(t.border),
    input: H(t.borderHeavy),
    focus: H(t.focus),
    accent: H(t.accent),
    accentForeground: H(t.onAccent),
    secondary: H(t.secondaryBtn),
    secondaryForeground: H(t.text),
    muted: H(t.secondaryBtn),
    mutedForeground: H(t.textSecondary),
    placeholder: H(t.textTertiary),
    secondaryLabel: H(t.textSecondary),
    iconMuted: H(t.textTertiary),
    error: H(t.diffRemoved),
    errorForeground: H(dark ? mix(t.diffRemoved, WHITE, 0.25) : mix(t.diffRemoved, BLACK, 0.15)),
    errorSurface: H(mix(t.surface, t.diffRemoved, dark ? 0.14 : 0.08)),
    warning: dark ? '#ff8549' : '#e25507',
    warningForeground: dark ? '#ffa06f' : '#c04805',
    warningSurface: H(mix(t.surface, hex(dark ? '#ff8549' : '#e25507'), dark ? 0.14 : 0.08)),
    update: H(t.accent),
    updateForeground: H(t.textAccent),
    updateSurface: H(t.accentBg),
    accentSurface: H(t.tertiaryHover),
    accentSurfaceForeground: H(t.text),
    messageSurface: H(t.userMessage),
    messageForeground: H(t.text),
    messageAction: H(t.primaryBtn),
    messageActionForeground: H(t.primaryBtnText),
    messageActionHover: H(t.primaryBtnHover),
    codeBackground: H(dark ? mix(t.surface, t.ink, 0.03) : mix(t.surface, t.ink, 0.025)),
    codeForeground: H(t.text),
    searchMatchBackground: dark ? '#8c6c1f' : '#ffde8b',
    searchMatchForeground: dark ? '#f5f5f5' : '#21180a',
    searchMatchActiveBackground: '#eea52b',
    searchMatchActiveForeground: '#21180a',
    sidebar: H(sb),
    sidebarForeground: H(t.text),
    sidebarMutedForeground: H(t.textSecondary),
    sidebarControlSurface: H(over(sb, t.ink, dark ? 0.06 : 0.05)),
    sidebarRowHover: H(over(sb, t.ink, dark ? 0.05 : 0.04)),
    sidebarRowActive: H(over(sb, t.ink, dark ? 0.1 : 0.07)),
    sidebarRowSelected: H(over(sb, t.ink, dark ? 0.08 : 0.06)),
    sidebarBorder: H(sb),
    terminalBackground: H(t.surface),
    terminalForeground: H(t.text),
    terminalCursor: H(t.textAccent),
    terminalSelection: H(t.accentBg),
    terminalScrollbar: H(over(t.surface, t.ink, 0.12)),
    terminalScrollbarHover: H(over(t.surface, t.ink, 0.2)),
  };
}

// Codex preset defaults (identical to the user's Codex config, which only overrides fonts).
const dark = { surface: '#181818', ink: '#ffffff', accent: '#339cff', contrast: 60, diffAdded: '#40c977', diffRemoved: '#fa423e', textOverride: '#dfdfdf' };
const light = { surface: '#ffffff', ink: '#1a1c1f', accent: '#339cff', contrast: 45, diffAdded: '#00a240', diffRemoved: '#ba2623' };

const darkColors = t3Colors(codexTokens(dark, 'dark'), 'dark');
const lightColors = t3Colors(codexTokens(light, 'light'), 'light');

// Layout touches: the conversation is a rounded card floating on the darker under-surface,
// like Codex's main panel; pill-shaped sidebar rows and a rounded composer.
const css = `
[data-slot="sidebar-inner"] { border-right: none !important; }
[data-thread-item] { border-radius: 8px !important; }
[data-slot="composer-host"] { border-radius: 18px !important; border-color: ${'var(--border)'} !important; }
[data-user-message-bubble] { border-radius: 16px !important; }
.chat-markdown-codeblock { border-radius: 10px !important; }
[data-slot="menu-popup"], [data-slot="popover-popup"], [data-slot="dialog-popup"] { border-radius: 12px !important; }
`.trim();

const theme = {
  version: 1,
  name: 'Codex',
  appearance: 'dark',
  colors: darkColors,
  variants: { light: lightColors },
  css,
};
fs.writeFileSync(out, JSON.stringify(theme, null, 2) + '\n');
console.log('wrote', out);
console.log('dark', JSON.stringify(darkColors));
console.log('light', JSON.stringify(lightColors));
