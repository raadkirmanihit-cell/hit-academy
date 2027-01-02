// Terms and Conditions for H.I.T. Academy.
// DRAFT: have a lawyer qualified in German consumer law review this before selling.
//
// To change the terms: edit the text, then raise TERMS_VERSION (for example to '2026-12-01').
// Everyone who accepted an older version is asked to accept the new one at their next sign-in.
//
// Fill in the company details in LEGAL. Anything still in [square brackets] is a placeholder.

import { MAX_TOKENS_PER_ROLEPLAY, REPORT_TOKENS, MIN_REPORT_TURNS, MODEL_TOKENS, HINT_POINTS, HINTS_MAX } from '../coach/scoring.js'
import { TOPUP_PRICE, TOPUP_MESSAGES, ARENA_PRICE, ARENA_TOKENS, ARENA_ROLEPLAYS, CHARGES_VAT, TEAM_PRICES_PLUS_VAT, BUNDLE_PRICE, LAUNCH_PRICE, LAUNCH_ON, MODULE_PRICE, COACH_MONTHLY_PRICE, SAY_FREE_CHECKS, MENTOR_ON } from './pricing.js'

// HIT Mentor parts appear only while MENTOR_ON is true (set aside 24 December 2026, Raad): when it comes back,
// raise the version again and have the lawyer check sections 1, 3, 4, 5, 8, 10, 15 and the withdrawal form.
export const TERMS_VERSION = '2026-12-31'
export const TERMS_UPDATED = '24 December 2026'

export const LEGAL = {
  name: 'Human Interactions Translated',
  short: 'H.I.T.',
  entity: 'Raad Kirmani, trading as Human Interactions Translated',
  owner: 'Raad Kirmani',
  address: 'Mainzer Ring 103, 63075 Offenbach am Main, Germany',
  email: 'info@humaninteractionstranslated.com',
  vatId: '', // VAT ID (USt-IdNr.): FILL IN before selling. Shown in the legal notice.
  smallBusiness: !CHARGES_VAT, // set CHARGES_VAT in pricing.js
  website: 'https://humaninteractionstranslated.com',
  privacyUrl: '/?page=privacy',
  court: 'Offenbach am Main',
}

