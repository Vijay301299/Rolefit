// Rolefit mock interview question bank. Edit the entries below.
// Keep each id unique and stable. Use a group from questionGroups and a level
// of "fresher" or "experienced". Prefer skill names already in synonyms.js.
//
// For each expected point, replace "TO REVIEW" with one idea in your own words.
// Put alternative wording for that same idea inside the synonyms brackets,
// for example ["first alternative", "second alternative"]. Keep 3 to 5 points
// and 1 or 2 follow-ups per question. Unreviewed points must never be graded.
// Never add a candidate's personal answers here. This file is public.

export const questionGroups = [
  "About you", "Basics", "Costing", "Audit", "GST", "Tax",
  "SAP and Excel", "Behavioural", "Resume-based",
]

export const questions = [
  {
    id: "about-introduction",
    question: "Tell me about yourself.",
    group: "About you",
    skillTags: ["Communication"],
    level: "fresher",
    expectedPoints: [
      { point: "TO REVIEW", synonyms: [] },
      { point: "TO REVIEW", synonyms: [] },
      { point: "TO REVIEW", synonyms: [] },
    ],
    whatThisChecks: "Can you connect your background to the work you want to do?",
    hint: "Start with your current focus, pick one relevant experience and explain why this role interests you.",
    followUps: [
      "Which part of your studies or work best prepared you for this role?",
      "What would you like to learn next?",
    ],
  },
  {
    id: "about-why-hire",
    question: "Why should we hire you?",
    group: "About you",
    skillTags: ["Communication"],
    level: "fresher",
    expectedPoints: [
      { point: "TO REVIEW", synonyms: [] },
      { point: "TO REVIEW", synonyms: [] },
      { point: "TO REVIEW", synonyms: [] },
    ],
    whatThisChecks: "Can you support a claim about your strengths with evidence?",
    hint: "Choose a requirement from the job, describe a real example and explain your own contribution.",
    followUps: [
      "What did you do personally in that example?",
      "How did you check the quality of your work?",
    ],
  },
  {
    id: "about-company-benefit",
    question: "What can you do that benefits the company?",
    group: "About you",
    skillTags: ["Problem solving", "Communication"],
    level: "fresher",
    expectedPoints: [
      { point: "TO REVIEW", synonyms: [] },
      { point: "TO REVIEW", synonyms: [] },
      { point: "TO REVIEW", synonyms: [] },
    ],
    whatThisChecks: "Can you explain how a specific contribution could help a team?",
    hint: "Pick a task from the role, describe how you would approach it and say how you would check whether it helped.",
    followUps: [
      "What would you need to learn about the company before you started?",
      "Who would benefit from the change and how would you know?",
    ],
  },
  {
    id: "basics-accounting",
    question: "What is accounting?",
    group: "Basics",
    skillTags: ["Accounting", "Financial accounting"],
    level: "fresher",
    expectedPoints: [
      { point: "TO REVIEW", synonyms: [] },
      { point: "TO REVIEW", synonyms: [] },
      { point: "TO REVIEW", synonyms: [] },
    ],
    whatThisChecks: "Can you explain the purpose of accounting in everyday language?",
    hint: "Give a short definition, illustrate it with one transaction and explain who uses the information.",
    followUps: [
      "How would you explain the difference between bookkeeping and accounting?",
      "What decision could someone make using accounting information?",
    ],
  },
  {
    id: "basics-golden-rules",
    question: "Explain the golden rules of accounting.",
    group: "Basics",
    skillTags: ["Accounting", "Double entry bookkeeping", "Journal entries"],
    level: "fresher",
    expectedPoints: [
      { point: "TO REVIEW", synonyms: [] },
      { point: "TO REVIEW", synonyms: [] },
      { point: "TO REVIEW", synonyms: [] },
      { point: "TO REVIEW", synonyms: [] },
    ],
    whatThisChecks: "Can you apply the rules to a transaction and explain your reasoning?",
    hint: "Take each account type in turn. State its rule, then work through a simple journal entry.",
    followUps: [
      "How would you classify the accounts in your example?",
      "Why did you debit one account and credit the other?",
    ],
  },
  {
    id: "audit-company-review",
    question: "When you audit a company, what will you notice?",
    group: "Audit",
    skillTags: ["Audit", "Internal audit", "Internal controls"],
    level: "fresher",
    expectedPoints: [
      { point: "TO REVIEW", synonyms: [] },
      { point: "TO REVIEW", synonyms: [] },
      { point: "TO REVIEW", synonyms: [] },
      { point: "TO REVIEW", synonyms: [] },
    ],
    whatThisChecks: "Can you prioritise what to examine and explain how you would verify a concern?",
    hint: "Choose an area to examine, explain why it matters and describe how you would investigate an exception.",
    followUps: [
      "Which records would you compare first, and why?",
      "What would you do if the records disagreed?",
    ],
  },
  {
    id: "gst-cash-ledger-purchase-bills",
    question: "How is GST paid from the electronic cash ledger, and how do purchase bills appear in GSTR-2B and GSTR-3B?",
    group: "GST",
    skillTags: ["GST", "GST returns", "GST reconciliation", "Input tax credit", "GSTR-2B", "GSTR-3B"],
    level: "fresher",
    expectedPoints: [
      { point: "TO REVIEW", synonyms: [] },
      { point: "TO REVIEW", synonyms: [] },
      { point: "TO REVIEW", synonyms: [] },
      { point: "TO REVIEW", synonyms: [] },
      { point: "TO REVIEW", synonyms: [] },
    ],
    whatThisChecks: "Can you distinguish the payment process from the way purchase information is reported?",
    hint: "Explain the payment step separately. Then trace a purchase bill and compare the detail visible in each form.",
    followUps: [
      "How would you check whether a payment had been applied to the intended liability?",
      "What would you check if a purchase bill were missing from GSTR-2B?",
    ],
  },
  {
    id: "tax-direct-indirect",
    question: "What is the difference between direct and indirect tax?",
    group: "Tax",
    skillTags: ["Taxation", "Income tax", "Direct tax", "Indirect tax"],
    level: "fresher",
    expectedPoints: [
      { point: "TO REVIEW", synonyms: [] },
      { point: "TO REVIEW", synonyms: [] },
      { point: "TO REVIEW", synonyms: [] },
    ],
    whatThisChecks: "Can you compare two types of tax and explain the distinction with examples?",
    hint: "Define each type, compare who pays and who bears the cost, then give one example of each.",
    followUps: [
      "How would you classify income tax and GST, and why?",
      "In your indirect tax example, who sends the payment to the government?",
    ],
  },
]

