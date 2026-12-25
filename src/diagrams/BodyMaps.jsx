// "Where people feel emotions": our own simplified drawing, based on the bodily maps of
// Nummenmaa, Glerean, Hari & Hietanen (2014, PNAS). Not a copy of their figure: it shows only the
// main regions the study reports for eight emotions on the Module 2 cards (warm = stronger
// sensations, blue = weaker sensations), at three levels of strength.

// Body regions in figure coordinates (each figure is 100 wide, 220 tall).
const R = {
  head: [50, 22, 15, 17],
  face: [50, 26, 11, 9],
  throat: [50, 41, 9, 8],
  chest: [50, 63, 22, 16],
  belly: [50, 92, 18, 13],
  armL: [22, 88, 9, 40], armR: [78, 88, 9, 40],
  handL: [15, 128, 7, 8], handR: [85, 128, 7, 8],
  legL: [40, 162, 10, 46], legR: [60, 162, 10, 46],
}
const arms = (v) => ({ armL: v, armR: v, handL: v, handR: v })
const legs = (v) => ({ legL: v, legR: v })

// Strength per region: 1 strong, 0.6 moderate, 0.35 mild; negative = weaker than usual (blue).
export const BODY_MAPS = [
  { name: 'Anger', r: { head: 1, chest: 1, ...arms(0.9), belly: 0.35 } },
  { name: 'Fear', r: { chest: 1, head: 0.6, belly: 0.35 } },
  { name: 'Anxiety', r: { chest: 1, head: 0.6, belly: 0.35 } },
  { name: 'Disgust', r: { face: 0.6, throat: 1, belly: 0.9 } },
  { name: 'Happiness', r: { head: 1, chest: 1, belly: 0.6, ...arms(0.8), ...legs(0.6) } },
  { name: 'Sadness', r: { face: 0.6, chest: 0.6, ...arms(-0.9), ...legs(-0.9) } },
  { name: 'Shame', r: { face: 0.9, chest: 0.35 } },
  { name: 'Envy', r: { head: 0.6, chest: 0.35 } },
]

// Shapes only (no <g>), so the outline can also serve as a clip path.
function Body() {
  return (
    <>
      <ellipse cx="50" cy="22" rx="13" ry="15" />
      <rect x="44" y="34" width="12" height="10" rx="3" />
      <path d="M30 44 Q50 39 70 44 Q76 46 75 56 L73 112 Q50 120 27 112 L25 56 Q24 46 30 44 Z" />
      <path d="M29 47 Q22 48 21 58 L12 124 Q12 130 18 130 Q21 128 21 124 L31 70 Z" />
      <path d="M71 47 Q78 48 79 58 L88 124 Q88 130 82 130 Q79 128 79 124 L69 70 Z" />
      <path d="M28 108 L49 112 L47 206 Q41 210 35 206 Z" />
      <path d="M72 108 L51 112 L53 206 Q59 210 65 206 Z" />
    </>
  )
}

const byName = Object.fromEntries(BODY_MAPS.map((m) => [m.name, m]))

// One small figure for an emotion card. clip: a unique id for this figure's outline.
export function BodyFigure({ name, clip }) {
  const m = byName[name]
  if (!m) return null
  return (
    <svg className="body-fig" viewBox="4 2 92 212" role="img" aria-label={`Where people report feeling ${name.toLowerCase()} (based on Nummenmaa et al., 2014)`}>
      <defs>
        <radialGradient id={clip + '-w'}><stop offset="0" stopColor="#ffd24a" /><stop offset=".45" stopColor="#f7861b" stopOpacity=".95" /><stop offset="1" stopColor="#e0451c" stopOpacity="0" /></radialGradient>
        <radialGradient id={clip + '-c'}><stop offset="0" stopColor="#2f63d0" /><stop offset=".55" stopColor="#3b6fd6" stopOpacity=".75" /><stop offset="1" stopColor="#3b6fd6" stopOpacity="0" /></radialGradient>
        <clipPath id={clip}><Body /></clipPath>
      </defs>
      <g className="body-fig-fill"><Body /></g>
      <g clipPath={`url(#${clip})`}>
        {Object.entries(m.r).map(([k, v]) => {
          const [cx, cy, rx, ry] = R[k]
          return <ellipse key={k} cx={cx} cy={cy} rx={rx * 1.45} ry={ry * 1.45} style={{ fill: `url(#${clip}${v > 0 ? '-w' : '-c'})`, opacity: Math.abs(v) }} />
        })}
      </g>
      <g className="body-fig-line"><Body /></g>
    </svg>
  )
}

