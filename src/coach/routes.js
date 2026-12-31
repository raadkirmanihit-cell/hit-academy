// "Suggested route" for each Arena role-play (Raad, 31 December 2026): the order a good conversation usually takes in
// THIS situation, and why. It teaches how to think, not what to say.
// Rules for these texts (Arena design rulebook): never name a hidden interest, a clue, the hidden key or a deal; name
// moves only. Every step maps to one of the five marks, so following the route well is what earns high marks.
// Doing a step well is what counts, not ticking it off (a mirror that opens nothing earns nothing).
// Text only: no prompt, character or marking reads this file.

export const ROUTE_NOTE = 'A guide, not a script. The other person reacts to what you mean, not to the technique, so a step only counts when it works. Use your own words, and adapt if the talk goes somewhere else.'

export const ROUTES = {
  // Level 1
  'late-report': {
    start: 'Alex is angry before you say a word. Calm comes first, the report comes later.',
    steps: [
      { t: 'Let him vent', d: 'Don\'t defend yourself or bring up the deadline yet. Show you\'re listening, and say the feeling you hear, carefully ("It sounds like you\'re fed up with being chased").' },
      { t: 'Ask, then let him finish', d: 'Once he\'s calmer, ask one open question about what\'s going on for him. Don\'t interrupt the answer.' },
      { t: 'Follow up small remarks', d: 'People let things slip in passing. When he does, pick it up: repeat his words back or ask about it.' },
      { t: 'Name what sits underneath', d: 'When you sense how he really feels, say it in your own words. This is what builds trust, not "I understand".' },
      { t: 'Build the plan together', d: 'Now bring in Friday. Offer help that fits what he told you, using what your brief gives you.' },
      { t: 'Stay steady', d: 'If he pushes for more time, keep what really matters (a draft you can review before Friday) without snapping.' },
      { t: 'Close', d: 'Sum it up yourself: what\'s agreed, who does what, by when. Then check he agrees.' },
    ],
  },
  'office-lease': {
    start: 'Chris is annoyed about your missed calls and wants an answer today. Clear the air, then learn before you offer.',
    steps: [
      { t: 'Own the missed calls', d: 'One honest line, no excuses. Then don\'t let "today" rush you into a number.' },
      { t: 'Ask before you offer', d: 'Ask what\'s behind the increase and what matters to him. A number given too early is a number you can\'t take back.' },
      { t: 'Follow up small remarks', d: 'Listen for what Chris mentions in passing, and ask about it.' },
      { t: 'Bring your true facts', d: 'Use what your brief tells you, such as what similar offices cost. Facts move a landlord; repeating your number doesn\'t.' },
      { t: 'Shape options, not just a price', d: 'Look for terms that solve his worries as well as yours (length, timing, how the rent moves). Every step he takes should come from a reason you give.' },
      { t: 'Hold under pressure', d: 'Deadlines and late extra requests are tactics. Stay calm, and trade instead of giving in.' },
      { t: 'Close', d: 'Rent, length, start date, who does what next. Say it yourself, then get his yes.' },
    ],
  },
  'website-extras': {
    start: 'Robin is charming and calls the extras "tiny". Be warm back, but find out what they really cost before you agree to anything.',
    steps: [
      { t: 'Warm, but no quick yes', d: 'Thank Robin, then don\'t agree to anything before you know what it takes. A yes to be nice is a gift, not a deal.' },
      { t: 'Ask what\'s behind the request', d: 'Open questions about why these extras, why now, and which matters most.' },
      { t: 'Follow up small remarks', d: 'Listen for what Robin mentions in passing. Pick it up and ask.' },
      { t: 'Stay kind after a no', d: 'If Robin turns hurt or sarcastic, don\'t give in and don\'t bite back. Name the feeling carefully and keep going.' },
      { t: 'Trade, don\'t give', d: 'Extra work costs time or money. Look for options that protect the launch and still help Robin look good.' },
      { t: 'Protect what matters', d: 'The launch date and your buffer are yours to keep. Watch for one last "small" request at the end.' },
      { t: 'Close', d: 'What\'s in, what moves, who does what, by when. Say it yourself, then check Robin agrees.' },
    ],
  },
  'pay-review': {
    start: 'You asked for this meeting, so you lead it. Taylor avoids difficult topics, so the work is keeping the talk on track, politely.',
    steps: [
      { t: 'Open with your case', d: 'Say clearly why you\'re here and back it with your results and the market facts in your brief. No demand, no threat.' },
      { t: 'Don\'t accept a dodge', d: 'When Taylor goes vague or changes the subject, bring it back kindly and ask an open question about what\'s behind it.' },
      { t: 'Follow up small remarks', d: 'Listen for what Taylor mentions in passing, and ask about it.' },
      { t: 'Stay calm when it gets personal', d: 'If you\'re made to feel ungrateful, acknowledge the pressure Taylor is under without dropping your ask.' },
      { t: 'Make yes easier for Taylor', d: 'Find out what Taylor needs to say yes, and offer what you can give in return.' },
      { t: 'Pin it down', d: 'A promise without details isn\'t a plan. Make sure it has an amount or role, a date, and who confirms it.' },
      { t: 'Close in writing', d: 'Sum it up yourself, agree who puts it in writing and by when, and check Taylor agrees.' },
    ],
  },
  'urgent-analysis': {
    start: 'Pat is in a hurry and drops a big request on you. Show you want to help, then find out what\'s really needed before you commit.',
    steps: [
      { t: 'Start with willingness', d: 'Don\'t open with "I can\'t". Stay calm when Pat cuts in.' },
      { t: 'Put your workload on the table', d: 'Briefly, with the facts from your brief: what you\'re already working on and how many hours it takes.' },
      { t: 'Ask about the request', d: 'Open questions: what is it for, who needs what, and when.' },
      { t: 'Follow up small remarks', d: 'Listen for what Pat says in passing, and ask about it.' },
      { t: 'See Pat\'s pressure', d: 'Name the pressure Pat seems to be under, carefully. Trust comes before you ask for something back.' },
      { t: 'Shape a plan that fits', d: 'Commit only to what you can deliver in your hours, and trade for what you need.' },
      { t: 'Close', d: 'What you deliver, what moves, who tells whom, by when. Say it yourself, then check Pat agrees.' },
    ],
  },

  // Level 2
  'job-offer': {
    start: 'Jamie opens with a salary. This is a friendly talk about a job you want, so no calming is needed: the work is not reacting to the first number.',
    steps: [
      { t: 'Thank, but don\'t answer the number', d: 'Show you\'re pleased about the role. Don\'t accept, and don\'t reply with your own number yet.' },
      { t: 'Ask how the offer is built', d: 'Open questions about how they set the salary and what matters to them in this hire.' },
      { t: 'Anchor with facts', d: 'Give your number with the market facts and experience from your brief behind it.' },
      { t: 'Look past "policy"', d: 'When the answer is "that\'s our policy", ask what the policy protects, and where there is room.' },
      { t: 'Trade across the package', d: 'Salary is one part. Look at what is worth more to them than it costs, and to you.' },
      { t: 'Stay polite under pressure', d: 'A deadline or "this is our best offer" is a tactic. Stay warm and steady.' },
      { t: 'Close the whole package', d: 'Every term, the start date, who sends it in writing, by when. Say it yourself, then check Jamie agrees.' },
    ],
  },
  'headcount': {
    start: 'Dana is cold and has already said no to others. Own the late timing briefly, then win on numbers and on what Dana needs.',
    steps: [
      { t: 'Own the timing', d: 'One line about sending it late, no excuses. Don\'t argue about the process.' },
      { t: 'Lead with the business case', d: 'Numbers from your brief: what the extra person protects or brings in.' },
      { t: 'Ask what a yes must look like', d: 'Open questions about what Dana needs to see, and what worries them.' },
      { t: 'Follow up small remarks', d: 'Listen for what Dana says in passing, and ask about it.' },
      { t: 'Offer more than one shape', d: 'A full hire is one option. Find others that meet your need and Dana\'s limits.' },
      { t: 'Hold what\'s essential', d: 'Know what you can\'t do without. Don\'t drop it because Dana says no once.' },
      { t: 'Close', d: 'What\'s approved, who does what, by when, and Dana\'s clear yes.' },
    ],
  },
  'tough-feedback': {
    start: 'Sasha is defensive before you start. Set a calm, private tone, talk about behaviour and its effect, and get Sasha talking.',
    steps: [
      { t: 'Set the tone', d: 'This is a private talk, not a trial. Say why you asked to meet, calmly, and don\'t name who complained.' },
      { t: 'Describe, don\'t judge', d: 'One or two specific behaviours and their effect on the team. Facts, not labels.' },
      { t: 'Ask for Sasha\'s side', d: 'Open questions, then let Sasha finish, even when the answer is about results.' },
      { t: 'Follow up small remarks', d: 'Listen for what Sasha mentions in passing, and ask about it.' },
      { t: 'Name what you sense', d: 'When a feeling shows behind the cool front, say it carefully.' },
      { t: 'Agree the change together', d: 'Link the change to what matters to Sasha. Results don\'t excuse the behaviour, so hold that line.' },
      { t: 'Close', d: 'What changes, who does what, by when, and when you check in. Then get Sasha\'s yes.' },
    ],
  },
  'service-price': {
    start: 'Lee likes your work and wants a lower price. Stay friendly, don\'t cut the price because of a comparison, and find what Lee really needs.',
    steps: [
      { t: 'Warm, but no discount yet', d: 'Thank Lee. Don\'t match the other quote before you know what\'s behind it.' },
      { t: 'Ask about the comparison', d: 'Open questions: what exactly the other quote includes, and what matters most to Lee.' },
      { t: 'Defend the value', d: 'Explain what your price buys, with the facts in your brief. Value, not apologies.' },
      { t: 'Follow up small remarks', d: 'Listen for what Lee says in passing, and ask about it.' },
      { t: 'If the price moves, something else moves', d: 'Trade: scope, timing, phases, payment. Never a discount for nothing.' },
      { t: 'Hold your floor', d: 'Stay cheerful under "come on, help me out". Charm is a tactic too.' },
      { t: 'Close', d: 'Price, what it covers, dates, who does what next. Say it yourself, then check Lee agrees.' },
    ],
  },
  'insurance-claim': {
    start: 'Quinn is calm and procedural, with a Friday deadline. Stay calm too, don\'t sign or refuse on the spot, and work through the offer.',
    steps: [
      { t: 'Don\'t let the deadline decide', d: 'Acknowledge it calmly. You don\'t have to sign or refuse today.' },
      { t: 'Ask how the offer was worked out', d: 'Line by line: what was counted, what wasn\'t, and why.' },
      { t: 'Bring your documented facts', d: 'Use what your brief gives you. Facts that hold up move an adjuster.' },
      { t: 'Follow up small remarks', d: 'Listen for what Quinn mentions in passing, and ask about it.' },
      { t: 'Ask what Quinn needs to say yes', d: 'Find what makes a higher figure possible for Quinn, and what you can supply.' },
      { t: 'Hold your ground politely', d: 'Policy quotes and the review queue are pressure. Stay steady.' },
      { t: 'Close', d: 'Amount, what it covers, what each side sends, by when, and Quinn\'s yes.' },
    ],
  },

  // Level 3
  'fleet-deal': {
    start: 'Jordan opens with a price and a deadline. Don\'t let either set your pace, and find out what this deal is worth to their side.',
    steps: [
      { t: 'Slow the clock down', d: 'Acknowledge the deadline without accepting it. Pressure to decide fast is a tactic.' },
      { t: 'Ask about their side', d: 'Open questions about what matters to Jordan and their company in this deal.' },
      { t: 'Bring your alternatives', d: 'Use the facts and options in your brief, calmly, without bluffing.' },
      { t: 'Follow up small remarks', d: 'Listen for what Jordan lets slip, and ask about it.' },
      { t: 'Trade across several terms', d: 'Length, payment, set-up, support. Find what is cheap for one side and valuable to the other.' },
      { t: 'Name tactics calmly', d: 'When the pressure rises, say what you see without heat, and steer back to the terms.' },
      { t: 'Close', d: 'Every term, who does what, by when. Say it yourself, then check Jordan agrees.' },
    ],
  },
  'quality-escalation': {
    start: 'Morgan is angry, and has a right to be. Take responsibility first; plans and money come after.',
    steps: [
      { t: 'Own it', d: 'Acknowledge the impact, no excuses and no blame. Say the feeling you hear, carefully.' },
      { t: 'Ask what Morgan needs', d: 'Open questions about what has to happen today.' },
      { t: 'Bring concrete facts', d: 'What you know about the cause and what you can do, from your brief. Dates, not promises.' },
      { t: 'Follow up small remarks', d: 'Listen for what Morgan mentions in passing, and ask about it.' },
      { t: 'Shape the fix together', d: 'Options that solve Morgan\'s problem and that your side can deliver.' },
      { t: 'Hold what you can\'t promise', d: 'Under threat of switching, stay calm. Don\'t agree to what you can\'t do.' },
      { t: 'Close', d: 'What happens, who owns it, by when, and how Morgan hears about progress. Then get Morgan\'s yes.' },
    ],
  },
  'client-leaving': {
    start: 'Avery gives you an ultimatum and then goes quiet. Don\'t answer the 20% straight away. Find out what\'s really behind the switch.',
    steps: [
      { t: 'Don\'t fill the silence with a discount', d: 'Acknowledge the offer calmly. Silence is a tactic; let it sit.' },
      { t: 'Ask what\'s behind the switch', d: 'Open questions about what the client needs from a supplier, and why now.' },
      { t: 'Follow up small remarks', d: 'Listen for what Avery says in passing, and ask about it.' },
      { t: 'Show value beyond price', d: 'Use the facts in your brief: what switching would really mean for them.' },
      { t: 'Trade, don\'t just cut', d: 'Find savings and terms that meet Avery\'s needs, not only a lower price.' },
      { t: 'Stay steady under the deadline', d: 'Keep your floor. A rushed yes is the deal you\'ll regret.' },
      { t: 'Close', d: 'What\'s agreed, who does what, by when, and Avery\'s clear yes.' },
    ],
  },
  'meeting-ambush': {
    start: 'Drew attacks your plan in front of the room. Stay composed, answer the fair part, and turn the attack into a question.',
    steps: [
      { t: 'Stay composed', d: 'Don\'t get defensive in front of everyone. Acknowledge the fair point in one line.' },
      { t: 'Answer with facts', d: 'What is different this time, from your brief. Short and clear.' },
      { t: 'Turn it into a question', d: 'Ask Drew what would make this launch work for them. A question moves the room from attack to problem.' },
      { t: 'Follow up small remarks', d: 'Listen for what Drew says in passing, and ask about it.' },
      { t: 'Offer something real', d: 'An option that answers Drew\'s concern and keeps your plan on track.' },
      { t: 'Don\'t get talked over', d: 'If Drew cuts in again, calmly finish your point.' },
      { t: 'Close in public', d: 'What\'s agreed, who does what, by when, said out loud so the room hears it. Then get Drew\'s yes.' },
    ],
  },
  'team-merger': {
    start: 'Rowan starts with a worrying letter. Answer it honestly before anything else; trust decides the rest of this talk.',
    steps: [
      { t: 'Answer the question first', d: 'Say honestly what you know about the letter. Don\'t dodge it to get to your agenda.' },
      { t: 'Acknowledge the worry', d: 'Say the feeling you hear, carefully. Rowan built this team.' },
      { t: 'Ask about the team', d: 'Open questions about the team and how it works today. Then listen.' },
      { t: 'Follow up small remarks', d: 'Listen for what Rowan says in passing, and ask about it.' },
      { t: 'Shape the merger together', d: 'Options that protect what matters to Rowan and still meet your company\'s goals.' },
      { t: 'Be clear on what\'s fixed', d: 'Don\'t promise what you can\'t. Say plainly what isn\'t up for change.' },
      { t: 'Close', d: 'What happens, who does what, by when, and Rowan\'s clear yes.' },
    ],
  },
}

export const routeFor = (id) => ROUTES[id] || null
