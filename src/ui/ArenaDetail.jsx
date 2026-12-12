import { SKILLS } from '../coach/scoring.js'

// What the Arena does, with an example scorecard (Raad 2026-12-12). Used on the home syllabus and on the Business and
// university pages. Every claim here is checked against the Arena code: voice measurements run on computers only
// (canMeasureVoice in src/coach/voice.js), and the debrief fields come from FEEDBACK_PROMPT in src/coach/prompts.js.

// One-word names for the five Arena skills, shown on the sales pages only (Raad 2026-12-12). The app's report keeps
// the full names, shown here in small italics.
const SKILL_WORDS = { empathy: 'Composure', questions: 'Curiosity', interests: 'Creativity', leverage: 'Leverage', closing: 'Closing' }
// Illustrative ratings for the example scorecard: overall (average - 1) x 25 = 70.
const SAMPLE_SCORES = [4, 4, 3, 4, 4]

export function ArenaDetail({ levels = ['Beginner', 'Intermediate', 'Advanced'], intro, finish }) {
  return (
    <>
    <p className="arena-lede">{intro || 'Step into a real negotiation with an AI counterpart who has a character, hidden facts and goals of their own.'} Type or speak your replies, and they answer back out loud. {finish || <>Pass one role-play at each level ({levels.join(', ')}) to complete the course and earn your certificate of completion.</>}</p>
    <div className="arena-cols">
      <div>
        <h5>Your counterpart</h5>
        <ul>
          <li>Stays in character and answers back in real time, by voice or text</li>
          <li>Hides limits and facts you have to uncover with good questions</li>
          <li>Uses real pressure tactics: extreme first offers, false deadlines, flinches, silence, "take it or leave it", guilt and threats</li>
          <li>Reacts to how you handle them: calm, curious replies open them up</li>
        </ul>
      </div>
      <div>
        <h5>Your score</h5>
        <p className="small muted arena-note">An overall score out of 100 and five skills, each rated with quotes of your own words as evidence.</p>
        <div className="scorecard" role="img" aria-label="Example scorecard: overall 70 out of 100, with a rating for each of the five skills">
          <div className="sc-overall"><span className="sc-kicker">Example</span><span className="sc-num">70</span><span className="sc-bar"><span style={{ width: '70%' }} /></span></div>
          {SKILLS.map((k, n) => (
            <div className="sc-row" key={k.id}>
              <span className="sc-name"><strong>{SKILL_WORDS[k.id]}</strong><em>{k.name}</em></span>
              <span className="sc-pips" aria-hidden="true">{[1, 2, 3, 4, 5].map((d) => <i key={d} className={d <= SAMPLE_SCORES[n] ? 'on' : ''} />)}</span>
            </div>
          ))}
        </div>
      </div>
      <div>
        <h5>How you sounded</h5>
        <p className="small muted arena-note">Speak on a computer and you also get a separate Delivery rating from 1 to 5:</p>
        <ul>
          <li>Pace, in words per minute</li>
          <li>Pauses: strategic, or hesitant</li>
          <li>Sentence endings: rising, which can sound like asking permission, or falling and firm</li>
          <li>Filler words like "um" and "uh", and hedges like "just", "maybe" and "sort of"</li>
        </ul>
      </div>
    </div>
    <p className="arena-debrief"><strong>Then a full debrief:</strong> the tactics they used and how well you handled each one, your strengths, up to three exact sentences to try next time, and the lessons worth reviewing.</p>
    </>
  )
}
