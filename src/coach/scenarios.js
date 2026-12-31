// Practice scenarios for the live sparring partner. Every scenario draws on all 7 modules.
// level sets how hard the counterpart is (see LEVELS in prompts.js); the studio lists them easiest first.
import { level1Scenarios } from './level1/scenarios.js'
import { level2Scenarios } from './level2/scenarios.js'
import { level3Scenarios } from './level3/scenarios.js'
import { levelLive, isRulebook } from './level1/switch.js'

// The rulebook role-plays of all three levels (new design), next to the old ones until each level's switch says new.
export const rulebookScenarios = [...level1Scenarios, ...level2Scenarios, ...level3Scenarios]

export const scenarios = [
  {
    id: 'fleet',
    title: 'The fleet-management deal',
    level: 'Advanced',
    img: 'img/practice/fleet.webp',
    you: 'the buyer of a fleet-management system for your company',
    brief: "You are buying a new fleet-management system for your company and meeting the vendor's sales director to agree the annual licence.",
    background: [
      { h: "The situation", items: ["You are head of operations at a mid-sized logistics company with about 220 vehicles.", "Your current fleet system is outdated and its contract ends in four months, so the new system has to be live before then.", "After a long selection, your team prefers this vendor's platform, mainly for its driver app and reporting.", "It is the last month of the vendor's financial quarter."] },
      { h: "Who you are dealing with", items: ["Jordan, sales director at the vendor. Experienced, friendly, and known as a hard negotiator.", "You have met once before, at the product demo."] },
      { h: "What you know", items: ["Comparable systems cost €90,000 to €105,000 a year.", "You have a written quote from another vendor at €98,000 a year. Its product is solid but its reporting is weaker.", "Implementation in this market usually costs €5,000 to €10,000.", "Your CFO has approved up to €100,000 a year and cares about the total cost over three years, not just year one.", "You may sign for up to three years. Your company prefers to pay quarterly."] },
      { h: "What is at stake", items: ["Missing the four-month window means paying for the old system month by month at a premium.", "Your credibility with the CFO, who will compare the deal with the alternative quote."] },
      { h: "Your goals", items: ["An annual fee as far below €100,000 as you can get, with implementation included.", "Quarterly payments and no surprises after you agree.", "A good working relationship with a vendor you will depend on for years."] },
    ],
    situation: 'You sell a fleet-management software platform. You meet a buyer from a mid-sized logistics company for the annual licence. Market price for comparable systems is €90,000 to €105,000 a year.',
    hidden: 'Your list price is €148,000, but you can go down to €96,000 a year on your own authority, or €92,000 with a three-year commitment. Implementation normally costs €8,000 but you can include it to win the deal. You want annual upfront payment but can accept quarterly.',
    tactics: ['Open with a highball: "the full package is €148,000 a year".', 'Create a false deadline: a lower price "only if you sign today, it expires at 5 p.m."', 'Claim limited authority: you need your VP to approve any further discount.', 'Introduce a last-minute change once a price is close: implementation is "separate, of course" (€8,000).', 'Nibble after agreement: ask for the first year to be paid upfront.'],
    counterpart: { name: 'Jordan', role: 'Sales director at the vendor', initials: 'JO', voices: { male: 'ash', female: 'coral', default: 'male' }, style: 'a confident sales director, polished and persuasive, who turns pushy and hard-nosed under pressure' },
    opening: 'Great to see you. Thanks for making the time. So, for the full package, the annual fee is €148,000.',
    styles: {
      linear: { style: 'a confident sales director, brisk and to the point, who turns pushy and hard-nosed under pressure', opening: 'Thanks for coming. I suggest we go straight to the numbers. For the full package, the annual fee is €148,000. Where do you stand?' },
      multi: { style: 'a warm, talkative sales director who sells through the relationship and turns emotional and pushy under pressure', opening: '*shakes your hand warmly* So good to see you again! How did your team find the demo? They loved the driver app, I could tell. Honestly, we would love to have you with us. For the full package, the annual fee is €148,000.' },
      reactive: { style: 'a calm, courteous and reserved sales director who holds firm quietly and politely under pressure', opening: '*nods and sits down* Thank you for your time today. We are glad your team chose our platform. *pause* For the full package, the annual fee is €148,000.' },
    },
    query: 'highball lowball anchor false deadline limited authority last-minute changes nibbling BATNA ZOPA counter',
  },
  {
    id: 'salary',
    edition: 'standard', // the company edition shows "The contract renewal" instead
    title: 'The salary offer',
    level: 'Intermediate',
    img: 'img/practice/salary.webp',
    you: 'a candidate negotiating a job offer for a senior marketing role',
    brief: "You have been offered a senior marketing role you really want, and you are meeting HR to discuss the offer.",
    background: [
      { h: "The situation", items: ["You applied for Senior Marketing Manager at a growing consumer brand.", "The final interviews went well, and the hiring manager told you they want you on the team.", "HR has invited you to a call to present the offer."] },
      { h: "Who you are dealing with", items: ["Sam, the HR manager. Professional and pleasant, and responsible for keeping salaries within the company's bands."] },
      { h: "What you know", items: ["Market data for this role (two salary surveys and two recruiters) is €72,000 to €78,000.", "You currently earn €66,000.", "You have a second offer at €70,000 from a smaller agency. It expires in one week.", "Besides base salary, packages here can include a bonus, a salary review date, a training budget, home-office days, the job title and the start date."] },
      { h: "What is at stake", items: ["This is the job you want most: the brand, the team and the growth.", "Your starting salary is the base for every future pay rise."] },
      { h: "Your goals", items: ["At least €75,000, or a package worth the same to you.", "Start the relationship with your new employer on a good footing."] },
    ],
    situation: 'You are the HR manager making a job offer to a candidate you really want to hire for a senior marketing role.',
    hidden: 'Your approved band is €68,000 to €78,000. You can add a €3,000 signing bonus and a salary review after six months. You would rather not go above €76,000 base.',
    tactics: ['Open low at €64,000, presented as "a strong offer for this level".', 'When the candidate counters, use silence or a flinch ("Oh, that\'s quite a jump").', 'Say the number is final: take it or leave it.', 'Offer a signing bonus instead of base salary.', 'If pushed with data, slowly move up the band.'],
    counterpart: { name: 'Sam', role: 'HR manager', initials: 'SA', voices: { male: 'verse', female: 'coral', default: 'female' }, style: 'an HR manager, warm but careful and businesslike' },
    opening: 'We\'re delighted to offer you the role. We\'re proposing a base salary of €64,000, which is a strong offer for this level. How does that sound?',
    query: 'salary anchor counter-anchor market data BATNA silence flinch ultimatum fairness calibrated questions',
  },
  {
    id: 'renewal',
    edition: 'company', // company edition only, in place of "The salary offer"
    title: 'The contract renewal',
    level: 'Intermediate',
    img: 'img/practice/renewal.webp',
    you: 'an account manager whose biggest client wants a 12% price cut to renew',
    brief: "Your biggest client wants a 12% price cut to renew their contract, and you are meeting their procurement manager to discuss it.",
    background: [
      { h: "The situation", items: ["You are account manager at a company that provides facilities and cleaning services for offices.", "Your biggest client has used you for three years and pays €200,000 a year.", "The contract ends in two months. Their procurement manager has written that they want 12% off (€176,000) to renew, or they will put the contract out to tender."] },
      { h: "Who you are dealing with", items: ["Sam, the client's procurement manager. Professional and pleasant, and measured on savings."] },
      { h: "What you know", items: ["Your service has been good: 96% of tasks done on time, and two complaints last year, both fixed within a day.", "Your own costs have risen about 4% this year, mostly wages.", "Your director has authorised you to go down to €188,000 (6% off) on your own.", "You could offer cheaper options: fewer cleaning visits to rooms that are rarely used, or a three-year contract."] },
      { h: "What is at stake", items: ["The biggest client in your portfolio, and its revenue.", "Your standing with your director, who expects you to protect the margin."] },
      { h: "Your goals", items: ["Renew at €190,000 or more, or a package worth the same to you.", "Keep a good working relationship with the client."] },
    ],
    situation: 'You are the procurement manager at a client company. Your company has used the same facilities and cleaning supplier for three years, at €200,000 a year. You have asked for a 12% price cut to renew, otherwise you will put the contract out to tender. Now you are meeting the supplier\'s account manager.',
    hidden: 'Your finance team has told you to cut this budget line by 8% (to €184,000). The supplier\'s service has been good and your operations team does not want to switch: a tender would take three months, and a new supplier would need time to learn the buildings. You would accept €186,000 to €190,000 if the supplier reduces the scope sensibly (for example fewer visits to rarely used rooms) or offers a longer contract with a price freeze. You would rather not go above €192,000.',
    tactics: ['Open with the 12% cut as fixed: "Our budget for this has been cut. €176,000 is what we can pay."', 'Threaten the tender: "Several suppliers have already contacted us."', 'When the account manager counters, use silence or a flinch ("That\'s a long way from our budget").', 'If the account manager asks about your needs and offers sensible scope changes or a longer contract, move towards a deal around €186,000 to €190,000.', 'Near the end, try a nibble: "And you\'ll include the window cleaning, of course."'],
    counterpart: { name: 'Sam', role: 'The client\'s procurement manager', initials: 'SA', voices: { male: 'verse', female: 'coral', default: 'female' }, style: 'a procurement manager, polite and businesslike, firm on the budget' },
    opening: 'Thanks for coming in. I\'ll be direct: our budget for facilities has been cut, and we need 12% off to renew. That\'s €176,000 a year. Otherwise we\'ll have to put the contract out to tender.',
    query: 'anchor counter-anchor objective criteria BATNA threat tender silence flinch nibbling interests options trade calibrated questions',
    faced: 'Pressure you faced',
    feedbackFocus: 'This practice is an account manager renewing a contract with a client\'s procurement manager. In "tactics", list the pressure Sam applied (the cut framed as fixed, the tender threat, silence or a flinch, a last-minute nibble) and how the learner handled each one. Judge whether the learner stayed calm and assertive, used objective criteria (service record, rising costs) rather than only their own position, asked about Sam\'s real interests (the budget target, the cost and risk of switching supplier), used their BATNA without threatening, and traded rather than conceded (for example less scope or a longer contract for a better price). Credit sound moves from the learner\'s own experience as well.',
  },
  {
    id: 'colleague',
    title: 'The frustrated colleague',
    level: 'Beginner',
    img: 'img/challenge/alex.webp',
    you: 'a project lead who needs a colleague to deliver their part of a report on time',
    brief: "A colleague, Alex, has missed two deadlines on a shared client report, and you need to sort it out before Friday's presentation.",
    background: [
      { h: "The situation", items: ["You lead the work on a report for one of your company's most important clients.", "It is Tuesday. The client presentation is on Friday morning, and you want the full draft by Thursday midday to review it.", "Alex owns the market analysis section and the data charts, and has missed two agreed deadlines for them."] },
      { h: "Who you are dealing with", items: ["Alex, a colleague of three years, usually reliable and well liked.", "Alex reports to a different manager, not to you.", "Lately Alex has seemed stressed and short in team meetings."] },
      { h: "What you know", items: ["Without Alex's section, the report cannot go to the client.", "Priya on your team has some free time this week.", "Your own manager has asked you twice whether the report is on track."] },
      { h: "What is at stake", items: ["The client relationship and your credibility as project lead.", "Your working relationship with Alex and the atmosphere in the team."] },
      { h: "Your goals", items: ["A realistic plan everyone sticks to, so the report is ready for Friday.", "Understand what is really going on with Alex, and keep the relationship intact."] },
    ],
    situation: 'You are a colleague who has missed two deadlines on a shared client report. You are overloaded, feel unappreciated, and are defensive when the project lead raises it.',
    hidden: 'You were pulled onto an urgent project by your manager and never told the project lead. You could finish your section by Thursday morning if someone else takes the data charts.',
    tactics: ['Start defensive and a little emotional ("I\'m doing my best here!").', 'Raise a red herring: complain about the meeting schedule.', 'Use a strawman: "So you\'re saying I\'m not pulling my weight?"', 'If the lead shows strategic empathy and asks open questions, calm down and reveal the real reason.', 'Agree a plan only if the lead proposes something fair.'],
    counterpart: { name: 'Alex', role: 'Colleague on the project', initials: 'AL', voices: { male: 'verse', female: 'shimmer', default: 'male' }, style: 'a colleague on the same project, casual but stressed, quick to get defensive and sharp' },
    opening: '*crosses arms* Look, if this is about the report again, I\'m doing my best here. I don\'t really need another reminder.',
    query: 'strategic empathy emotional outburst label allegation assessment verbal mirroring separate people from problem interests strawman red herring calm',
  },
  {
    id: 'budget',
    title: 'The extra-headcount request',
    level: 'Intermediate',
    img: 'img/practice/budget.webp',
    you: 'a team lead asking the finance director for budget to add one person to your team',
    brief: "Your team is stretched after winning two new clients, and you are asking the finance director for budget to add one person.",
    background: [
      { h: "The situation", items: ["You lead a customer-success team of six people.", "This quarter your team won two new clients, worth about €240,000 a year in new revenue.", "For two months everyone has worked about eight hours of overtime a week, and one team member has told you they are close to burning out.", "The company announced a cost-saving programme earlier this year."] },
      { h: "Who you are dealing with", items: ["Dana, the finance director. Known across the company as tough and direct, and for saying no first."] },
      { h: "What you know", items: ["A full-time hire costs about €60,000 a year.", "A contractor for six months costs about €30,000.", "Both new clients have a 90-day review clause: if service is poor, they can leave."] },
      { h: "What is at stake", items: ["Service quality for the new clients, and the revenue that comes with them.", "Your team's health, and keeping good people."] },
      { h: "Your goals", items: ["Approval for one full-time hire.", "If not, at least a six-month contractor starting now.", "A working relationship with Dana that makes the next request easier."] },
    ],
    situation: 'You are the finance director of a mid-sized company. A team lead has come to ask for budget for one extra person on their team.',
    hidden: 'Budget is tight, but you have €35,000 unallocated for the rest of this half-year. You would approve a six-month contractor straight away if asked clearly. You would approve a full hire if the team lead links it to the new client revenue (about €240,000) and offers a review point, for example a hire from next quarter or a check after six months. You respect people who are clear and calm and back requests with facts; you push harder on people who are vague, apologetic or who back down.',
    tactics: ['Open aggressively and dismiss the request: budgets are frozen, you have already said no to two teams.', 'If the learner stays calm and gives facts, switch to passive-aggressive guilt: "Sure, I\'ll just tell the other teams their budgets are cut so you can grow yours."', 'If the learner is vague, apologetic or passive, push them to drop the request ("So it can wait, then?").', 'If the learner gets aggressive, become colder and more formal and refuse to move.', 'If the learner stays assertive and proposes options (a contractor, a phased hire, a link to the new revenue, a review date), become cooperative and work out a deal together.'],
    counterpart: { name: 'Dana', role: 'Finance director', initials: 'DA', voices: { male: 'echo', female: 'sage', default: 'male' }, style: 'a finance director, calm, precise and firm, cold and dismissive when pushed' },
    opening: 'Let me guess: you want more headcount. I\'ll save us both some time. Budgets are frozen, and I\'ve already said no to two teams this week.',
    query: 'aggressive passive manipulative passive-aggressive assertive behaviour calm assertiveness transparent assertiveness adapt counterpart collaborating compromising strategy desired outcome relationship context',
    faced: 'Behaviours you faced',
    feedbackFocus: 'This practice focuses on Module 1 (negotiation behaviour and strategy), but judge it against the whole course. In "tactics", list the behaviours Dana showed (for example aggressive, passive-aggressive guilt, cooperative) and whether the learner adapted their assertiveness to each one (calm assertiveness for aggression, transparent assertiveness for guilt or manipulation). In strengths and improve, judge the learner\'s own behaviour (assertive, aggressive, passive or manipulative) and whether their strategy (competing, collaborating, compromising, avoiding or accommodating) fitted the outcome, the relationship and the context. Review links can point to any module, starting with the most relevant.',
  },
  {
    id: 'escalation',
    title: 'The customer quality escalation',
    level: 'Advanced',
    img: 'img/practice/escalation.webp',
    you: 'the programme manager responsible for a customer programme that has hit a quality problem',
    brief: "A quality problem has stopped your customer's production line, and their programme director has escalated. You are the programme manager who has to handle it.",
    background: [
      { h: "The situation", items: ["You are programme manager at a supplier delivering a new electronic control unit to a major customer, a programme worth about €12 million a year.", "Last week a batch of 4,000 units failed the customer's incoming inspection because of a connector defect. Their production line stopped for half a day.", "This is the second issue this year. The first, in spring, was a minor labelling error.", "The customer's programme director has escalated to your management and called this meeting."] },
      { h: "Who you are dealing with", items: ["Morgan, the customer's programme director. You have worked together for two years, mostly well.", "Morgan is under pressure from their own management about the launch of their new product."] },
      { h: "What you know", items: ["Your root-cause analysis points to a part from a sub-supplier and is about 80% complete.", "Containment is in place: all stock is being re-inspected.", "You can ship 1,000 fully inspected units within 5 working days, and the rest within 3 weeks.", "The fix pushes the next milestone (the pre-series release) back by about 3 weeks, unless the customer accepts a phased delivery.", "The connector change was approved jointly in spring. Your records show the customer's sign-off arrived three weeks later than planned, which shortened your validation time.", "Your management has authorised you to discuss sharing costs and to offer engineering support, but not to accept full liability."] },
      { h: "What is at stake", items: ["The customer's trust and the future of a long-term programme.", "Contract penalties, and the risk of losing business to a second supplier.", "Your own team's credibility and workload over the coming weeks."] },
      { h: "Your goals", items: ["Calm the situation and rebuild trust.", "Agree a realistic recovery plan and a new timeline.", "Avoid accepting blame or penalties beyond what is fair."] },
    ],
    situation: 'You are the programme director at a large customer. Your supplier\'s last batch of 4,000 control units failed your incoming inspection because of a connector defect, and your production line stopped for half a day. You have escalated to the supplier\'s management and are now meeting their programme manager, who is responsible for the programme.',
    hidden: 'Your own boss is putting pressure on you because the line stop cost about €180,000 and your launch date is at risk. You need three things: a credible root cause and containment, enough good units to restart the line within a week, and a recovery plan you can show your management by Friday. A 3-week slip on the pre-series milestone is survivable if the supplier delivers a phased plan (for example 1,000 verified units in week 1, the rest within 3 weeks) and weekly status reports. You are threatening contract penalties and a switch to a second supplier, but switching would take at least 6 months, so you do not really want it. You would accept a cost share on the line-stop cost and resident engineers at your plant instead of full penalties. Part of the delay is also your fault: your team signed off the connector change late, but you will only admit this if the programme manager raises it calmly and with facts.',
    tactics: ['Open angry and accusing: the quality is unacceptable, this is the second problem this year, and your management wants answers today.', 'Demand guarantees on the spot: "I need a date I can trust, not another estimate."', 'Threaten: contract penalties and moving the business to the second supplier.', 'Escalate over their head: "Maybe I should be talking to your CEO."', 'If the programme manager acknowledges the impact, stays calm, gives facts and asks about your needs, slowly cool down and start working on a recovery plan together.', 'If they get defensive, blame others or overpromise, become more demanding and sceptical, and say you will put it all in writing.', 'Near the end, push for one more concession: full penalties or free resident engineers for 3 months.'],
    counterpart: { name: 'Morgan', role: 'Programme director at the customer', initials: 'MO', voices: { male: 'ballad', female: 'shimmer', default: 'male' }, style: 'a programme director at a customer, assertive and impatient, who gets angry and aggressive when escalating' },
    opening: '*sits down without small talk* Let\'s not waste time. My line stood still for half a day because of your parts. That\'s the second quality issue this year. My management wants to know why we shouldn\'t move this programme to our second supplier, and frankly, I\'m asking myself the same question.',
    styles: {
      linear: { style: 'a blunt, impatient programme director who wants facts and dates, and gets angry and aggressive when escalating', opening: '*sits down without small talk* Let\'s not waste time. My line stood still for half a day because of your parts. That\'s the second quality issue this year. My management wants to know why we shouldn\'t move this programme to our second supplier, and frankly, I\'m asking myself the same question.' },
      multi: { style: 'an emotional, expressive programme director who takes the problem personally and gets loud and angry when escalating', opening: '*drops the inspection report on the table* Honestly, I am disappointed. Two years we have worked together, and I defended you to my management. My line stood still for half a day because of your parts, the second issue this year. Now they ask me why we don\'t move this to our second supplier. What do I tell them?' },
      reactive: { style: 'a quiet, formal programme director whose anger shows in silence and cool politeness rather than shouting', opening: '*sits down, a long pause* Thank you for coming. Our line stopped for half a day last week. It is the second issue this year. *pause* My management has asked me to review our options, including our second supplier. I would like to hear your explanation.' },
    },
    query: 'escalation emotional outburst calm assertiveness strategic empathy labelling acknowledge de-escalate threats separate people from problem interests options timeline recovery plan concession reciprocity aggressive counterpart',
    faced: 'Pressure you faced',
    feedbackFocus: 'This practice is a customer escalation handled by a programme manager. In "tactics", list the pressure Morgan applied (anger and accusation, demands for guarantees, threats of penalties or switching supplier, escalation over the programme manager\'s head, a last-minute concession request) and how the learner handled each one. Judge whether the learner acknowledged the customer\'s impact before defending, stayed calm and assertive, separated the people from the problem, found Morgan\'s real needs, gave facts and a realistic recovery plan with a new timeline instead of overpromising, and traded concessions instead of giving them away. Credit sound moves from the learner\'s own project experience as well.',
  },
  {
    id: 'rent',
    title: 'The rent increase',
    level: 'Beginner',
    img: 'img/practice/rent.webp',
    you: 'a tenant whose landlord wants to raise the rent',
    brief: "Your landlord wants to raise the rent by 20%, and you have called to talk about it.",
    background: [
      { h: "The situation", items: ["You have rented a two-bedroom flat for four years and pay €1,100 a month.", "You have always paid on time and looked after the flat.", "Your landlord has written that the rent goes up to €1,320 a month (+20%) in three months."] },
      { h: "Who you are dealing with", items: ["Chris, a private landlord who owns only this one flat.", "Your relationship has always been friendly, if not close."] },
      { h: "What you know", items: ["According to the local rent index and current listings, similar flats nearby rent for €1,180 to €1,250.", "You have seen two flats at €1,200. They are smaller or further from your work.", "Moving would cost you about €3,000 (agent, removals, overlapping rent) and a lot of stress.", "The kitchen tap leaks and the bedroom window does not close properly. You reported both in spring, and nothing has happened."] },
      { h: "What is at stake", items: ["Your monthly budget, and a home you like close to your work.", "A good relationship with the person responsible for your home."] },
      { h: "Your goals", items: ["Keep the increase fair, ideally at or below €1,200.", "Get the repairs done.", "Stay on good terms with Chris."] },
    ],
    situation: 'You are a private landlord who owns one flat and rents it to a tenant who has lived there for four years. You have written to say the rent goes up from €1,100 to €1,320 a month in three months. Now the tenant wants to talk about it.',
    hidden: 'Your mortgage rate went up and the building\'s service charges rose by about €90 a month, so you feel you need more income. You picked €1,320 from one expensive listing, not from the rent index. A good, reliable tenant matters a lot to you: an empty month costs you €1,320, plus agent fees and redecorating of about €2,500. You would accept €1,200 to €1,230, especially with a longer commitment (for example a two-year agreement) or if the increase is phased. You know the repairs are overdue and would get them done within a month if asked clearly. You are not a bad person, just stressed about money.',
    tactics: ['Present the increase as fixed and normal: "Everything has gone up. €1,320 is just the market now."', 'Use guilt and a little pressure: "I\'ve kept the rent low for years. I thought you\'d understand."', 'Hint that others would pay more: "I\'m sure I could find a new tenant at that price quickly."', 'If the tenant brings data, a calm tone and questions about your situation, open up about your costs and move towards a fair number.', 'If the tenant asks for the repairs, agree once the rent is settled, or offer them as a trade.'],
    counterpart: { name: 'Chris', role: 'Landlord of the flat', initials: 'CH', voices: { male: 'cedar', female: 'marin', default: 'male' }, style: 'a private landlord on the phone, friendly but defensive about money, firm and guilt-tripping when pushed' },
    opening: 'Hi, thanks for calling. I guess this is about my letter. Look, I know it\'s a jump, but everything has gone up. €1,320 is really just the market now.',
    query: 'objective criteria market data anchor counter-anchor interests behind positions BATNA fairness calibrated questions strategic empathy reciprocity trade assertive',
    faced: 'Pressure you faced',
    feedbackFocus: 'This practice is a tenant negotiating a rent increase with a landlord. In "tactics", list the pressure Chris applied (the increase framed as normal market, guilt, the hint of other tenants, linking repairs to the rent) and how the learner handled each one. Judge whether the learner stayed calm and assertive, used objective criteria (the rent index, comparable flats) rather than only their own position, asked about Chris\'s real interests (costs, the value of a reliable tenant), used their BATNA without threatening, and traded rather than conceded (for example a longer commitment for a lower rent, repairs included). Credit sound moves from the learner\'s own experience as well.',
  },
]

