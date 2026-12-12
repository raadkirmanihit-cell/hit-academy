// The individuals home hero backdrop (Raad 2026-12-12), in the same faint style as the campus on #/universities
// and the company headquarters on #/teams. Speech bubbles of the conversation floating
// around the hero (Raad kept these; the centre pictures tried on 2026-12-12 were dropped). Drawn here, no stock images.

const BUBBLES = [
  { x: 2, y: 13, k: 1, alt: true, d: 0 },
  { x: 4, y: 27, k: .75, alt: false, d: -2.2 },
  { x: 88, y: 12, k: 1, alt: false, orange: true, d: -1.1 },
  { x: 91, y: 24, k: .75, alt: true, orange: true, d: -3.3 },
]

export function DeskArt() {
  return (
    <>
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
