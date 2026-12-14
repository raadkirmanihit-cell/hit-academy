// "How to get the most from HIT Mentor": a short user guide shown inside the HIT Mentor window.
// Plain words for people who have never taken the course. Keep it in step with what HIT Mentor
// really does (src/coach/prompts.js, CoachPanel.jsx). British English, no dashes as punctuation.
import { useApp } from '../App.jsx'
import { COACH_PRICE, COACH_MONTHLY } from './plan.jsx'

const STEPS = [
  ['Tell your story', 'What happened, who is involved and what you want to come out of it. Typed or spoken.'],
  ['Answer a few questions', 'HIT Mentor asks up to two at a time. Tap an answer or use your own words.'],
  ['Get your plan', 'A reading of the situation, a step-by-step plan, the exact words to say and answers to their pushback.'],
  ['Make it fit, then spar', 'Tell it what does not fit, then rehearse: HIT Mentor plays the other person, as tough as you choose, and debriefs you. Take a one-page prep sheet into the meeting.'],
]

const PLAN = [
  ['How I read this', 'A short card: the people, the problem, the setting, and where to start.'],
  ["What's really going on", 'The situation in plain words, and the pattern behind it.'],
  ['Translation', 'When the other side said something that needs reading: what it may mean, and what they may need. These are readings to check, not facts.'],
  ['Your game plan', 'Numbered steps for your situation, with a test question to check the reading in the real conversation.'],
  ['What to say', 'Ready-to-use lines, each with a note on how to say it: tone, pace and where to pause.'],
  ['If they push back', 'Their most likely replies, and calm answers that end with a question.'],
  ['Basics', 'The standard steps that still matter, on one line.'],
  ['Lessons behind this plan', 'Links to the course lessons that build the skill behind your plan.'],
]

const TIPS = [
  ['Give the real details', 'Who the other person is to you, what has already happened, any numbers and dates. A few honest sentences beat a perfect summary.'],
  ['Say what a good result looks like', 'A number, a decision, a relationship you want to keep. HIT Mentor plans for your aim, so it will ask if you leave it out.'],
  ['Quote people word for word', '"Fine, do what you want" tells HIT Mentor much more than "he was annoyed".'],
  ['Be honest about your side too', 'If you are nervous, angry or tempted to give in, say so. That often decides where the plan starts.'],
  ['Answer both questions in one go', 'Short or vague answers lead to more questions. One full answer saves you messages and gets you to your plan sooner.'],
  ['Push back on the plan', 'Tap "Not quite" or "They\'d react differently", or say "that line doesn\'t sound like me". You always get one complete, updated plan.'],
  ['Spar before the real thing', 'Tap Rehearse it now. Check who you\'ll face, pick how tough they play and the moment to practise (the opening, their pushback, the close or one moment of your own). Speak out loud if you can, end when you like, and get a debrief: how ready you are on five skills, the line to say instead, and one moment to practise again.'],
  ['Come back afterwards', 'Open the same chat and tell HIT Mentor how it went. It helps you with the next step.'],
]

const EXAMPLES = [
  ['I need to negotiate my salary.', 'I have my annual review with my manager on Friday. I took over two team members\' work this year and cut supplier costs by 8 per cent. I want a 10 per cent rise and would accept no less than 6. Last year she said "the budget is tight".'],
  ['My colleague is difficult.', 'A colleague in my team keeps changing my slides before client meetings without telling me. When I raised it, he said "I\'m just trying to help". I want us to agree who owns what, without a falling out.'],
]

// The company edition's first example is a budget cut instead of a salary review.
const COMPANY_FIRST = ['I need to agree a budget cut with my director.', 'My director wants to cut my team\'s budget by 15 per cent next year. We won two new clients this year and the team already works overtime. I want to keep at least 95 per cent of the budget, or get the work reduced to match. Last time he said "every department has to share the pain".']