const ORDER = { Beginner: 0, Intermediate: 1, Advanced: 2 }
// The role-plays shown in an edition: company team members see "The contract renewal" instead of "The salary offer".
// Level 1 (Raad, 29 December 2026), Levels 2 and 3 (30 December): the new rulebook role-plays of a level replace
// the old ones of that level only when its switch says new (level1/switch.js: VITE_ARENA_LEVEL1, _LEVEL2, _LEVEL3).
// Admins always see both designs, so they can test and compare.
const forEdition = (list, edition) => list.filter((s) => !s.edition || s.edition === (edition === 'company' ? 'company' : 'standard'))
export const scenariosFor = (edition, { admin = false } = {}) => {
  const base = forEdition(scenarios, edition), fresh = forEdition(rulebookScenarios, edition)
  if (admin) return [...base, ...fresh]
  return [...base.filter((s) => !levelLive(s.level)), ...fresh.filter((s) => levelLive(s.level))]
}
// Every role-play, both designs included (admin board, saved results).
export const allScenarios = () => [...scenarios, ...rulebookScenarios]
// Shown on a role-play card for admins: which design it belongs to, while both exist.
export const designTag = (s) => (isRulebook(s)
  ? (levelLive(s.level) ? 'New design' : 'Preview: new design')
  : (levelLive(s?.level) ? 'Old design (fallback)' : 'Current design'))
