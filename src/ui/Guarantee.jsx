// The 14-day money-back guarantee badge (Raad 2026-12-12: bigger and more eye-catching).
// Used in the heroes of the individual, Business and university pages. dark: on the navy hero.
// The terms are in src/content/terms.js (section 5); keep this text in step with them.
export function GuaranteeBadge({ dark = false, text = 'Not happy? Email us within 14 days and get a full refund, no questions asked.' }) {
  return (
    <div className={'guarantee-badge' + (dark ? ' dark' : '')} role="note" aria-label="14-day money-back guarantee">
      <span className="gb-seal" aria-hidden="true">
        <svg viewBox="0 0 100 100" width="84" height="84">
          <defs><path id="gb-arc" d="M50 50 m-37 0 a37 37 0 1 1 74 0 a37 37 0 1 1 -74 0" /></defs>
          <circle cx="50" cy="50" r="48" className="gb-ring" />
          <circle cx="50" cy="50" r="30" className="gb-core" />
          <g className="gb-spin"><text className="gb-arc-text"><textPath href="#gb-arc" startOffset="0">MONEY-BACK · GUARANTEE · MONEY-BACK · GUARANTEE ·</textPath></text></g>
          <text x="50" y="50" className="gb-num" textAnchor="middle">14</text>
          <text x="50" y="64" className="gb-days" textAnchor="middle">DAYS</text>
        </svg>
      </span>
      <span className="gb-text">
        <strong>14-day money-back guarantee</strong>
        <span>{text}</span>
      </span>
    </div>
  )
}
