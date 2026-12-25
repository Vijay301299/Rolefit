// Edit these lists to exclude terms. Use lower case and separate entries with commas.
// Single words here are still allowed INSIDE recognised phrases, e.g. first loss default guarantee.
export const ignoredWords = [
  'review','prepare','resolve','support','maintain','validate','process','record','verify',
  'manage','perform','check','against','per','while','before','first','complete','terms',
  'claim','off','book','co','cross','true','ups','loss','default','calculations','entries',
  'teams','management','analysis','analyses','cost','finance','data','lenders','auditors',
  'debit','credit','and','or','with','for','in','from','the','of','on','to','by','as',
]

// A role after a skill (e.g. GST Executive) is a title, not skill evidence.
export const jobTitles = [
  'accountant','analyst','manager','executive','associate','officer','engineer','developer',
  'administrator','director','lead','intern','assistant','trainee','coordinator','supervisor',
  'controller','architect','professional','designer','clerk','auditor','technician','expert',
  'operator','head','advisor','consultant','specialist','scientist','practitioner','lender',
]

// Skip the whole expression. A separate use of the skill can still count.
export const ignoredPhrases = [
  'Decision making engine', 'Decision making platform', 'Decision making software',
  'Decision making system', 'Leadership team', 'Leadership teams', 'Leadership group',
  'Ownership structure', 'Ownership interest', 'Ownership rights',
  'Finance and accounting operations', 'Accounting discrepancies', 'Accounting entries',
  'Billing runs', 'Billing run',
]