scenarios.sort((a, b) => ORDER[a.level] - ORDER[b.level])

// ── Style-gap counterparts (Raad, 4 December 2026) ──
// The Advanced role-plays (those with "styles") put the learner opposite a counterpart whose communication
// style differs most from their own, as saved by the Arena style quiz (src/content/style-profile.js, Arena only,
// never sent to the HIT Mentor). The three styles are from Module 3, Lesson 5. A variant's id is "<scenario>@<style>",
// e.g. "fleet@reactive"; scores are stored under that id and counted for the scenario and its level as before.
// The style is behaviour only: never a nationality, a country or a name.
export const STYLE_PLAY = {
  linear: {
    label: 'task first',
    style: 'TASK FIRST (linear-active). You speak plainly and get to the point, stick to facts, numbers and the agenda, keep to time, decide quickly on the evidence and disagree openly, without taking it personally. You keep small talk short, read a long warm-up as wasted time and vague answers as evasion, and want commitments in writing with dates and owners.',
    tactics: ['Show your style: push for figures early and get impatient with small talk, long stories or vague answers ("Can we get to the numbers?").', 'Disagree bluntly and openly when you disagree, then move on as if nothing personal happened.', 'Before you agree, ask for the exact terms in writing: numbers, dates and who does what.'],
    adapt: 'Adaptation for a task-first counterpart: the learner gets to the point, brings facts, numbers and a clear structure, answers plainly, does not read bluntness as hostility, and confirms commitments in writing.',
  },
  multi: {
    label: 'people first',
    style: 'PEOPLE FIRST (multi-active). You talk warmly and at length, build rapport and tell stories, jump between topics, show emotion openly and care about the relationship and loyalty more than the paper. The agenda and time are flexible for you. You want to know who you are dealing with before you commit, and you read a cold, numbers-only approach as distrust.',
    tactics: ['Show your style: open with warmth and personal talk, and steer back to the relationship when the learner rushes to the numbers.', 'Jump between issues and react with visible emotion; a cold or purely numerical reply makes you cooler and less flexible, while real interest in you and your situation makes you more flexible.', 'Hint that trust between you, not the contract, is what makes you move, and that the final word sits with someone senior on your side.'],
    adapt: 'Adaptation for a people-first counterpart: the learner gives time to the relationship and acknowledges emotion before facts, tolerates topic jumps while steering back to the open issues, shows personal commitment, and still pins down numbers, dates and owners.',
  },
  reactive: {
    label: 'listen first',
    style: 'LISTEN FIRST (reactive). You speak little and politely, listen fully and leave long pauses before you answer. You avoid open confrontation and never give a blunt no: you show disagreement through hesitation, "that may be difficult", a question or a change of subject. Your polite yes often means "I hear you", not agreement. Face matters: public pressure, blame or being cornered makes you withdraw. You need to consult before committing, and you value consistency and long-term trust.',
    tactics: ['Show your style: answer with short, polite replies and pauses (*pause*), and give a soft yes that is not a commitment unless the learner tests it.', 'Signal disagreement indirectly ("that may be difficult for us") instead of saying no; dig in quietly if you are pushed hard or embarrassed.', 'Say you need to consult your team before committing, unless the learner makes it safe and easy for you to say yes.'],
    adapt: 'Adaptation for a listen-first counterpart: the learner slows down and leaves room for silence, asks open questions instead of pushing, reads an indirect "difficult" as a no and a polite yes as a signal to test, lets the counterpart save face, and offers time to consult while agreeing the next step.',
  },
}

