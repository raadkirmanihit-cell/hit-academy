import { Md } from './md.jsx'
import { Icon } from './icons.jsx'

// Small visual blocks that replace plain intro paragraphs (Module 2, "Emotions are data").

// Emotion -> what it tells you. Items: { emo, color, means }
export function SignalPairs({ items, title }) {
  return (
    <div className="sigpairs">
      {title && <span className="sigpairs-title">{title}</span>}
      {items.map((it) => (
        <div key={it.emo} className="sigpair" style={{ '--c': it.color || 'var(--orange)' }}>
          <span className="sigpair-emo"><Md text={it.emo} /></span>
          <span className="sigpair-arrow" aria-hidden="true"><Icon.arrowR /></span>
          <span className="sigpair-means"><Md text={it.means} /></span>
        </div>
      ))}
    </div>
  )
}

// A short left-to-right sequence. Items: { title, text, color }
export function FlowRow({ items, caption }) {
  return (
    <figure className="flowrow">
      <ol>
        {items.map((it, i) => (
          <li key={it.title} style={{ '--c': it.color || 'var(--orange)' }}>
            <span className="flowrow-n">{i + 1}</span>
            <strong>{it.title}</strong>
            {it.text && <span className="flowrow-text"><Md text={it.text} /></span>}
          </li>
        ))}
      </ol>
      {caption && <figcaption><Md text={caption} /></figcaption>}
    </figure>
  )
}

// Vague label vs precise label. { vague: { say, result }, precise: { say, result }, caption }
export function VaguePrecise({ vague, precise, caption }) {
  return (
    <figure className="vp">
      <div className="vp-grid">
        <div className="vp-card vp-vague">
          <span className="vp-tag">Vague</span>
          <q>{vague.say}</q>
          <span className="vp-result"><Icon.close width={15} height={15} /> <Md text={vague.result} /></span>
        </div>
        <div className="vp-card vp-precise">
          <span className="vp-tag">Precise</span>
          <q>{precise.say}</q>
          <span className="vp-result"><Icon.check width={15} height={15} /> <Md text={precise.result} /></span>
        </div>
      </div>
      {caption && <figcaption><Md text={caption} /></figcaption>}
    </figure>
  )
}
