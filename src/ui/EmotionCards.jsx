import { useState } from 'react'
import { Md } from './md.jsx'
import { BodyFigure } from '../diagrams/BodyMaps.jsx'

// Emotion cards with an "In them / In you" switch (Module 2, "Emotions are data").
// Each item: { name, color, them: { signal, notice, move }, you: { signal, effect, move } }
export default function EmotionCards({ items, side: fixed }) {
  const [picked, setSide] = useState('you')
  const side = fixed || picked
  const you = side === 'you'
  return (
    <div className="emo">
      {!fixed && <div className="emo-switch" role="tablist" aria-label="Whose emotion">
        <button type="button" role="tab" aria-selected={you} className={you ? 'on' : ''} onClick={() => setSide('you')}>
          In you <small>when you feel it</small>
        </button>
        <button type="button" role="tab" aria-selected={!you} className={!you ? 'on' : ''} onClick={() => setSide('them')}>
          In them <small>reading your counterpart</small>
        </button>
      </div>}
      {!you && <p className="emo-note">These are clues, not proof: people show emotions differently. Check your read with a label, for example "It sounds like the timing worries you?"</p>}
      <div className={'emo-grid' + (you ? '' : ' emo-them')}>
        {items.map((it) => {
          const d = you ? it.you : it.them
          return (
            <article key={it.name} className="emo-card" style={{ '--c': it.color || 'var(--orange)' }}>
              {!you && it.img && <img className="emo-img" src={it.img} alt={it.imgAlt || ''} loading="lazy" width="960" height="640" />}
              <div className="emo-in">
              <h4>{it.name}</h4>
              {you && (
                <div className="emo-fig">
                  <BodyFigure name={it.name} clip={'emo-body-' + it.name.toLowerCase()} />
                  {d.body && <span className="emo-fig-text">{d.body}</span>}
                </div>
              )}
              <div className="emo-row">
                <span className="emo-label">What it usually signals</span>
                <p><Md text={d.signal} /></p>
              </div>
              {!you && d.notice && (
                <div className="emo-row">
                  <span className="emo-label">What you might notice</span>
                  <p><Md text={d.notice} /></p>
                </div>
              )}
              {you && (
                <div className="emo-row">
                  <span className="emo-label">What it does to you</span>
                  <p><Md text={d.effect} /></p>
                </div>
              )}
              <div className="emo-row emo-move">
                <span className="emo-label">{you ? 'What to do' : 'Your move'}</span>
                {you && d.steps ? (
                  <ol className="emo-steps">
                    <li><b>Name it</b><span><Md text={d.steps.name} /></span></li>
                    <li><b>Ask yourself</b><span><Md text={d.steps.ask} /></span></li>
                    <li><b>Then act</b><span><Md text={d.steps.act} /></span></li>
                  </ol>
                ) : !you && d.check ? (
                  <ol className="emo-steps">
                    <li><b>Check your read</b><span><Md text={d.check} /> Then listen to the answer.</span></li>
                    <li><b>Then act</b><span><Md text={d.move} /></span></li>
                  </ol>
                ) : <p><Md text={d.move} /></p>}
              </div>
              </div>
            </article>
          )
        })}
      </div>
      {you ? (
        <p className="emo-legend">
          <span><i className="w" /> Stronger sensations</span>
          <span><i className="c" /> Weaker than usual</span>
          <span>Body figures: where people report feeling each emotion, our own drawing based on Nummenmaa et al. (2014)</span>
        </p>
      ) : (
        <p className="emo-legend"><span>Photos: illustrative AI images of fictional people</span></p>
      )}
    </div>
  )
}