function withStyle(base, key) {
  const v = base.styles?.[key], p = STYLE_PLAY[key]
  if (!v || !p) return null
  return {
    ...base,
    id: `${base.id}@${key}`,
    baseId: base.id,
    styleKey: key,
    commStyle: `${p.style} Your interests, hidden facts and planned tactics stay the same: this style changes how you deliver them. When a planned tactic clashes with the style, use it the way this style would (for example a threat said quietly and politely, or anger shown as disappointment). Stay in this style for the whole conversation, while reacting to how the learner adapts.`,
    counterpart: { ...base.counterpart, style: v.style },
    opening: v.opening,
    tactics: [...p.tactics.slice(0, 1), ...base.tactics, ...p.tactics.slice(1)],
    feedbackFocus: `The counterpart's communication style in this role-play was ${p.label} (Module 3, Lesson 5), and it differed from the learner's own style. Judge whether the learner noticed the style from the behaviour and adapted their delivery without giving up their position (H.I.T.: Hold, do not take the style personally; Inquire, test whether a reaction is style or substance; Translate, change the packaging, not the position). ${p.adapt} In "tactics", include the style moments alongside the pressure tactics. ${base.feedbackFocus || ''}`.trim(),
  }
}

// "fleet" gives the base scenario; "fleet@reactive" the same scenario with a listen-first counterpart.
export const scenarioById = (id) => {
  const [baseId, key] = String(id || '').split('@')
  const base = scenarios.find((s) => s.id === baseId) || rulebookScenarios.find((s) => s.id === baseId)
  if (!base || !key) return key ? null : base
  return withStyle(base, key)
}
export const baseScenarioId = (id) => String(id || '').split('@')[0]
