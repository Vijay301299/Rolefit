// Edit the questions in quotes or add another quoted question followed by a comma.
// For a new skill, use the display name from synonyms.js as the key.
// These prompts are for practice. No answers are inserted into a user's notes.
export const skillQuestions = {
  'SAP CO': 'Which transactions did you use or practise, and what did each one show?',
  'SAP FI': 'How would you trace a posting back to its source document?',
  'SAP FICO': 'How would you explain the link between a financial posting and a cost centre?',
  'Excel': 'Which formula or feature would you choose, and how would you check the result?',
  'Power BI': 'How would you check whether a dashboard agrees with its source data?',
  'SQL': 'How would you check for duplicate records before calculating totals?',
  'Tally': 'Which voucher type would you use for a supplier invoice, and why?',
  'Bank reconciliation': 'How would you investigate an entry missing from the bank statement?',
  'General ledger': 'How would you trace a ledger balance to the entries behind it?',
  'Accounts payable': 'What would you check before processing a supplier invoice?',
  'Accounts receivable': 'How would you handle a receipt without an invoice reference?',
  'GST': 'Which details would you verify on a GST invoice?',
  'Variance analysis': 'How would you separate a price difference from a quantity difference?',
  'Costing': 'How would you decide which costs belong to a product?',
  'Budgeting': 'Which assumptions would you check before preparing a budget?',
  'Forecasting': 'What would make you revise a forecast?',
}

export const bank = [
  {topic:'Finance and accounting', questions:[
    'How does a credit purchase affect the accounts?',
    'What is the difference between a trial balance and a balance sheet?',
    'Why can a profitable business run short of cash?',
    'How would you investigate a duplicate supplier payment?',
    'How do accruals differ from payments made in advance?',
    'What would you check if a vendor statement and your ledger disagreed?',
    'What is the difference between GST and TDS?',
  ]},
  {topic:'Costing', questions:[
    'How do fixed and variable costs behave as output changes?',
    'How would you distinguish a direct cost from an overhead?',
    'How would you choose a basis for allocating factory rent?',
    'What can cause actual material cost to differ from standard cost?',
    'What is contribution and how does it help you find the break-even point?',
    'When would you use job costing instead of process costing?',
    'How would you compare the cost of making a part with buying it?',
  ]},
  {topic:'For freshers', questions:[
    'Which classroom assignment or personal project best shows how you check your work?',
    'How would you explain a spreadsheet error to someone who does not use Excel?',
    'What would you do if you were unsure how to record a transaction?',
    'How would you approach a finance task in software you have only studied?',
  ]},
]
export const sample = {
  question:bank[1].questions[1],
  answer:'A direct cost can be traced to a particular product. The wood used to make a desk is a direct cost. Rent for a workshop shared by several products is an overhead. I would choose a reasonable way to share that rent across the products, such as the space each uses.'
}
