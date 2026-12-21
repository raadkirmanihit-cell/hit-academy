import { useState } from 'react'
import { Md } from './md.jsx'
import { BodyFigure } from '../diagrams/BodyMaps.jsx'

// Emotion cards with an "In them / In you" switch (Module 2, "Emotions are data").
// Each item: { name, color, them: { signal, move }, you: { signal, effect, move } }
export default function EmotionCards({ items }) {
  const [side, setSide] = useState('you')
  const you = side === 'you'
  return (
    <div className="emo">
      <div className="emo-switch" role="tablist" aria-label="Whose emotion">
        <button type="button" role="tab" aria-selected={you} className={you ? 'on' : ''} onClick={() => setSide('you')}>
          In you <small>when you feel it</small>
        </button>
        <button type="button" role="tab" aria-selected={!you} className={!you ? 'on' : ''} onClick={() => setSide('them')}>
          In them <small>reading your counterpart</small>
        </button>
      </div>
      <div className="emo-grid">
        {items.map((it) => {
          const d = you ? it.you : it.them
          return (
            <article key={it.name} className="emo-card" style={{ '--c': it.color || 'var(--orange)' }}>
              <BodyFigure name={it.name} clip={'emo-body-' + it.name.toLowerCase()} />
              <h4>{it.name}</h4>
              <div className="emo-row">
                <span className="emo-label">What it usually signals</span>
                <p><Md text={d.signal} /></p>
              </div>
              {you && (
                <div className="emo-row">
                  <span className="emo-label">What it does to you</span>
                  <p><Md text={d.effect} /></p>
                </div>
              )}
              <div className="emo-row emo-move">
                <span className="emo-label">{you ? 'What to do' : 'Your move'}</span>
                <p><Md text={d.move} /></p>
              </div>
            </article>
          )
        })}
      </div>
      <p className="emo-legend">
        <span><i className="w" /> Stronger sensations</span>
        <span><i className="c" /> Weaker than usual</span>
        <span>Body figures: where people report feeling each emotion, our own drawing based on Nummenmaa et al. (2014)</span>
      </p>
    </div>
  )
}
