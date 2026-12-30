// The frog skin: its colours, the pond behind the chat, and the "Froooging" bubble.
import type { ThemeSetArgs, ThemeStyle } from 'claude-code'

import { makeColors } from './make-colors.js'

const C = {
  bg: '#06201A', surface: '#0B2B22', surface2: '#11382B', ink: '#F3FCE9', mute: '#A9C7B4',
  lime: '#A3E635', teal: '#2DD4BF', good: '#4ADE80', warn: '#FDE047', bad: '#FF7A7A', dark: '#0B2A1E',
} as const

const { theme: colors, problems } = makeColors({
  label: 'Frog',
  only: 'dark',
  dark: {
    roles: { accent: C.lime, danger: C.bad, success: C.good, warning: C.warn, pro: C.teal },
    gray: {
      anchors: {
        'surface-0': C.bg, 'surface-1': C.surface, 'surface-2': C.surface2,
        'text-primary': C.ink, 'text-secondary': C.mute, 'text-muted': C.mute,
      },
    },
  },
})

/** What stops the app painting the skin at all, or undefined. */
export const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))

export const LOOK: ThemeSetArgs = {
  colors,
  overrideColorScheme: 'dark',
  backdrop: { scene: 'frog', glass: { blur: 0, tint: C.bg, opacity: 0.15 } },
}

// The guest's border is lime and Claude's is teal, so viewers can tell who's talking. No sizes for the words: window.ps1 has already zoomed them.
const box = (borderColor: `#${string}`, backgroundColor: `#${string}`) =>
  ({ color: C.ink, backgroundColor, borderColor, borderWidth: 3, radius: 18, paddingX: 14, paddingY: 6, shadow: { blur: 12, color: '#68DD7A59' } }) as const
export const STYLE: ThemeStyle = {
  UserMessage: box(C.lime, C.surface2),
  // A little see-through. Much thinner, and the app may find the words too hard to read and drop the style.
  AssistantMessage: box(C.teal, `${C.bg}8C`),
}

const BLINK = `.blink{transform-box:fill-box;transform-origin:50% 50%;animation:blink 4.7s infinite}
@keyframes blink{0%,94%,100%{transform:scaleY(1)}97%{transform:scaleY(.1)}}`
const STILL = '@media (prefers-reduced-motion:reduce){*{animation:none!important}}'

const eye = (x: number) =>
  `<circle cx="${x}" cy="-99" r="20" fill="#84CC16"/><circle cx="${x}" cy="-100" r="15" fill="#F7FEE7"/><g class="blink"><ellipse cx="${x}" cy="-100" rx="7.5" ry="10" fill="${C.dark}"/><circle cx="${x - 2.5}" cy="-104" r="2.8" fill="#FFFFFF"/></g>`
const HEAD = `<ellipse cy="-71" rx="55" ry="31" fill="#84CC16"/>${eye(-31)}${eye(31)}
<path d="M-30 -66Q0 -45 30 -66" fill="none" stroke="${C.dark}" stroke-width="4.5" stroke-linecap="round"/><ellipse cx="-41" cy="-66" rx="7" ry="4.5" fill="#FB7185" opacity=".55"/><ellipse cx="41" cy="-66" rx="7" ry="4.5" fill="#FB7185" opacity=".55"/>`
// 0,0 is the floor under him.
const FROG = `<ellipse cx="-50" cy="-17" rx="24" ry="17" fill="#4D7C0F" transform="rotate(-14 -50 -17)"/><ellipse cx="50" cy="-17" rx="24" ry="17" fill="#4D7C0F" transform="rotate(14 50 -17)"/>
<ellipse cy="-37" rx="48" ry="37" fill="#84CC16"/><ellipse cy="-27" rx="31" ry="24" fill="#ECFCCB"/>
<path d="M-34 0q-9-9-2-14q8 2 10 8q3-8 11-6q3 8-3 12zM34 0q9-9 2-14q-8 2-10 8q-3-8-11-6q-3 8 3 12z" fill="#65A30D"/>${HEAD}`

const pad = (x: number, y: number, r: number) =>
  `<g transform="translate(${x} ${y})"><ellipse cy="5" rx="${r}" ry="${r * 0.24}" fill="#04231A"/><ellipse rx="${r}" ry="${r * 0.24}" fill="#15803D"/><ellipse cy="-1" rx="${r * 0.86}" ry="${r * 0.18}" fill="#16A34A"/></g>`
const reed = (x: number, h: number) =>
  `<path d="M${x} 220V${220 - h}" stroke="#166534" stroke-width="5"/><rect x="${x - 6}" y="${190 - h}" width="12" height="36" rx="6" fill="#92400E"/>`
