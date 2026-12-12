// The individuals home hero backdrop (Raad 2026-12-12), in the same faint style as the campus on #/universities
// and the company headquarters on #/teams. One recognisable picture: two people talking to each other, large and
// faint in the centre, with the speech bubbles of the conversation floating around them. Drawn here, no stock images.

// Two ball-and-stick people talking to each other (Raad 2026-12-12: "two people just talking to each other"),
// navy on the left, orange on the right, each with an open, gesturing hand and a speech bubble in the gap between them.
function Person({ x, mirror, orange }) {
  const m = mirror ? -1 : 1
  const px = (dx) => x + dx * m
  return (
    <g className={'stick' + (orange ? ' orange' : '')}>
      <circle cx={px(0)} cy="96" r="36" />
      <path d={`M${px(0)} 146V272M${px(0)} 272L${px(-34)} 376M${px(0)} 272L${px(30)} 376`} />
      <path d={`M${px(0)} 176L${px(-36)} 250M${px(0)} 176L${px(52)} 214L${px(86)} 178`} />
      <ellipse cx={px(0)} cy="384" rx="62" ry="7" className="stick-shadow" />
    </g>
  )
}

const DOTS_BUBBLE = 'M-30-18h60a10 10 0 0 1 10 10v20a10 10 0 0 1-10 10H-6l-12 12v-12h-12a10 10 0 0 1-10-10v-20a10 10 0 0 1 10-10Z'
const ALT_BUBBLE = 'M-30-18h60a10 10 0 0 1 10 10v20a10 10 0 0 1-10 10h-12v12l-12-12h-36a10 10 0 0 1-10-10v-20a10 10 0 0 1 10-10Z'

function Talkers() {
  return (
    <svg className="talk-scene" viewBox="0 0 600 400" focusable="false">
      <Person x={170} />
      <Person x={430} mirror orange />
      <g className="scene-bubble"><g transform="translate(268 104) scale(.85)"><path d={ALT_BUBBLE} className="tb-shape" /><path d="M-20-3h40M-20 7h26" className="tb-line" /></g></g>
      <g className="scene-bubble orange" style={{ animationDelay: '-2.4s' }}><g transform="translate(334 150) scale(.85)"><path d={DOTS_BUBBLE} className="tb-shape" /><circle cx="-12" cy="2" r="2.6" className="tb-dot" /><circle cx="0" cy="2" r="2.6" className="tb-dot" /><circle cx="12" cy="2" r="2.6" className="tb-dot" /></g></g>
    </svg>
  )
}

const BUBBLES = [
  { x: 2, y: 13, k: 1, alt: true, d: 0 },
  { x: 4, y: 27, k: .75, alt: false, d: -2.2 },
  { x: 88, y: 12, k: 1, alt: false, orange: true, d: -1.1 },
  { x: 91, y: 24, k: .75, alt: true, orange: true, d: -3.3 },
]

export function DeskArt() {
  return (
    <>
      <Talkers />
      {BUBBLES.map((b, i) => (
        <svg key={i} className={'talk-bubble' + (b.orange ? ' orange' : '')} style={{ left: `${b.x}%`, top: `${b.y}%`, '--k': b.k, animationDelay: `${b.d}s` }} viewBox="-42 -20 84 50" focusable="false">
          {b.alt
            ? <><path d="M-30-18h60a10 10 0 0 1 10 10v20a10 10 0 0 1-10 10h-12v12l-12-12h-36a10 10 0 0 1-10-10v-20a10 10 0 0 1 10-10Z" className="tb-shape" /><path d="M-20-3h40M-20 7h26" className="tb-line" /></>
            : <><path d="M-30-18h60a10 10 0 0 1 10 10v20a10 10 0 0 1-10 10H-6l-12 12v-12h-12a10 10 0 0 1-10-10v-20a10 10 0 0 1 10-10Z" className="tb-shape" /><circle cx="-12" cy="2" r="2.6" className="tb-dot" /><circle cx="0" cy="2" r="2.6" className="tb-dot" /><circle cx="12" cy="2" r="2.6" className="tb-dot" /></>}
        </svg>
      ))}
    </>
  )
}