export default function BodyMaps() {
  const COLS = 4, CW = 150, CH = 262
  return (
    <svg viewBox={`0 0 ${COLS * CW} ${2 * CH + 46}`} role="img" aria-label="Eight body outlines showing where people report feeling each emotion. Anger: head, chest, arms and hands. Fear and anxiety: mainly the chest, also the head. Disgust: throat, stomach and mouth. Happiness: the whole body. Sadness: chest and face, with weaker sensations in the arms and legs. Shame: mainly the face. Envy: head and chest, mildly.">
      <defs>
        <radialGradient id="bm-warm"><stop offset="0" stopColor="#ffd24a" /><stop offset=".45" stopColor="#f7861b" stopOpacity=".95" /><stop offset="1" stopColor="#e0451c" stopOpacity="0" /></radialGradient>
        <radialGradient id="bm-cool"><stop offset="0" stopColor="#2f63d0" /><stop offset=".55" stopColor="#3b6fd6" stopOpacity=".75" /><stop offset="1" stopColor="#3b6fd6" stopOpacity="0" /></radialGradient>
        <clipPath id="bm-clip"><Body /></clipPath>
      </defs>
      <rect width={COLS * CW} height={2 * CH + 46} rx="16" style={{ fill: '#f6f7fb' }} />
      {BODY_MAPS.map((m, i) => {
        const x = (i % COLS) * CW + (CW - 100) / 2, y = Math.floor(i / COLS) * CH + 14
        return (
          <g key={m.name} transform={`translate(${x} ${y})`}>
            <g style={{ fill: '#dfe4ee' }}><Body /></g>
            <g clipPath="url(#bm-clip)">
              {Object.entries(m.r).map(([k, v]) => {
                const [cx, cy, rx, ry] = R[k]
                return <ellipse key={k} cx={cx} cy={cy} rx={rx * 1.45} ry={ry * 1.45} style={{ fill: v > 0 ? 'url(#bm-warm)' : 'url(#bm-cool)', opacity: Math.abs(v) }} />
              })}
            </g>
            <g style={{ fill: 'none', stroke: '#9aa6bf', strokeWidth: 1.1 }}><Body /></g>
            <text x="50" y="236" textAnchor="middle" fontSize="15" fontWeight="700" style={{ fill: '#1b2c66' }}>{m.name}</text>
          </g>
        )
      })}
      <g transform={`translate(${COLS * CW / 2} ${2 * CH + 22})`} fontSize="12.5" style={{ fill: '#4a5679' }}>
        <rect x="-232" y="-9" width="34" height="12" rx="6" style={{ fill: 'url(#bm-legend-w)' }} />
        <defs>
          <linearGradient id="bm-legend-w"><stop offset="0" stopColor="#ffd24a" /><stop offset="1" stopColor="#e0451c" /></linearGradient>
          <linearGradient id="bm-legend-c"><stop offset="0" stopColor="#9fb7ea" /><stop offset="1" stopColor="#2f63d0" /></linearGradient>
        </defs>
        <text x="-192" y="1" style={{ fill: '#4a5679' }}>Stronger sensations</text>
        <rect x="-40" y="-9" width="34" height="12" rx="6" style={{ fill: 'url(#bm-legend-c)' }} />
        <text x="0" y="1" style={{ fill: '#4a5679' }}>Weaker than usual</text>
        <text x="132" y="1" style={{ fill: '#4a5679' }}>Grey: little change</text>
      </g>
    </svg>
  )
}