const FLIES = [[6, 22, 0], [93, 16, 1.1], [97, 46, 2.3], [3, 58, 0.6], [88, 71, 1.8], [12, 84, 2.9]] as const
const line = (y: number, height: number, opacity: number) => `<rect y="${y}" width="100%" height="${height}" fill="url(#line)" opacity="${opacity}"/>`

/** The pond behind the chat. No viewBox: it takes the window's own size, and the corners are pinned, so nothing is cropped. */
export const POND = `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%"><style>${BLINK}
.fly{animation:glow 5s ease-in-out infinite}@keyframes glow{0%,100%{opacity:.25}50%{opacity:.9}}${STILL}</style><defs>
<radialGradient id="one" cx="0" cy="0" r="0.75"><stop offset="0" stop-color="${C.lime}" stop-opacity="0.30"/><stop offset="1" stop-color="${C.lime}" stop-opacity="0"/></radialGradient>
<radialGradient id="two" cx="1" cy="1" r="0.75"><stop offset="0" stop-color="${C.teal}" stop-opacity="0.32"/><stop offset="1" stop-color="${C.teal}" stop-opacity="0"/></radialGradient>
<linearGradient id="line"><stop offset="0" stop-color="#BEF264"/><stop offset="1" stop-color="#14B8A6"/></linearGradient></defs>
<rect width="100%" height="100%" fill="${C.bg}"/><rect width="100%" height="100%" fill="url(#one)"/><rect width="100%" height="100%" fill="url(#two)"/>
${FLIES.map(([x, y, wait]) => `<g class="fly" opacity=".6" style="animation-delay:-${wait}s"><circle cx="${x}%" cy="${y}%" r="9" fill="#FDE047" opacity=".22"/><circle cx="${x}%" cy="${y}%" r="2.6" fill="#FEF9C3"/></g>`).join('')}
<svg width="100%" height="220" y="100%" overflow="visible"><g transform="translate(0 -220)"><svg width="200" height="220" viewBox="0 0 200 220">${reed(22, 120)}${reed(46, 84)}${pad(84, 200, 62)}</svg>
<svg width="100%" height="220" viewBox="0 0 200 220" preserveAspectRatio="xMaxYMax meet">${reed(184, 128)}${pad(118, 196, 78)}<g transform="translate(118 194) scale(.8)">${FROG}</g></svg></g></svg>
${line(40, 15, 0.12)}${line(43, 9, 0.25)}${line(46, 3, 1)}</svg>`

/** "Froooging", with eyes for its three Os, and three typing dots. As tall as a one-line message. */
export const FROOOGING_SIZE = { width: 232, height: 62 } as const
const word = (x: number, length: number, text: string) =>
  `<text x="${x}" y="38" textLength="${length}" font-family="Figtree, 'Segoe UI', system-ui, sans-serif" font-size="20" font-weight="600" fill="${C.ink}">${text}</text>`
export const FROOOGING = `<svg xmlns="http://www.w3.org/2000/svg" width="232" height="62" viewBox="0 0 232 62"><style>${BLINK}
.dot{animation:type 1.2s ease-in-out infinite}@keyframes type{0%,60%,100%{transform:translateY(0px);opacity:.45}30%{transform:translateY(-7px);opacity:1}}${STILL}</style>
<defs><linearGradient id="edge"><stop offset="0" stop-color="${C.lime}"/><stop offset="1" stop-color="${C.teal}"/></linearGradient></defs>
<rect x="1.5" y="9.5" width="229" height="43" rx="21.5" fill="${C.bg}"/><rect x="1.5" y="9.5" width="229" height="43" rx="21.5" fill="url(#edge)" fill-opacity="0.18" stroke="url(#edge)" stroke-width="3"/>
<g transform="translate(31 61) scale(.36)">${HEAD}</g>${word(58, 19, 'Fr')}
${[0, 1, 2].map(n => `<circle cx="${85 + n * 14}" cy="32.5" r="6.3" fill="#F7FEE7" stroke="#84CC16" stroke-width="1.6"/><g class="blink" style="animation-delay:${n * 0.12}s"><ellipse cx="${86 + n * 14}" cy="32.5" rx="2.8" ry="3.8" fill="${C.dark}"/></g>`).join('')}${word(122, 41, 'ging')}
${[0, 1, 2].map(n => `<circle class="dot" cx="${179 + n * 17}" cy="33.5" r="5" fill="${n === 1 ? C.lime : C.teal}" style="animation-delay:${n * 0.18}s"/>`).join('')}</svg>`