// Each section: a title and a list of paragraphs. A paragraph can be text, or { list: [...] }.
// **bold** and *italic* work inside the text.
export const TERMS = [
  {
    id: 'scope',
    title: '1. Who we are and what these terms cover',
    body: [
      `These Terms and Conditions ("Terms") apply to every account and every purchase on H.I.T. Academy, the online learning platform of **${LEGAL.entity}**, ${LEGAL.address} ("${LEGAL.short}", "we", "us"). Contact: ${LEGAL.email}.${LEGAL.vatId ? ` VAT ID: ${LEGAL.vatId}.` : ''}`,
      `They cover the self-paced course "Negotiation & Conflict Resolution" and everything that comes with it: lessons, videos, audio, images, illustrations, activities, role-plays, quizzes, worksheets, the certificate of completion${MENTOR_ON ? ' and HIT Mentor' : ' and the Arena'} (together, the "Course Materials"). They also cover${MENTOR_ON ? ' the optional monthly HIT Mentor subscription (section 10) and' : ''} the members\' community (section 12).`,
      'You must accept these Terms when you create an account. By ticking the box at sign-up, you confirm that you have read them and agree to them. Terms that differ from these, including your own terms of business, do not apply unless we agree to them in writing.',
      'You can view, save and print these Terms at any time from the link at the bottom of every page.',
    ],
  },
  {
    id: 'account',
    title: '2. Your account',
    body: [
      'You must be at least 18 years old to create an account. The course is for adults only. If we learn that an account belongs to someone under 18, we will close it and refund any payment.',
      'Give your real name and a working email address. Your name appears on your certificate.',
      'Keep your password private. You are responsible for everything that happens in your account. Tell us straight away if you think someone else has used it.',
      '**One account, one person.** Your account and your access are personal. You may not share your login, let anyone else use your account, or buy one account for use by a group or a team. For team or company access, contact us for a licence.',
    ],
  },
  {
    id: 'contract',
    title: '3. Buying the course and price',
    body: [
      `The price is shown on the course page and at checkout, in euros. ${LEGAL.smallBusiness ? 'As a small business under § 19 of the German VAT Act (UStG), we do not charge VAT, so the price is the final price.' : `It is the final price and includes taxes (VAT, or the tax of your country where one applies): nothing is added at checkout.${TEAM_PRICES_PLUS_VAT ? ' Company team seats are the exception: their price is shown plus VAT, and the VAT is added at checkout.' : ''}`} Payment is handled securely by our payment provider Stripe. We never see or store your card details.`,
      `**Free Module 1.** Module 1${MENTOR_ON ? ' and a small number of HIT Mentor messages (currently 10) are' : ' is'} free with every account. No payment details are needed for ${MENTOR_ON ? 'them' : 'it'}.`,
      `**What you can buy.** You can buy the complete course (all seven modules, currently €${BUNDLE_PRICE}) or single modules 2 to 7 (currently €${MODULE_PRICE} each). The complete course includes the Arena (AI role-plays) with ${ARENA_TOKENS} Arena tokens. You can also buy the Arena on its own, and extra Arena tokens (see section 10). The complete course price is only available before you buy a single module: once you buy a single module, you continue module by module, and the Arena is not included with single modules (you can buy it on its own). We show this at checkout before you buy a single module. If you bought only the Arena, you can still upgrade to the complete course and pay the difference: we credit €${ARENA_PRICE} for the Arena. The price that applies is the one shown at checkout.`,
      ...(LAUNCH_ON ? [`**Launch price.** For a limited time the complete course costs €${LAUNCH_PRICE} instead of €${BUNDLE_PRICE}. The launch price applies to the first 100 students who buy the complete course, and ends earlier if we announce an end date on the course page. The checkout shows whether it still applies.`] : []),
      'Our online course page is an invitation for you to make an offer, not a binding offer. When you click the payment button, you make a binding offer to buy what you selected (the complete course or a single module). The contract is concluded when your payment is confirmed and we unlock your access. You receive a confirmation and an invoice by email.',
      'The contract language is English.',
    ],
  },
  {
    id: 'access',
    title: '4. What you get and how long you have access',
    body: [
      'Every account has access to Module 1. After payment you also get online access to what you bought: all seven modules with the complete course, or the module you bought on its own, each with its worksheet and quiz. The certificate of completion requires all seven modules and the Arena (our live AI role-plays, see section 10): you earn it once you have completed every module, passed each module quiz and passed one Arena role-play at each of the three levels. The complete course includes everything you need for it.',
      '"Lifetime access" means access for as long as we offer the course online. If we ever stop offering it, we will tell you by email at least 3 months in advance, so that you can finish the course and download your worksheets and certificate.',
      'The course is delivered online only. You need a current web browser and an internet connection.',
      '**Availability.** We work to keep H.I.T. Academy available around the clock and to fix problems quickly. Like any online service, it cannot be available without interruption, and we do not promise a particular availability.',
      '**Planned maintenance.** Where we can, we do planned maintenance at quiet times (usually between 22:00 and 06:00 German time). If we expect it to take longer than 30 minutes, we announce it on the platform or by email at least 24 hours before.',
      '**Unplanned outages.** If the platform or a part of it stops working, we work to restore it as quickly as reasonably possible and show a notice on the platform where we can.',
      `**Services from other providers.** ${MENTOR_ON ? 'HIT Mentor, the Arena' : 'The Arena'}, the voice features and the AI exercises inside the modules (such as the feedback in the "Say it out loud" exercises${MENTOR_ON ? ', and asking HIT Mentor to review your plan' : ''}) rely on AI services from other providers (Anthropic and OpenAI). The platform also relies on hosting, account and payment providers (Vercel, Supabase and Stripe). If one of them has an outage, these features may be slow or unavailable for a while. The lessons, other activities, quizzes and worksheets do not depend on the AI services.`,
      `**${MENTOR_ON ? 'Messages and tokens' : 'Tokens'} lost through an error.** If a technical error on our side uses ${MENTOR_ON ? 'a HIT Mentor message or ' : ''}an Arena token without giving you a proper reply, tell us and we will credit it back.`,
      'Your statutory rights for digital products (§§ 327 ff. BGB), including your rights if the course is not available as agreed for a longer time, are not affected.',
      'We may update, improve, reorganise or replace parts of the Course Materials from time to time, for example to add new research or examples. We will not remove the core content of what you paid for without offering you a fair alternative.',
    ],
  },
  {
    id: 'withdrawal',
    title: '5. Your right of withdrawal (cancellation) as a consumer',
    body: [
      'If you buy as a consumer, you have a legal right to withdraw from the contract within 14 days without giving any reason. The full withdrawal information and a model form are in the section **"Withdrawal information"** at the end of these Terms.',
      '**Early loss of the right of withdrawal for digital content.** The course is digital content that is not supplied on a physical medium. At checkout you can ask us to give you access immediately. If you do so and confirm that you know you then lose your right of withdrawal, your right of withdrawal ends as soon as we unlock your access (§ 356 (5) of the German Civil Code, BGB). We confirm your consent and acknowledgement in your order confirmation email.',
      ...(MENTOR_ON ? ['**HIT Mentor subscription.** The HIT Mentor subscription is a digital service, and you have a 14-day right of withdrawal from the day you subscribe. At checkout you can ask us to start HIT Mentor straight away. If you do so and then withdraw within the 14 days, you pay a proportionate amount for the days you had HIT Mentor, and we refund the rest (§ 357a (2) BGB). Your right of withdrawal for the subscription is not lost by using HIT Mentor, and cancelling the subscription is always possible as described in section 10.'] : []),
      `**14-day money-back guarantee.** In addition to your legal rights, if you are not happy with a purchase (the complete course, a single module, the Arena bought on its own, or a pack of HIT Academy for Business or university seats), ask for a refund within 14 days of the purchase and we refund the full price, without asking for a reason. You can ask with "Request a refund" in your account menu, or by email. The refund goes back to the payment method you used, normally within 5 to 10 days, and your access to what you bought ends (for a seat pack: the seats from that purchase end for everyone using them). This applies even if you have already used what you bought. ${MENTOR_ON ? 'Two purchases have their own rules: an extra Arena token pack is refunded only if not a single Arena token has been used since you bought it, and the HIT Mentor subscription is refunded for the first month\'s payment only if you have used less than half of that month\'s HIT Mentor messages (the subscription then ends).' : 'An extra Arena token pack has its own rule: it is refunded only if not a single Arena token has been used since you bought it.'} This voluntary guarantee applies once per purchase and also applies if your legal right of withdrawal has already ended.${MENTOR_ON ? ' For the HIT Mentor subscription, your legal right of withdrawal above and section 10 also apply.' : ''}`,
      'Any other refund is at our discretion. Write to us if something has gone wrong and we will look at it fairly.',
    ],
  },
  {
    id: 'ip',
    title: '6. Copyright and intellectual property',
    body: [
      'All Course Materials are protected by copyright and other intellectual property laws. They are owned by or licensed to us. This includes the text, structure, frameworks, examples, role-plays, scripts, quizzes, worksheets, illustrations, photos, audio and video recordings, the H.I.T. name and logo, and the design and software of the platform.',
      '**Your licence.** When you buy the course, we give you a personal, non-exclusive, non-transferable licence to view and use the Course Materials online, and to download and print the worksheets, **for your own personal learning only**. This licence lasts as long as your access.',
      'Unless we have agreed otherwise in writing, you may **not**:',
      { list: [
        'copy, reproduce, download (except the worksheets), record, screenshot in bulk, or film the Course Materials;',
        'share, publish, post, upload, forward, sell, rent, lend or give the Course Materials, or your login, to anyone else, online or offline;',
        'use the Course Materials to teach, train, coach or consult others, run workshops or courses, or create competing or derivative products;',
        'remove or change copyright notices, watermarks, names or logos;',
        'scrape, harvest or extract content automatically, or use the Course Materials to train, fine-tune or feed any artificial intelligence or machine-learning system;',
        'copy, reverse-engineer or interfere with the platform, its software or its security.',
      ] },
      'Short quotations with clear credit to "Human Interactions Translated" are allowed where the law permits them.',
      'If you break this section, we may suspend or close your account without refund (see section 13) and take legal action, including claims for injunctive relief and damages.',
      'Sources and research referred to in the course remain the property of their authors and publishers and are cited for teaching purposes.',
    ],
  },
  {
    id: 'education',
    title: '7. For educational purposes only',
    body: [
      'The course is **general education and training in communication, negotiation and conflict resolution**. It explains ideas, models and techniques and lets you practise them.',
      'The role-plays, scenes, characters, companies and figures in the course are made up for teaching unless stated otherwise. Any similarity to real people or situations is coincidental.',
      'Nothing in the course is tailored to your personal situation. You decide whether and how to use what you learn, and you are responsible for your own decisions and their consequences.',
    ],
  },
  {
    id: 'no-advice',
    title: '8. Not legal, psychological, medical or financial advice',
    body: [
      `The course${MENTOR_ON ? ' and HIT Mentor' : ', the Arena and the AI feedback'} **do not provide, and must not be used as**:`,
      { list: [
        '**legal advice**, for example on contracts, employment, disputes, litigation, mediation with legal effect, or any legal rights or obligations;',
        '**psychological, psychotherapeutic or medical advice or treatment**, for example for mental health problems, trauma, abuse, relationship or family crises;',
        '**financial, investment, tax or accounting advice**, for example on salaries, prices, investments, loans, business valuations or tax.',
      ] },
      'If your situation involves any of these areas, speak to a qualified professional, such as a lawyer, a licensed psychotherapist or doctor, or a financial or tax adviser, before you act.',
      'The techniques in this course are for **ordinary professional and personal conversations**. Do not use them in situations of danger, violence, threats, hostage or crisis negotiation, or where someone\'s safety is at risk. In an emergency, contact the emergency services (112 in the EU).',
      'Use what you learn **ethically and lawfully**. Do not use it to deceive, pressure, manipulate or harm others. Some tactics are taught so that you can recognise and defend against them, not so that you use them.',
    ],
  },
  {
    id: 'no-guarantee',
    title: '9. No guaranteed results',
    body: [
      'Negotiations and conflicts depend on many things outside our control: the other people involved, the context, timing and your own choices. **We do not promise or guarantee any particular result**, such as a better deal, a higher salary, a promotion, more sales, a resolved conflict or an improved relationship.',
      'Examples, testimonials and success stories describe individual experiences. They are not typical or guaranteed results.',
      'Completing all seven modules, passing their quizzes and passing the three levels of the Arena earns a **certificate of completion** from H.I.T. It confirms that you completed the course. It is not an academic degree, a state-recognised qualification or a professional licence.',
    ],
  },
  {
    id: 'ai-coach',
    title: MENTOR_ON ? '10. HIT Mentor, the Arena and the HIT Mentor subscription' : '10. The Arena and the AI features',
    body: [
      ...(MENTOR_ON ? ['HIT Mentor, our AI mentor, answers questions and lets you practise conversations with AI counterparts. It is powered by an artificial-intelligence language model from a third-party provider (Anthropic).'] : ['The Arena lets you practise conversations with AI counterparts, and the AI exercises in the modules give feedback on your wording. They are powered by an artificial-intelligence language model from a third-party provider (Anthropic).']),
      ...(MENTOR_ON ? [`**Two separate allowances.** HIT Mentor (questions about your own situations) uses **HIT Mentor messages**. The Arena (AI role-plays with a score) uses **Arena tokens**. One message or one token is one AI reply; in the Arena, each message you send uses one token and each feedback report you ask for uses ${REPORT_TOKENS} tokens (a report needs at least ${MIN_REPORT_TURNS} of your messages first). HIT Mentor messages cannot be used in the Arena, and Arena tokens cannot be used for HIT Mentor.`] : [`**Arena tokens.** The Arena (AI role-plays with a score) uses **Arena tokens**. One token is one AI reply: each message you send uses one token and each feedback report you ask for uses ${REPORT_TOKENS} tokens (a report needs at least ${MIN_REPORT_TURNS} of your messages first).`]),
      `**"Say it out loud" exercises.** Each "Say it out loud" exercise in a module you can open (the free Module 1 included) comes with ${SAY_FREE_CHECKS} AI feedback checks on your wording. Each check after that uses 1 Arena token. These are the same tokens you use in the Arena: if you have the Arena (for example with the complete course), every extra check is taken from your Arena tokens and leaves one less for role-plays.${MENTOR_ON ? ' These checks never use HIT Mentor messages.' : ''} Recording yourself and the voice readings are always free.`,
      ...(MENTOR_ON ? ['**Free taster.** Every account can try HIT Mentor with a small number of free HIT Mentor messages (currently 10). The Arena is not part of the free account.'] : ['The Arena is not part of the free account.']),
      `**Model conversations.** Some Arena role-plays have a model conversation: an example talk that scores highly. It becomes available free once you pass that role-play, or after two full attempts at it without a pass. A full attempt is one that got a feedback report, reached the minimum number of your messages needed to pass, and was not stopped early under our rules. After one full attempt without a pass, you can choose to open it for ${MODEL_TOKENS} Arena tokens. Once you open a role-play's model conversation, that role-play becomes practice only for you: you can still play it and get feedback reports, but it can no longer count as your pass for its level. Passes you earned before opening it are kept, and the other role-plays on that level can still count.`,
      `**Hints.** During an Arena role-play you can ask for a hint about your next move, up to ${HINTS_MAX} times per role-play. Each hint takes ${HINT_POINTS} points off that role-play's overall score. Hints are written by AI from the role-play so far and are guidance only.`,
      `**The Arena.** The Arena is available to students who bought the complete course or who bought the Arena on its own (buying the modules one by one does not include the Arena) for **€${ARENA_PRICE}**${LEGAL.smallBusiness ? ' (no VAT is charged under § 19 UStG)' : ''}, paid once through Stripe. Because you can use it right away, you agree at checkout that it starts immediately, and your legal right of withdrawal ends once you start using it. The 14-day money-back guarantee in section 5 applies, even if you have started using it. If the Arena is refunded, its unused tokens end.`,
      `**Arena tokens included.** With the Arena, whether included with the complete course or bought on its own, you get ${ARENA_TOKENS} Arena tokens to use across any of the Arena's scenarios (enough for at least ${ARENA_ROLEPLAYS} complete role-plays, as each role-play uses at most ${MAX_TOKENS_PER_ROLEPLAY} tokens including its feedback report). They are valid for 12 months from the day you receive them; tokens not used by then end. Nothing is charged and no subscription starts. If the complete course is refunded, its unused tokens end too.${MENTOR_ON ? ' Students who bought the complete course before 1 November 2026 keep the HIT Mentor months they were given.' : ''}`,
      `**Extra Arena tokens.** Anyone with an account can buy extra Arena tokens at any time, for the Arena (if you have it) and for extra "Say it out loud" checks: ${TOPUP_MESSAGES} tokens for **€${TOPUP_PRICE}**${LEGAL.smallBusiness ? ' (no VAT is charged under § 19 UStG)' : ''}, paid once through Stripe, with no subscription. Each pack is valid for 12 months from the day you buy it and is added to any tokens you already have. Your tokens are always used oldest first, so the ones that end soonest are used first. Because you can use them right away, you agree at checkout that they start immediately, and your legal right of withdrawal ends once you start using them. The 14-day money-back guarantee in section 5 applies to a pack only if you have not used a single Arena token since buying it. If a pack is refunded, its unused tokens end.`,
      ...(MENTOR_ON ? [
        '**Subscription.** Apart from the free taster, HIT Mentor is available only with the HIT Mentor subscription. The subscription covers HIT Mentor messages only; it does not include Arena tokens. The subscription is not part of the course price.',
        `**Price and payment.** The HIT Mentor subscription costs **€${COACH_MONTHLY_PRICE} per month**${LEGAL.smallBusiness ? ' (no VAT is charged under § 19 UStG, so this is the final price)' : ', including taxes'}. It is paid in advance each month through Stripe, starting on the day you subscribe (or, for earlier buyers who still have included HIT Mentor months, on the day those end). The contract is concluded when Stripe confirms your first payment and we switch on your subscription. You receive a confirmation and an invoice by email every month.`,
        '**Term and cancellation.** The subscription runs month by month and renews automatically until you cancel it. You can cancel at any time, with effect from the end of the month you have already paid for, using the **"Cancel subscription"** button on your dashboard, or by email to us. You keep HIT Mentor until the end of that month and are not charged again. We may end the subscription with one month\'s notice by email. Our right to end it for good cause stays unaffected.',
        '**Fair use.** The subscription includes up to 300 HIT Mentor messages per billing month, and a daily limit, so that the service stays fast and affordable for everyone. Unused messages do not carry over. If a renewal payment fails, Stripe tries again for a short period; if it still fails, the subscription ends.',
        '**Price changes.** We may change the monthly price for the future, for example if our costs for the AI provider change. We will tell you by email at least 6 weeks before the change applies. If you do not agree, you can cancel before the new price applies; your price stays the same until then.',
      ] : []),
      ...(MENTOR_ON ? ['HIT Mentor is a **learning aid only**. Its answers are generated automatically, can be incomplete, wrong or unsuitable for your situation, and are not reviewed by a person before you see them. Section 8 applies to HIT Mentor in full. Check anything important before relying on it.'] : ['The AI counterparts in the Arena and the AI feedback are a **learning aid only**. They are generated automatically, can be incomplete, wrong or unsuitable for your situation, and are not reviewed by a person before you see them. Section 8 applies to them in full. Check anything important before relying on it.']),
      ...(MENTOR_ON ? ['Do not enter sensitive personal data into HIT Mentor, such as health information, other people\'s confidential information, or trade secrets. Use made-up names where you can.'] : ['Do not enter sensitive personal data into the Arena or the AI exercises, such as health information, other people\'s confidential information, or trade secrets. Use made-up names where you can.']),
      ...(MENTOR_ON ? ['We may improve and change HIT Mentor, for example by using a newer AI model. If we stop offering HIT Mentor, your subscription ends at the end of the month you have paid for and you are not charged again; any amount you paid for a period after that is refunded. HIT Mentor is not an essential part of the course; the course itself remains available as described in section 4.'] : []),
    ],
  },
  {
    id: 'conduct',
    title: '11. Using the platform fairly',
    body: [
      'Do not misuse the platform. In particular, do not upload or send anything unlawful, offensive or harmful; do not try to get around payment, security or usage limits; and do not overload or attack the platform.',
      'If you send us feedback, ideas or a testimonial, you allow us to use it to improve the course. We will only publish your name or testimonial with your permission.',
    ],
  },
  {
    id: 'community',
    title: '12. The members\' community',
    body: [
      `The community is a discussion area inside H.I.T. Academy where members can talk to each other. It is open to members who have bought at least one module or the complete course${MENTOR_ON ? ', or who have an active HIT Mentor subscription' : ''}. It is a free extra: it is not part of what you pay for, and we may change it or close it at any time. If we close it, we will tell members at least 4 weeks before, where reasonable.`,
      'Before your first post you choose a display name and agree to these community rules. You can also add a profile photo, and change your name or photo at any time. Your display name, your photo and everything you post can be read by all other members. Your email address is never shown. The community rules apply to your name and photo too: do not pretend to be someone else, and only upload a picture you have the right to use.',
      '**Community rules.** When you post, you agree to:',
      { list: [
        'be respectful: disagree with ideas, never attack people; no insults, harassment, threats, or discrimination of any kind;',
        'keep it professional: no strong swearing, no sexual or violent content, and nothing that is unlawful;',
        'protect confidential information: do not share trade secrets, confidential details of your employer, clients or colleagues, or other people\'s personal data. Change names and leave out details that identify someone;',
        'not advertise, sell, recruit, or post links to paid offers, and not copy course materials into the community;',
        'share experience, not professional advice. Posts by other members are their personal opinions. They are not checked by us and are not legal, financial, psychological or medical advice (see section 8).',
      ] },
      'You remain responsible for what you post, and you confirm that you have the right to share it. You allow us to show your posts to other members for as long as the community exists. You can edit or delete your own posts at any time.',
      `**Reporting.** Every post has a "Report" button. You can also report content by email to ${LEGAL.email} (our contact point for the community, including for authorities). Please say which post you mean and why you think it breaks the rules or the law. We review every report, act quickly on content that is clearly illegal, and tell you the outcome.`,
      '**Moderation.** We do not check posts before they appear. We may remove a post or a profile photo, close a conversation for replies, or stop a member from posting, if content breaks these rules or the law. A post with certain strong swear words is held back automatically, and you are asked to rephrase it; all other decisions are made by a person. When we remove your post or photo, or stop you from posting, we tell you which rule it broke and why. If you disagree, reply to that message: we will look at the decision again. You can also use an out-of-court dispute settlement body certified under the EU Digital Services Act, or go to court.',
      'Stopping you from posting does not affect your access to the course. For a serious or repeated breach, section 13 applies.',
    ],
  },
  {
    id: 'termination',
    title: '13. Suspension and ending your account',
    body: [
      'You can ask us to close your account at any time by writing to us. Closing your account ends your access. The purchase price is not refunded, except where the law requires it.',
      'We may suspend or close your account if you seriously break these Terms, in particular sections 2 (account sharing), 6 (copyright), 11 (fair use) or 12 (community rules), or if you do not pay. Where reasonable, we will warn you first and give you a chance to fix the problem. If we close your account for a serious breach, you are not entitled to a refund.',
      'Your statutory rights, including the right to terminate for good cause, are not affected.',
    ],
  },
  {
    id: 'liability',
    title: '14. Our liability',
    body: [
      'We are liable without limitation for damage caused intentionally or through gross negligence, for injury to life, body or health, under the German Product Liability Act (Produkthaftungsgesetz), and where we have given a guarantee.',
      'For slight negligence we are only liable if we breach an essential contractual obligation, meaning an obligation that makes proper performance of the contract possible in the first place and on which you may regularly rely. In that case our liability is limited to the damage that is typical and foreseeable for this kind of contract.',
      `Otherwise, our liability for slight negligence is excluded. In particular, we are not liable for decisions you make, or results you get, by applying what you learned in the course${MENTOR_ON ? ' or from HIT Mentor' : ', the Arena or the AI feedback'} (see sections 7 to 10).`,
      'These limits also apply to our employees, representatives and the people we work with.',
      'Your statutory rights for defects in digital products (§§ 327 ff. BGB) are not affected.',
    ],
  },
  {
    id: 'privacy',
    title: '15. Your personal data',
    body: [
      `We process your personal data (name, email, payment confirmation, course progress, quiz results, messages to us, ${MENTOR_ON ? 'HIT Mentor conversations' : 'Arena role-plays'}, and your community display name and posts) to provide the course, in line with the EU General Data Protection Regulation (GDPR). Details, including your rights and the service providers we use (such as Supabase for accounts, Stripe for payments, Vercel for hosting and Anthropic for ${MENTOR_ON ? 'HIT Mentor' : 'the AI features'}), are in our **Privacy Policy**, linked at the bottom of every page.`,
      'We record when you accepted these Terms, and which version you accepted, so that we can show that you agreed to them.',
    ],
  },
  {
    id: 'changes',
    title: '16. Changes to these Terms',
    body: [
      'We may change these Terms for good reason, for example because of new laws or court decisions, new features, or changes to the platform. We will tell you about any change by email or on the platform at least 4 weeks before it takes effect.',
      'If you do not agree, you can object or close your account. Changes do not affect the main things you paid for (the course content and your access) without your agreement. If you keep using the platform after the change takes effect without objecting, the new Terms apply. We will remind you of this in our notice.',
    ],
  },
  {
    id: 'law',
    title: '17. Governing law, disputes and final provisions',
    body: [
      'German law applies, excluding the UN Convention on Contracts for the International Sale of Goods (CISG). If you are a consumer living in another country, you also keep the protection of the mandatory consumer laws of that country.',
      `If you are a merchant (Kaufmann), a legal entity under public law, or have no general place of jurisdiction in Germany, the exclusive place of jurisdiction is ${LEGAL.court}, Germany.`,
      'We are not willing or obliged to take part in dispute resolution proceedings before a consumer arbitration board. Please contact us directly with any complaint. We will do our best to solve it.',
      'If any part of these Terms is invalid, the rest remains valid. The statutory rules apply in place of the invalid part.',
    ],
  },
  {
    id: 'business',
    title: '18. HIT Academy for Business: service level',
    body: [
      'This section applies only to companies and other businesses that buy team seats (HIT Academy for Business). It adds to the rest of these Terms. For individual students, section 4 applies.',
      '**Availability target.** We aim for the platform to be available at least 99% of the time in each calendar month. This is a target, not a guarantee, and no compensation is due if it is not met. Planned maintenance is announced at least 48 hours before and, where we can, done outside 07:00 to 20:00 German time on working days. Announced maintenance, outages of the AI providers named in section 4, problems with your own network or devices, and events outside our reasonable control do not count against the target.',
      `**Support.** Write to ${LEGAL.email}. We reply within 1 working day (Monday to Friday, excluding public holidays in Hesse). If the platform is not working for your team, we aim to reply within 4 working hours.`,
      '**Liability.** Section 14 applies, with this addition: for slight negligence, our total liability in each contract year is limited to the fees you paid for your team seats in the 12 months before the event that caused the damage. This does not limit our liability for intent, gross negligence, or injury to life, body or health.',
    ],
  },
  {
    id: 'withdrawal-info',
    title: 'Withdrawal information',
    body: [
      '**Right of withdrawal.** You have the right to withdraw from this contract within 14 days without giving any reason. The withdrawal period is 14 days from the day the contract is concluded.',
      `To exercise your right of withdrawal, you must inform us (${LEGAL.entity}, ${LEGAL.address}, email: ${LEGAL.email}) of your decision to withdraw from this contract by a clear statement, for example a letter sent by post or an email. You may use the model withdrawal form below, but you do not have to.`,
      'To meet the withdrawal deadline, it is sufficient for you to send your notice of withdrawal before the withdrawal period has expired.',
      '**Effects of withdrawal.** If you withdraw from this contract, we will reimburse all payments we received from you without undue delay and in any event within 14 days of the day we are informed of your decision to withdraw. We will use the same means of payment you used for the original transaction, unless you have expressly agreed otherwise. You will not be charged any fees for this reimbursement.',
      ...(MENTOR_ON ? ['**HIT Mentor subscription.** If you asked us to start the HIT Mentor subscription during the withdrawal period, you must pay us an amount which is in proportion to what has been provided until you have informed us of your withdrawal, in comparison with the full coverage of the contract.'] : []),
      '**Early expiry of the right of withdrawal.** Your right of withdrawal for a contract for digital content not supplied on a physical medium expires when we have begun to perform the contract (unlock your access), after you have expressly agreed that we begin before the end of the withdrawal period and have acknowledged that you thereby lose your right of withdrawal, and we have confirmed this to you.',
      '**Model withdrawal form** (complete and return this form only if you wish to withdraw from the contract):',
      { list: [
        `To: ${LEGAL.entity}, ${LEGAL.address}, ${LEGAL.email}`,
        `I/We (*) hereby give notice that I/We (*) withdraw from my/our (*) contract for the supply of the following digital content (*) / for the provision of the following service (*): Negotiation & Conflict Resolution, self-paced online course: complete course (*) / Module no. ___ (*)${MENTOR_ON ? ' / HIT Mentor subscription (*)' : ''}`,
        'Ordered on (*) / received on (*):',
        'Name of consumer(s):',
        'Address of consumer(s):',
        'Signature of consumer(s) (only if this form is sent on paper):',
        'Date:',
        '(*) Delete as appropriate.',
      ] },
    ],
  },
]
