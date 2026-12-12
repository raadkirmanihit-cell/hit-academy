// The individuals home hero backdrop (Raad 2026-12-12), in the same faint style as the campus on #/universities
// and the company headquarters on #/teams. One recognisable picture (Raad: "have a handshake gesture"): a large
// handshake across the hero, with the speech bubbles of the conversation floating around it. Drawn here, no stock images.

// A handshake across the whole hero: a navy sleeve from one side, an orange sleeve from the other, meeting
// in the middle. Hands drawn first, sleeves on top so the wrists tuck into the cuffs.
function Handshake() {
  return (
    <svg className="shake-art" viewBox="0 0 1200 340" preserveAspectRatio="xMidYMid meet" focusable="false">
      <g transform="translate(300 20)">
        <path className="sh-hand" d="M462 120C404 124 340 132 292 148C262 158 246 176 252 192C258 206 292 212 330 210C382 208 424 202 462 198Z" />
        <path className="sh-hand" d="M138 118C196 104 262 98 306 100C336 102 352 114 354 130C364 138 366 152 358 160C368 168 366 184 354 188C356 200 344 208 330 206C318 210 300 208 290 202C240 200 190 198 138 196Z" />
        <path className="sh-line" d="M354 130C342 132 330 132 320 130M358 160C346 160 334 158 324 156M354 188C342 188 330 186 320 182" />
        <path className="sh-hand" d="M262 210C244 212 232 204 236 194C240 186 254 184 268 186M300 212C282 214 270 206 274 196C278 188 292 186 306 188" />
        <path className="sh-hand" d="M462 128C414 116 370 100 330 94C302 90 282 94 278 104C276 114 288 120 304 120C336 120 372 126 404 140" />
        <g transform="rotate(-16 150 154)"><rect className="sh-sleeve" x="-440" y="106" width="580" height="96" /><rect className="sh-cuff" x="128" y="100" width="28" height="108" rx="6" /></g>
        <g transform="rotate(16 450 154)"><rect className="sh-sleeve orange" x="460" y="106" width="580" height="96" /><rect className="sh-cuff orange" x="444" y="100" width="28" height="108" rx="6" /></g>
      </g>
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
      <Handshake />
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
