// The individuals home hero backdrop (Raad 2026-12-12), in the same faint style as the campus on #/universities
// and the company headquarters on #/teams. One recognisable picture: two people face to face, in profile, at the
// edges of the hero, with the conversation travelling between them. Drawn here, no stock images.

// One head in profile facing right, back of the head at x = 0, neck at the bottom (y = 440).
const PROFILE = 'M34 440C38 400 36 366 22 330C-8 262-6 150 46 88C96 28 196 20 248 72C270 96 278 128 274 158C272 168 276 176 282 182C294 206 310 230 318 250C322 260 316 266 304 268C298 270 296 276 300 282C304 288 304 294 298 298C294 302 296 308 300 312C304 320 298 328 290 330C292 344 292 360 280 372C264 386 236 388 214 384C204 404 202 424 204 440'
const EAR = 'M120 214C108 198 112 178 128 178C146 178 152 200 140 216C134 226 136 236 140 242'

function Head({ mirror }) {
  return (
    <svg className={'face-art' + (mirror ? ' mirror' : '')} viewBox="-10 0 340 440" preserveAspectRatio="xMidYMax meet" focusable="false">
      <path d={PROFILE} className="face-fill" />
      <path d={PROFILE} className="face-line" />
      <path d={EAR} className="face-line thin" />
    </svg>
  )
}

const BUBBLES = [
  // the left person's words, rising from their side
  { x: 2, y: 13, k: 1, alt: true, d: 0 },
  { x: 4, y: 27, k: .75, alt: false, d: -2.2 },
  // the right person's answer, rising from theirs
  { x: 88, y: 12, k: 1, alt: false, orange: true, d: -1.1 },
  { x: 91, y: 24, k: .75, alt: true, orange: true, d: -3.3 },
]

export function DeskArt() {
  return (
    <>
      <Head />
      {BUBBLES.map((b, i) => (
        <svg key={i} className={'talk-bubble' + (b.orange ? ' orange' : '')} style={{ left: `${b.x}%`, top: `${b.y}%`, '--k': b.k, animationDelay: `${b.d}s` }} viewBox="-42 -20 84 50" focusable="false">
          {b.alt
            ? <><path d="M-30-18h60a10 10 0 0 1 10 10v20a10 10 0 0 1-10 10h-12v12l-12-12h-36a10 10 0 0 1-10-10v-20a10 10 0 0 1 10-10Z" className="tb-shape" /><path d="M-20-3h40M-20 7h26" className="tb-line" /></>
            : <><path d="M-30-18h60a10 10 0 0 1 10 10v20a10 10 0 0 1-10 10H-6l-12 12v-12h-12a10 10 0 0 1-10-10v-20a10 10 0 0 1 10-10Z" className="tb-shape" /><circle cx="-12" cy="2" r="2.6" className="tb-dot" /><circle cx="0" cy="2" r="2.6" className="tb-dot" /><circle cx="12" cy="2" r="2.6" className="tb-dot" /></>}
        </svg>
      ))}
      <Head mirror />
    </>
  )
}