// Fixed session prompts. These have no technical skill tags. They must never
// be used to claim coverage of a missing skill. Edit the text here.
// The resume prompt is displayed next to an actual line from the draft.
function prompt(id, group, question, whatThisChecks, hint, followUp) {
  return {
    id, group, question, whatThisChecks, hint, level: "fresher", skillTags: [],
    expectedPoints: Array.from({length: 3}, () => ({point: "TO REVIEW", synonyms: []})),
    followUps: [followUp],
  }
}

export const sessionPrompts = {
  role: prompt("role-priorities", "Basics",
    "Which responsibility in this role would you focus on first, and why?",
    "How you understand the role and choose priorities.",
    "Pick one responsibility, explain why it matters and describe your first step.",
    "What would you clarify with your manager?"),
  approach: prompt("role-checks", "Basics",
    "How would you check your work before handing a task over to a colleague?",
    "How you check quality and explain your process.",
    "Choose a task, describe a check and say what you would do if you found a problem.",
    "What would you record for the next person?"),
  resume: prompt("resume-example", "Resume-based",
    "What example from your own experience or studies best explains this part of your resume?",
    "Whether you can explain what you personally did.",
    "Use the quoted line as a starting point. Say what you did and what you learned.",
    "What would you do differently now?"),
  behaviour: prompt("behaviour-challenge", "Behavioural",
    "Tell me about a time you faced a challenge at work or during your studies. What did you do and what happened?",
    "How you describe a real situation, your responsibility, your actions and the outcome.",
    "Use Situation, Task, Action and Result. A real example from coursework is fine.",
    "What did you learn from that experience?"),
  closing: prompt("closing-questions", "About you",
    "Do you have questions for us?",
    "What you want to understand about the team or role.",
    "Ask about something that matters to you and that the job description leaves open.",
    "What would help you understand the team’s expectations?"),
}
