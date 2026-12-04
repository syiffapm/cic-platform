/**
 * One plain-language dictionary for technical terms, used by every portal (tooltip "?" icons).
 * Myanmar text comes from the translation layer like every other UI string.
 */
export const GLOSSARY = {
  par30: { term: 'PAR30', text: 'Portfolio at risk: the share of money lent that is more than 30 days late.' },
  npl: { term: 'NPL', text: 'Non-performing loans: loans that are seriously late (usually 90 days or more) and unlikely to be repaid on time.' },
  ews: { term: 'Early warning (EWS)', text: 'Automatic alerts when an institution or area shows signs of growing risk.' },
  overIndebted: { term: 'Over-indebtedness', text: 'A borrower with 3 or more active loans, or whose repayments take more than half of their income.' },
  creditGrade: { term: 'Credit grade', text: 'A score from CIC summarising how reliably a person has repaid loans.' },
  noHit: { term: 'No-hit', text: 'A credit check where CIC holds no loan history for the person yet.' },
  purposeCode: { term: 'Purpose code', text: 'The reason a lender gives for checking a report (new loan, review, collection). Every check must have one.' },
  dq: { term: 'Data quality score', text: 'How complete and correct an institution’s monthly data is: rows accepted out of rows sent.' },
  ruleSet: { term: 'Rule set', text: 'A versioned group of rules (limits, warnings, scores) that CIC applies; every change is approved and recorded.' },
  coverage: { term: 'Reporting coverage', text: 'How many licensed microfinance institutions send their loan data on time.' },
  disputeSla: { term: 'Dispute service standard', text: 'Disputes must be answered within the agreed number of working days.' },
  reporting24h: { term: '24-hour reporting', text: 'New loans must be reported to CIC within 24 hours so other lenders see them before lending again.' },
  revenue: { term: 'Revenue collected', text: 'Fees paid by institutions for credit reports, after credit notes, for the current financial year.' },
  inquiries: { term: 'Credit inquiry', text: 'A lender looking up a person’s credit report, with the person’s consent.' },
  borrowers: { term: 'Borrowers covered', text: 'People with at least one active loan recorded in CIC.' },
  portfolio: { term: 'Gross portfolio', text: 'Total amount still owed on all active microfinance loans.' },
  verified: { term: 'Verified', text: 'Figure taken from data that passed validation and was approved.' },
  estimate: { term: 'Estimate', text: 'Figure projected or based on incomplete data; it may change.' },
};

export const gloss = (id) => GLOSSARY[id];
