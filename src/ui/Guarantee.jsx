// The 14-day money-back guarantee badge (Raad 2026-12-12: clear but elegant, like the original box).
// Used in the heroes of the individual, Business and university pages and at checkout. dark: on the navy hero.
// The terms are in src/content/terms.js (section 5); keep this text in step with them.
export function GuaranteeBadge({ dark = false, green = false, text = 'Not happy? Within 14 days, choose "Request a refund" in your account menu and get your money back, no questions asked.' }) {
  return (
    <div className={'guarantee-badge' + (dark ? ' dark' : '') + (green ? ' green' : '')} role="note">
      <span className="gb-icon" aria-hidden="true">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3l7.5 3v5.5c0 4.6-3.2 8.3-7.5 9.5-4.3-1.2-7.5-4.9-7.5-9.5V6L12 3z" /><path d="M8.5 12.2l2.4 2.4 4.6-4.8" /></svg>
      </span>
      <span className="gb-text">
        <span className="gb-kicker">Risk-free</span>
        <strong>14-day money-back guarantee</strong>
        <span>{text}</span>
      </span>
    </div>
  )
}