export function CoachGuide({ onStart }) {
  const { edition } = useApp() || {}
  const examples = edition === 'company' ? [COMPANY_FIRST, ...EXAMPLES.slice(1)] : EXAMPLES
  return (
    <article className="coach-guide">
      <header>
        <span className="eyebrow">User guide</span>
        <h4>How to get the most from HIT Mentor</h4>
        <p className="small muted">HIT Mentor is your sparring partner for real negotiations and conflicts at work. It works like a good mentor: it listens first, asks what matters and gives you a plan you can use. Then it plays the other side, so you can practise before the real conversation. You don't need to have taken the course.</p>
      </header>

      <section>
        <h5>How a chat works</h5>
        <ol className="coach-guide-steps">
          {STEPS.map(([t, d]) => <li key={t}><strong>{t}</strong><span>{d}</span></li>)}
        </ol>
      </section>

      <section>
        <h5>Good first messages</h5>
        <p className="small muted">The more HIT Mentor knows, the fewer questions it needs to ask and the better your plan fits.</p>
        {examples.map(([weak, strong]) => (
          <div key={weak} className="coach-guide-ex">
            <p><span className="coach-guide-tag weak">Too thin</span>{weak}</p>
            <p><span className="coach-guide-tag strong">Much better</span>{strong}</p>
          </div>
        ))}
      </section>

      <section>
        <h5>Eight tips for better plans</h5>
        <ul className="coach-guide-list">
          {TIPS.map(([t, d]) => <li key={t}><strong>{t}.</strong> {d}</li>)}
        </ul>
      </section>

      <details>
        <summary>What is in your plan</summary>
        <dl className="coach-guide-dl">
          {PLAN.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}
        </dl>
        <p className="small">Words in <span className="coach-guide-chip">orange chips</span> are named techniques from the course. Tap one for a short explanation, your own line for your situation and a quick exercise. Opening a chip is free.</p>
        <p className="small">Under each plan, HIT Mentor says in plain words how sure it is and what would sharpen the plan. Then <strong>Next step</strong> lets you rehearse, make your prep sheet or ask something else.</p>
      </details>

      <details>
        <summary>Using your voice</summary>
        <ul className="coach-guide-list">
          <li>Tap the microphone to speak instead of typing. Your words appear in the box first, written down word for word (um and hmm included), so you can correct them before you send. The first time, a short microphone test checks that your words will come through clearly; you can run it again any time from "Test your microphone first" under the box.</li>
          <li>Turn the voice on to hear HIT Mentor's replies, choose a male or female voice and the speed. In a rehearsal, the voice plays the other side.</li>
          <li>Hands-free (the switch under the box) works like a phone call: HIT Mentor's reply is read aloud, questions included, then the microphone opens by itself and your message is sent after a 2-second pause. Tap Send now to send sooner, or tap the microphone to stop hands-free (anything you said stays in the box, unsent). Each spoken message counts as one HIT Mentor message, like a typed one.</li>
          <li>Rehearsing out loud is the closest thing to the real conversation. When you speak, the debrief also rates your delivery: pace, pauses and filler words.</li>
        </ul>
      </details>

      <details>
        <summary>Salary and job offers</summary>
        <ul className="coach-guide-list">
          <li><strong>Your numbers, your decision.</strong> HIT Mentor helps with the structure and the strategy. It asks what figures you want and builds the plan around them, but the figures are always yours to decide.</li>
          <li><strong>Expect more questions.</strong> It asks about the currency (and gross or net, per year or per month), how you feel about an offer, how you think the other side sees you, and whether you have other applications running.</li>
          <li><strong>Flexible or final?</strong> Before you counter an offer, HIT Mentor helps you find out whether the figure has room to move or is their final number. Pushing on a clear final offer can cost you the offer.</li>
          <li><strong>The whole package.</strong> Base salary is one part. Think about a 13th month salary, annual bonus, signing bonus, holiday, time off, home office, a company car, pension, training budget, an earlier pay review and your start date.</li>
          <li><strong>Two or three proposals.</strong> Instead of one number, HIT Mentor helps you offer two or three packages of similar value to you, so they choose between your options rather than cutting one figure down.</li>
          <li><strong>Build your case from the interviews.</strong> Note what you learn in every round: gaps in their team, targets, changes, how big the role really is. These make your strongest reasons. HIT Mentor helps you turn them into a written counter-proposal, together with the market range you found.</li>
          <li><strong>Keep another option open.</strong> Send at least one other application before your interviews start. It keeps you calmer and lets you say truthfully that you are considering another role.</li>
          <li><strong>Tell it what happened.</strong> When they reply with a figure, share it and how you feel about it. HIT Mentor asks a question or two, then gives you the next move.</li>
        </ul>
      </details>

      <details>
        <summary>In a hurry?</summary>
        <p className="small">Tap <strong>Skip the questions</strong> and HIT Mentor gives you advice straight away with what it knows, and tells you what it assumed. The plan will be less specific, so add a detail afterwards if something is off. For a quick question like "What is a BATNA?", just ask: you get a direct answer.</p>
      </details>

      <details>
        <summary>Messages and your plan</summary>
        <ul className="coach-guide-list">
          <li>Each message you send uses one HIT Mentor message. So does each turn in a rehearsal, the debrief, a new prep sheet, and the "Who you're facing" card when HIT Mentor drafts it (it is free when it comes from your prep sheet or an earlier rehearsal).</li>
          <li>Every account can try HIT Mentor with a few free messages. With the subscription (€{COACH_PRICE} a month, cancel any time) you get up to {COACH_MONTHLY} messages a month.</li>
          <li>To make them go further, put several details in one message and answer both questions together.</li>
          <li>Long chats keep working. Once a chat gets very long, HIT Mentor works from a shortened version of the oldest messages and keeps going.</li>
          <li>If a reply is cut off, the message is given back and your question goes back into the box, so you can send it again.</li>
          <li>Role-plays in the Arena are separate and use Arena tokens, not HIT Mentor messages.</li>
        </ul>
      </details>

      <details>
        <summary>Your privacy</summary>
        <ul className="coach-guide-list">
          <li>Your chats are saved to your account so you can come back to them. Delete any chat under <strong>Chats</strong>.</li>
          <li>To keep a copy, use the buttons under a chat: <strong>Copy chat</strong>, <strong>Download</strong> (a text file) or <strong>Save as PDF or print</strong>. They are free and use no HIT Mentor messages. The copy stays on your device.</li>
          <li>Nobody at Human Interactions Translated reads your chats.</li>
          <li>HIT Mentor remembers the outline of your recent chats and what you add under <strong>About you</strong>, so you don't have to repeat yourself. You can change About you at any time.</li>
          <li>When you rate a plan with a thumb, an AI writes a short, anonymous note on how HIT Mentor did (no names, companies or numbers). Only that note is kept, to improve HIT Mentor. Your chat is not.</li>
          <li>Changing names is fine. "My manager" or "Client A" works just as well.</li>
        </ul>
      </details>

      <details>
        <summary>What HIT Mentor is not</summary>
        <p className="small">HIT Mentor gives educational guidance based on the course. It is not legal, financial or psychological advice, and it does not replace a lawyer, HR or a doctor. It never helps with lying or manipulation. If you or someone else is in danger, contact your local emergency services.</p>
      </details>

      {onStart && <button type="button" className="btn btn-primary btn-sm coach-guide-start" onClick={onStart}>Start a chat</button>}
    </article>
  )
}
