// The individuals home hero backdrop (Raad 2026-12-12: "for individuals is there anything we can do?"), in the
// same faint style as the campus on #/universities and the company headquarters on #/teams. One recognisable
// picture: one professional at their desk, on a call, with speech bubbles rising from the conversation.
// It is the learner's own moment, not a feature of the app. Drawn here, no stock images.
const BUBBLES = [[30, 96, .75, true], [10, 300, .6, false], [560, 70, .72, false], [560, 300, .6, true]]

export function DeskArt() {
  return (
    <svg className="desk-art" viewBox="0 0 560 440" preserveAspectRatio="xMidYMax meet" focusable="false">
      <defs>
        <g id="home-bubble">
          <path d="M-30-18h60a10 10 0 0 1 10 10v20a10 10 0 0 1-10 10H-6l-12 12v-12h-12a10 10 0 0 1-10-10v-20a10 10 0 0 1 10-10Z" className="bubble-shape" />
          <circle cx="-12" cy="2" r="2.6" className="bubble-dot" /><circle cx="0" cy="2" r="2.6" className="bubble-dot" /><circle cx="12" cy="2" r="2.6" className="bubble-dot" />
        </g>
        <g id="home-bubble-alt">
          <path d="M-30-18h60a10 10 0 0 1 10 10v20a10 10 0 0 1-10 10h-12v12l-12-12h-36a10 10 0 0 1-10-10v-20a10 10 0 0 1 10-10Z" className="bubble-shape alt" />
          <path d="M-20-3h40M-20 7h26" className="bubble-line" />
        </g>
      </defs>
      <g className="desk-scene">
        <path d="M20 420H540" />
        {/* window behind the desk */}
        <rect x="350" y="70" width="140" height="140" className="desk-thin" />
        <path d="M420 70v140M350 140h140" className="desk-thin" />
        {/* the office chair */}
        <path d="M184 318c-10-34-14-74-10-110 1-8 12-8 14 0" className="desk-thin" />
        <rect x="170" y="318" width="84" height="12" rx="5" />
        <path d="M212 330v46M166 390l46-14 46 14M212 376v18" />
        <circle cx="166" cy="396" r="6" /><circle cx="258" cy="396" r="6" /><circle cx="212" cy="402" r="6" />
        {/* the desk, with a drawer unit */}
        <rect x="268" y="256" width="244" height="9" />
        <path d="M284 265v155M496 265v155" />
        <rect x="430" y="265" width="66" height="74" className="desk-thin" />
        <path d="M444 296h38" className="desk-thin" />
        {/* laptop, open, facing the person */}
        <path d="M318 256h86" />
        <path d="M404 256l12-70" />
        <polygon points="405,250 415,190 424,190 414,250" className="desk-screen" />
        {/* coffee mug with steam */}
        <rect x="456" y="230" width="20" height="26" rx="3" />
        <path d="M476 236c8 0 8 14 0 14" />
        <path d="M462 222c-4-6 4-8 0-14M470 222c-4-6 4-8 0-14" className="desk-thin" />
        {/* the person: seated, leaning in, hands on the keyboard */}
        <circle cx="232" cy="150" r="20" />
        <path d="M224 170l-2 8c-14 4-24 20-28 46-4 28-4 58 0 80 2 10 8 14 16 14h74c4 2 6 6 6 12l2 72-2 8c-2 4 0 6 4 6h28c4 0 4-4 0-6l-14-6-2-82c0-14-8-22-20-22h-50c0-10 2-24 4-36 4-20 6-40 4-56" />
        <path d="M240 170l2 8" />
        <path d="M222 196c4 24 10 44 22 56 4 4 8 6 14 6h66c6 0 8-8 2-10l-14-2h-52c-8-14-12-32-14-48" />
      </g>
      {BUBBLES.map(([x, y, k, alt], i) => (
        <g key={i} className="skyline-bubble">
          <use href={alt ? '#home-bubble-alt' : '#home-bubble'} transform={`translate(${x} ${y}) scale(${k})`} style={{ animationDelay: `${i * -1.3}s` }} />
        </g>
      ))}
    </svg>
  )
}
