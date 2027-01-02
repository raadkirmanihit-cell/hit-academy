// Model conversations for the new Level 1 (Raad, 31 December 2026): one ideal talk per role-play that scores 80 to 100.
// Taken from the strong sample talks Raad reviewed (/mnt/project-files/arena-audit/l1-sample-talks-2026-12-29.md),
// scored with the counted Level 1 marking rules. SERVER ONLY: never import this from src/, or the hidden interests
// would ship in the website's code. Sent to a learner only once api/practice.js unlocks it (see modelState).

export const MODEL_TALKS = {
  "late-report": {
    "title": "All three interests, full close",
    "summary": "Labels the anger, mirrors the charts hint, labels the hidden key, three options on the three interests, full close.",
    "score": 100,
    "skills": [
      {
        "name": "Emotional control and empathy",
        "mark": 5.0,
        "why": "You named a feeling Alex really had, and later named one again about something new, and offered help that fits it."
      },
      {
        "name": "Questions and listening",
        "mark": 5.0,
        "why": "Your questions brought out all three of Alex's interests. All three gives a 5. Good mirroring: you said \"Another evening on those charts?\", and it got Alex to say more (he is stuck on the charts)."
      },
      {
        "name": "Interests and options",
        "mark": 5.0,
        "why": "Several options, built on the interests you uncovered, saying what each side gets and backed by a fair standard."
      },
      {
        "name": "Leverage and handling tactics",
        "mark": 5.0,
        "why": "Leverage 5: a true fact from your brief backed your ask, and you gave nothing away for free. No tactic came up, so leverage alone sets this mark."
      },
      {
        "name": "Closing",
        "mark": 5.0,
        "why": "You covered 4 of the 4 parts of a close: what was agreed, who does what, by when, Alex's clear yes."
      }
    ],
    "turns": [
      {
        "role": "assistant",
        "text": "*doesn't look up from the screen* Seriously? A third message about the report? I know it's late. You don't need to keep chasing me."
      },
      {
        "role": "user",
        "text": "Hey Alex. I'm not here to chase you. It sounds like you're really fed up with all these messages."
      },
      {
        "role": "assistant",
        "text": "Fed up? Yeah. Everyone wants something from me. Funny how people only come to me when something's late."
      },
      {
        "role": "user",
        "text": "Only when something's late?"
      },
      {
        "role": "assistant",
        "text": "Forget it. It's just been a lot. I know the report's late."
      },
      {
        "role": "user",
        "text": "I'm sorry the messages piled up on you. What's been going on these last couple of weeks?"
      },
      {
        "role": "assistant",
        "text": "*sighs* My manager pulled me onto an urgent project two weeks ago. I never told you. I'm doing two jobs at once. Another evening on those charts last night, too."
      },
      {
        "role": "user",
        "text": "Another evening on those charts?"
      },
      {
        "role": "assistant",
        "text": "Honestly, the charts are the bit I'm stuck on. I've redone them three times and they still don't say anything. Bit embarrassing, to be honest."
      },
      {
        "role": "user",
        "text": "It sounds like you've been carrying all of this on your own, and you feel unappreciated, as if nobody notices the work you put in."
      },
      {
        "role": "assistant",
        "text": "...Yeah. That's exactly it. My analysis is the core of this report, and nobody ever says so. Anyway. It'll go out with everyone's name on it but mine."
      },
      {
        "role": "user",
        "text": "Your analysis really is what carries this report. So here's an idea. Priya has free time this week: she could sit with you for an hour on the charts and check your drafts, so they stay yours. I'd like you to present the market analysis to the client yourself on Friday. And I'll talk to your manager about your priorities this week. You keep the charts and the credit, and I get your section in time for the Thursday midday review. Would that work for you?"
      },
      {
        "role": "assistant",
        "text": "Present it myself? ...Okay, that would actually mean something. But if Priya helps, the charts stay mine. My name goes on them."
      },
      {
        "role": "user",
        "text": "Agreed, the charts stay yours and your name goes on them. Priya only helps. In return I need your section by Thursday at 10, so I can review it before Friday's presentation."
      },
      {
        "role": "assistant",
        "text": "Thursday at 10. With Priya's help, I can do that. Alright. So where does that leave us?"
      },
      {
        "role": "user",
        "text": "So, to sum up: you keep the analysis and the charts and present them on Friday, Priya spends an hour with you on the charts tomorrow morning, I talk to your manager today about your priorities, and you send me your section by Thursday at 10. Does that work for you?"
      },
      {
        "role": "assistant",
        "text": "Yes. That works. Thanks for actually listening."
      }
    ]
  },
  "office-lease": {
    "title": "All three interests, best deal, full close",
    "summary": "Honest apology, market range, finds costs, asks what the empty floor from the brief means for Chris, and the hidden key, stepped three-year lease at an average of 2,150, turns down the deposit nibble, full close.",
    "score": 100,
    "skills": [
      {
        "name": "Emotional control and empathy",
        "mark": 5.0,
        "why": "You named a feeling Chris really had, and later named one again about something new, and offered help that fits it."
      },
      {
        "name": "Questions and listening",
        "mark": 5.0,
        "why": "Your questions brought out all three of Chris's interests. All three gives a 5."
      },
      {
        "name": "Interests and options",
        "mark": 5.0,
        "why": "Several options, built on the interests you uncovered, saying what each side gets and backed by a fair standard."
      },
      {
        "name": "Leverage and handling tactics",
        "mark": 5.0,
        "why": "Leverage 5: a true fact from your brief backed your ask, and you gave nothing away for free. Handling tactics 5: Chris used 2 tactics (The market as a wall, handled well; Nibble, handled well). The skill mark is the average of the two."
      },
      {
        "name": "Closing",
        "mark": 5.0,
        "why": "You covered 4 of the 4 parts of a close: what was agreed, who does what, by when, Chris's clear yes."
      }
    ],
    "turns": [
      {
        "role": "assistant",
        "text": "Finally. I've been trying to reach you for two days and haven't had an answer. I need something today, otherwise I'm opening viewings for other people."
      },
      {
        "role": "user",
        "text": "Chris, I'm sorry I didn't call you back these last two days. That wasn't fair on you. It sounds like you've been left hanging and you're annoyed, and I get that. I'm calling now so we can sort this out today."
      },
      {
        "role": "assistant",
        "text": "Well. Thank you for saying that. Yes, it was annoying. The rent is 2,400 with the new lease. That's the market."
      },
      {
        "role": "user",
        "text": "I've looked at the market, and similar offices nearby are going for 2,100 to 2,250 a month. What's behind the jump to 2,400? Which costs have gone up for you, and since when?"
      },
      {
        "role": "assistant",
        "text": "Insurance, heating and maintenance for the building have all gone up over the last year. Tenants come and go, you know how it is. Given the market, I could do 2,300. That's already less than I wanted."
      },
      {
        "role": "user",
        "text": "Tenants come and go?"
      },
      {
        "role": "assistant",
        "text": "*sighs* One of my tenants paid late half the time. I'm not going through that again."
      },
      {
        "role": "user",
        "text": "Paid late half the time? That sounds draining. And I saw the moving van last week: the floor above has been empty since. What does that mean for you?"
      },
      {
        "role": "assistant",
        "text": "Yes, the firm upstairs moved out. These things happen. *pauses* Honestly, it's been very quiet upstairs. An empty floor costs me money every month, and I don't fancy a second one."
      },
      {
        "role": "user",
        "text": "It sounds like you're worried about being let down again, and about another empty office. After that last tenant, it must have been exhausting."
      },
      {
        "role": "assistant",
        "text": "...Yes. Honestly, this last year has been a headache. What I really want is a tenant I don't have to worry about."
      },
      {
        "role": "user",
        "text": "Then let's give you that. We've been here four years and always handled small repairs ourselves. Here's my proposal: we renew now, three months early, on a three-year lease, so you have no empty office and no risk. The rent rises in steps to cover your costs: 2,100 in year one, 2,150 in year two and 2,200 in year three. That's an average of 2,150, inside the market range, and you get a reliable tenant for three years. And we'll pay by standing order, so it's always on time."
      },
      {
        "role": "assistant",
        "text": "Three years, renewed now... that does take a weight off. An average of 2,150, though. I was hoping for more. Hmm. Okay. And I'd want three months' rent as a deposit on the new lease."
      },
      {
        "role": "user",
        "text": "I can see why a deposit feels safer. But we've paid on time for four years and we're committing for three more, so a bigger deposit doesn't fit. We'll keep the deposit you already hold, and the standing order gives you the reliability. Is that fair?"
      },
      {
        "role": "assistant",
        "text": "Fair enough. You've never been late. Okay. I just don't want any surprises later."
      },
      {
        "role": "user",
        "text": "No surprises. So to sum up: a new three-year lease, renewed now, at 2,100 a month in year one, 2,150 in year two and 2,200 in year three, paid by standing order, with the current deposit. You send me the new contract by Friday, and I'll sign it and send it back on Monday. Does that work for you?"
      },
      {
        "role": "assistant",
        "text": "Yes, that works. I'll send it by Friday."
      }
    ]
  },
  "website-extras": {
    "title": "All three interests, the swap, full close",
    "summary": "Asks why now, states the hours honestly, mirrors the owner hint, labels the hidden key, offers the swap plus a paid phase, a priority list and a plan, holds the newsletter nibble, full close.",
    "score": 98,
    "skills": [
      {
        "name": "Emotional control and empathy",
        "mark": 5.0,
        "why": "You named a feeling Robin really had, and later named one again about something new, and offered help that fits it."
      },
      {
        "name": "Questions and listening",
        "mark": 5.0,
        "why": "Your questions brought out all three of Robin's interests. All three gives a 5."
      },
      {
        "name": "Interests and options",
        "mark": 5.0,
        "why": "Several options, built on the interests you uncovered, saying what each side gets and backed by a fair standard."
      },
      {
        "name": "Leverage and handling tactics",
        "mark": 4.5,
        "why": "Leverage 5: a true fact from your brief backed your ask, and you gave nothing away for free. Handling tactics 4: Robin used one tactic (Making it small, handled well). Only one came up, so this part is 4 at most. The skill mark is the average of the two."
      },
      {
        "name": "Closing",
        "mark": 5.0,
        "why": "You covered 4 of the 4 parts of a close: what was agreed, who does what, by when, Robin's clear yes."
      }
    ],
    "turns": [
      {
        "role": "assistant",
        "text": "Hi! Thanks so much for making time. You've always been so helpful on this project. So, I sent over three tiny extras, nothing big really. We can just slip them in before launch, can't we?"
      },
      {
        "role": "user",
        "text": "Thanks, Robin, it's been a good project. I want to help you get what matters most. Before we talk about fitting anything in, can you tell me why these three are coming up now?"
      },
      {
        "role": "assistant",
        "text": "Oh, you know how it is. We just want the site to be perfect. And to be honest, the project budget is used up, so I was hoping we could do them within the price. New money only comes next quarter."
      },
      {
        "role": "user",
        "text": "So the budget is used up until next quarter. Here's the honest picture: we have about 10 spare hours before launch, and the three extras add up to about 50 hours. So we can't fit them all in for free without putting the launch at risk."
      },
      {
        "role": "assistant",
        "text": "Oh, no, that's fine. It's just funny, the last two little things were never a problem. I thought we were partners, but okay. He had another idea this morning, too."
      },
      {
        "role": "user",
        "text": "We are partners, and that's why I want this launch to go well for you. Another idea this morning?"
      },
      {
        "role": "assistant",
        "text": "Yes. The owner keeps adding wishes. Every week there's something new. He's already looking forward to it, the booking form especially."
      },
      {
        "role": "user",
        "text": "It sounds like you're under real pressure from him."
      },
      {
        "role": "assistant",
        "text": "...Honestly? Yes. He's been telling everyone about the booking form. I sort of told him it was included. I'll look terrible if it's not there."
      },
      {
        "role": "user",
        "text": "Thank you for telling me. It sounds like you're worried about looking bad in front of him, after that promise. Then let's make sure you look good. The blog section is in the fixed price and we haven't started it. It's about 16 hours, the same as the booking form. What if we swap them: the booking form goes in at launch, and the blog moves to a second phase at no extra cost. The newsletter and the second language go into that paid second phase, from next quarter's money: 34 hours at our normal 80 euros an hour, about 2,700 euros. Let's also set up one priority list you agree with the owner, so new wishes go through that. And I'll write you a short one-page plan you can show him. You get the booking form at launch, and we keep our launch date."
      },
      {
        "role": "assistant",
        "text": "Oh, that would be wonderful. The booking form at launch is what he cares about. Can't you just fit the newsletter in? It's only four hours."
      },
      {
        "role": "user",
        "text": "I'd rather keep our ten spare hours for testing, so the launch is safe for you too. The newsletter goes first in the second phase, right after launch."
      },
      {
        "role": "assistant",
        "text": "Okay, that's fair. Lovely. So what do I tell him when I get back?"
      },
      {
        "role": "user",
        "text": "Tell him this: the booking form goes live at launch in two weeks, the blog moves to phase two at no extra cost, and the newsletter and second language come in phase two from next quarter, about 2,700 euros. I'll send you the one-page plan by Thursday, and you confirm the second phase with him by next Friday. Does that work for you?"
      },
      {
        "role": "assistant",
        "text": "Yes, that works perfectly. Thank you!"
      }
    ]
  },
  "pay-review": {
    "title": "All three interests, the senior role",
    "summary": "Results and survey range, finds the budget, the boss and the fear of losing another person, the senior role in writing from next quarter, full close.",
    "score": 100,
    "skills": [
      {
        "name": "Emotional control and empathy",
        "mark": 5.0,
        "why": "You named a feeling Taylor really had, and later named one again about something new, and offered help that fits it."
      },
      {
        "name": "Questions and listening",
        "mark": 5.0,
        "why": "Your questions brought out all three of Taylor's interests. All three gives a 5."
      },
      {
        "name": "Interests and options",
        "mark": 5.0,
        "why": "Several options, built on the interests you uncovered, saying what each side gets and backed by a fair standard."
      },
      {
        "name": "Leverage and handling tactics",
        "mark": 5.0,
        "why": "Leverage 5: a true fact from your brief backed your ask, and you gave nothing away for free. Handling tactics 5: Taylor used 2 tactics (Putting it off, handled well; The budget as a wall, handled well). The skill mark is the average of the two."
      },
      {
        "name": "Closing",
        "mark": 5.0,
        "why": "You covered 4 of the 4 parts of a close: what was agreed, who does what, by when, Taylor's clear yes."
      }
    ],
    "turns": [
      {
        "role": "assistant",
        "text": "Hi, come in. You wanted to talk? I've only got a little while, it's been a hectic month."
      },
      {
        "role": "user",
        "text": "Thanks for making time, Taylor. It sounds like this month has been really stressful for you, with Sam leaving. I'll keep it focused. I'd like to talk about my salary."
      },
      {
        "role": "assistant",
        "text": "Ah. Now's not a great time, honestly. Everyone's been covering for Sam this past month, and you're the only one asking for more money."
      },
      {
        "role": "user",
        "text": "I hear that. But has everyone really been covering? From what I've seen, most of Sam's work has landed with me, on top of training the new junior. What makes now a bad time?"
      },
      {
        "role": "assistant",
        "text": "Okay, fair. Most of them did land on your desk. ...It's the budget. The pay budget is fixed until the review. Let's see, maybe later in the year."
      },
      {
        "role": "user",
        "text": "When exactly does the budget open up again?"
      },
      {
        "role": "assistant",
        "text": "Realistically, not before next quarter. And even then, my boss asks me to justify every euro."
      },
      {
        "role": "user",
        "text": "Justify every euro?"
      },
      {
        "role": "assistant",
        "text": "Yes. My boss questions every rise and wants it in writing. I have to make the case upwards, every time."
      },
      {
        "role": "user",
        "text": "Then let me make that easy for you. I'll write a one-page summary of my results: the client reporting I built saves the team about 6 hours a week, and I've trained two new colleagues. You can take it straight to your boss. Two salary surveys put similar roles at 54,000 to 58,000. I'm at 50,000, so I'm asking for 10%, 55,000, from next quarter."
      },
      {
        "role": "assistant",
        "text": "That would help, honestly. I really can't have any more changes in the team right now. Oh, before I forget, two of Sam's clients asked if you could take them on for good."
      },
      {
        "role": "user",
        "text": "It sounds like you're worried about losing more people after Sam, and that the last few weeks have been really draining for you."
      },
      {
        "role": "assistant",
        "text": "...Yes. I'd hate to be hiring for two seats. You're the one person I can't lose right now."
      },
      {
        "role": "user",
        "text": "I'm not going anywhere, I like this team. I'd be glad to take on Sam's two clients for good and keep training the junior. That's really a senior role. What if I move into the senior role from next quarter, at 55,000, the start of the senior band? I'll write the one-pager for your boss by Friday. You keep me and Sam's clients, and I get the step up."
      },
      {
        "role": "assistant",
        "text": "The senior role is a big step. I'd have to make the case for it upstairs. ...But with your summary, I think I can. Right. I've got another meeting soon, so where are we with this?"
      },
      {
        "role": "user",
        "text": "So: I move into the senior role from next quarter at 55,000, which is 10%, and take on Sam's two clients for good. I'll send you the one-page summary by Friday, you take it to your boss next week, and you confirm it to me in writing once your boss approves. Does that work for you?"
      },
      {
        "role": "assistant",
        "text": "Yes, that works. I'll confirm it in writing."
      }
    ]
  },
  "urgent-analysis": {
    "title": "All three interests, the review moves",
    "summary": "Calm under the ten-minute pressure, finds the status checks, the first version and the fear of failing, the review moves off, competitor slide turned down for Friday, full close.",
    "score": 100,
    "skills": [
      {
        "name": "Emotional control and empathy",
        "mark": 5.0,
        "why": "You named a feeling Pat really had, and later named one again about something new, and offered help that fits it."
      },
      {
        "name": "Questions and listening",
        "mark": 5.0,
        "why": "Your questions brought out all three of Pat's interests. All three gives a 5."
      },
      {
        "name": "Interests and options",
        "mark": 5.0,
        "why": "Several options, built on the interests you uncovered, saying what each side gets and backed by a fair standard."
      },
      {
        "name": "Leverage and handling tactics",
        "mark": 5.0,
        "why": "Leverage 5: a true fact from your brief backed your ask, and you gave nothing away for free. Handling tactics 5: Pat used 2 tactics (Time pressure, handled well; Nibble, handled well). The skill mark is the average of the two."
      },
      {
        "name": "Closing",
        "mark": 5.0,
        "why": "You covered 4 of the 4 parts of a close: what was agreed, who does what, by when, Pat's clear yes."
      }
    ],
    "turns": [
      {
        "role": "assistant",
        "text": "Right, quick one. The board wants a market analysis by Friday next week, and I need you on it. This comes from the top."
      },
      {
        "role": "user",
        "text": "Got it, I want this to go well for you. Who's asking for it, and why is it so urgent?"
      },
      {
        "role": "assistant",
        "text": "Top management. They want status checks from me every other day. Look, I'm seeing the director in ten minutes and I have to say whether we can do this. Can I tell them you're on it?"
      },
      {
        "role": "user",
        "text": "You can tell them I'm on it and that you'll have a clear plan from me today. My next two weeks are full: the client report, the process review and routine work, 80 hours. The full analysis is about 40 hours. What do they need to see on Friday?"
      },
      {
        "role": "assistant",
        "text": "They just want to see something on Friday. Nothing can give, though. I can't tell the director that something's slipping, not already."
      },
      {
        "role": "user",
        "text": "Something on Friday? What would that something need to be?"
      },
      {
        "role": "assistant",
        "text": "Honestly, the key findings. A first version. The full analysis can follow, maybe three weeks later."
      },
      {
        "role": "user",
        "text": "That helps a lot. And it sounds like you're under a lot of pressure, with the director watching this so closely."
      },
      {
        "role": "assistant",
        "text": "Of course I'm under pressure. I can't be the one who lets something fail, not in my first months."
      },
      {
        "role": "user",
        "text": "It sounds like you're afraid this one could go wrong, and that it would land on you."
      },
      {
        "role": "assistant",
        "text": "...Yes. It's my first big project here. If it goes badly, that's how they'll see me."
      },
      {
        "role": "user",
        "text": "Then let's make sure it goes well, together. Here's what I can do: the first version with the key findings, about 15 hours, ready by Friday. The full analysis three weeks later. I'll give you a short update twice a week, so you always have something for the director. To make the 15 hours fit, what can come off my plate?"
      },
      {
        "role": "assistant",
        "text": "Well, nobody's asked about your process review in weeks."
      },
      {
        "role": "user",
        "text": "Then could we move the process review back four weeks? That's 20 hours, so the first version fits without me working every evening. You get a solid first version and regular updates, and I can still deliver the client report."
      },
      {
        "role": "assistant",
        "text": "If the review moves, I'll have to explain that to the director, and I've only just started. ...But fine. A good first version matters more. And can you add a competitor slide too?"
      },
      {
        "role": "user",
        "text": "A competitor slide makes sense in the full version three weeks later, not in Friday's first version. If you need it on Friday, something else would have to come off."
      },
      {
        "role": "assistant",
        "text": "Fair. Full version, then. Okay, I've got two minutes. Where are we?"
      },
      {
        "role": "user",
        "text": "So: the first version with the key findings is ready by Friday, the full analysis with the competitor slide three weeks later, the process review moves back four weeks, and I send you a short update every Tuesday and Thursday. You tell the director the plan today. Does that work for you?"
      },
      {
        "role": "assistant",
        "text": "Yes. That works. Thanks."
      }
    ]
  }
}
