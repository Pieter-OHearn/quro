import type {
  JurisdictionCode,
  RuleSource,
  PlanningLabels,
  UnemploymentModel,
} from './jurisdiction.js';
import type { AssetClass } from '../domain/exposureClasses.js';
import type { InvestHabitBuyTotal } from '../domain/investHabit.js';

export * from './jurisdiction.js';

export const CURRENCY_CODES = ['EUR', 'GBP', 'USD', 'AUD', 'NZD', 'CAD', 'CHF', 'SGD'] as const;

export type CurrencyCode = (typeof CURRENCY_CODES)[number];

/** A synced exchange rate older than this is reported as stale; it stays in use. */
export const CURRENCY_RATE_STALE_AFTER_HOURS = 48;

export const NUMBER_FORMATS = ['en-US', 'de-DE'] as const;

export type NumberFormatPreference = (typeof NUMBER_FORMATS)[number];

export const DEFAULT_NUMBER_FORMAT: NumberFormatPreference = 'en-US';

export const MIN_PASSWORD_LENGTH = 8;
export const MIN_USER_AGE = 16;
export const MAX_USER_AGE = 100;
export const MIN_RETIREMENT_AGE = 17;
export const MAX_RETIREMENT_AGE = 80;

export const MONTH_ABBREVIATIONS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

export const DEFAULT_EMOJI = {
  goal: '🎯',
  pension: '🏦',
  property: '🏠',
  budgetCategory: '📦',
} as const;

export type BudgetMonth = (typeof MONTH_ABBREVIATIONS)[number];

const NUMBER_FORMAT_SET = new Set<string>(NUMBER_FORMATS);
const BUDGET_MONTH_SET = new Set<string>(MONTH_ABBREVIATIONS);

export function isNumberFormatPreference(value: unknown): value is NumberFormatPreference {
  return typeof value === 'string' && NUMBER_FORMAT_SET.has(value);
}

export function isBudgetMonth(value: unknown): value is BudgetMonth {
  return typeof value === 'string' && BUDGET_MONTH_SET.has(value);
}

export function toBudgetMonthIndex(month: BudgetMonth): number {
  return MONTH_ABBREVIATIONS.indexOf(month);
}

/** Index of a month abbreviation, or -1 when the value is not one. */
export function getMonthAbbreviationIndex(value: string): number {
  return (MONTH_ABBREVIATIONS as readonly string[]).indexOf(value);
}

export function formatBudgetMonthFromDate(date: Date): BudgetMonth {
  return MONTH_ABBREVIATIONS[date.getMonth()] ?? MONTH_ABBREVIATIONS[0];
}

export type User = {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  location: string;
  age: number;
  retirementAge: number;
  baseCurrency: CurrencyCode;
  jurisdiction: import('./jurisdiction.js').JurisdictionCode;
  numberFormat: NumberFormatPreference;
  passwordUpdatedAt: string | null;
  createdAt: string;
};

export type UpdateUserProfileInput = {
  firstName: string;
  lastName: string;
  email: string;
  location: string;
  age: number;
  retirementAge: number;
};

export type UpdateUserPreferencesInput = {
  baseCurrency?: CurrencyCode;
  numberFormat?: NumberFormatPreference;
  jurisdiction?: import('./jurisdiction.js').JurisdictionCode;
};

export type UpdateUserPasswordInput = {
  currentPassword: string;
  nextPassword: string;
};

/** What deleting the account removes (`GET /api/settings/account`). */
export type AccountDeletionPreview = {
  /** Rows that go with the account, per table; tables without rows are absent. */
  rowCounts: Record<string, number>;
  /** Joint accounts, properties and mortgages the partner can see today. */
  sharedWithPartner: number;
  documentCount: number;
  hasPartner: boolean;
};

/**
 * Required to delete the account (`DELETE /api/settings/account`). The password is left out when
 * the operator turned passwords off; a recent sign-in through the provider takes its place.
 */
export type DeleteAccountInput = {
  password?: string;
  confirmEmail: string;
};

export type DeleteAccountResult = {
  documentCount: number;
  /** Documents the store has not removed yet; an operator can retry them. */
  documentsPending: number;
};

// Redeems a one-time code an operator issued with the backend `auth reset-password` command.
export type ResetPasswordInput = {
  code: string;
  nextPassword: string;
};

export const REGISTRATION_MODES = ['closed', 'invite', 'open'] as const;
export type RegistrationMode = (typeof REGISTRATION_MODES)[number];

export type RegistrationPolicy = {
  /** What a sign-up needs right now: an operator-issued code, nothing, or it is not offered. */
  signUp: 'code' | 'open' | 'closed';
  /** True until the first account exists; that account always needs an operator-issued code. */
  setupRequired: boolean;
};

/** What the sign-in and sign-up forms need to know before anyone is signed in. */
export type PublicAuthPolicy = RegistrationPolicy & {
  /** The provider's button label, or null when single sign-on is not set up. */
  singleSignOn: { name: string } | null;
  /**
   * False when the operator turned Quro's own passwords off: the provider is the only way in, and
   * `signUp` is `closed` because the operator creates every account.
   */
  passwordLogin: boolean;
};

/** Whether the account is linked to a sign-in provider, and the name to show for it. */
export type SingleSignOnLink = {
  linked: boolean;
  /** The provider's name when single sign-on is set up on this server. */
  providerName: string | null;
  /** False when passwords are turned off on this server, so no password is asked for. */
  passwordLogin: boolean;
};

export type UserSession = {
  id: string;
  current: boolean;
  userAgent: string | null;
  createdAt: string;
  lastUsedAt: string;
  expiresAt: string;
};

export type PartnerLinkStatus = 'pending' | 'accepted';
export type PartnerLinkRole = 'requester' | 'addressee';

export type PartnerProfile = {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
};

export type PartnerLink = {
  id: number;
  status: PartnerLinkStatus;
  role: PartnerLinkRole;
  createdAt: string;
  partner: PartnerProfile;
};

export type InvitePartnerInput = {
  email: string;
};

export const SAVINGS_ACCOUNT_TYPES = ['Easy Access', 'Term Deposit'] as const;
export type SavingsAccountType = (typeof SAVINGS_ACCOUNT_TYPES)[number];

export type SavingsAccount = {
  id: number;
  name: string;
  bank: string;
  bankingEntityId?: string | null;
  bankingEntityName?: string | null;
  depositGuaranteeScheme?: string | null;
  depositGuaranteeCap?: number | null;
  depositGuaranteeCurrency?: CurrencyCode | null;
  bankingEntityConfirmedAt?: string | null;
  balance: number;
  currency: CurrencyCode;
  interestRate: number;
  accountType: SavingsAccountType;
  color: string;
  emoji: string;
  bunqAccountId?: string | null;
  isJoint: boolean;
  userId?: number;
  archivedAt?: string | null;
};

export type BankingEntityOption = {
  id: string;
  name: string;
  scheme: string;
  cap: number;
  currency: CurrencyCode;
  country: string;
};

export type BankingEntityConfirmationInput =
  | { mode: 'known'; entityId: string }
  | {
      mode: 'manual';
      entityName: string;
      scheme: string;
      cap: number;
      currency: CurrencyCode;
    }
  | { mode: 'clear' };

export const SAVINGS_TRANSACTION_TYPES = ['deposit', 'withdrawal', 'interest'] as const;
export type SavingsTransactionType = (typeof SAVINGS_TRANSACTION_TYPES)[number];

export type SavingsTransaction = {
  id: number;
  accountId: number;
  type: SavingsTransactionType;
  amount: number;
  date: string;
  note: string;
  bunqTransactionId?: string | null;
  /** Set on rows that came from a reviewed file import. */
  importId?: number | null;
  importSource?: string | null;
  externalId?: string | null;
};

// ── Ticker Item Types ─────────────────────────────────────────────────────────

export const TICKER_ITEM_TYPES = [
  'equity',
  'fund',
  'etf',
  'adr',
  'trust',
  'warrant',
  'right',
  'unit',
  'preference',
] as const;

export type TickerItemType = (typeof TICKER_ITEM_TYPES)[number];
const TICKER_ITEM_TYPE_SET = new Set<string>(TICKER_ITEM_TYPES);

export const ITEM_TYPE_LABELS: Record<TickerItemType, string> = {
  equity: 'Equity',
  fund: 'Fund',
  etf: 'ETF',
  adr: 'ADR',
  trust: 'Trust',
  warrant: 'Warrant',
  right: 'Right',
  unit: 'Unit',
  preference: 'Preference',
};

export function parseTickerItemType(raw: string | null | undefined): TickerItemType | null {
  if (!raw) return null;
  const normalized = raw.trim().toLowerCase();
  return TICKER_ITEM_TYPE_SET.has(normalized) ? (normalized as TickerItemType) : null;
}

export function formatItemType(raw: string | null | undefined): string {
  if (!raw) return '';
  const key = parseTickerItemType(raw);
  return key ? ITEM_TYPE_LABELS[key] : raw.trim();
}

export type TickerLookupExchange = {
  name: string;
  acronym: string;
  mic: string;
  country: string | null;
  countryCode: string;
  city: string;
  website: string;
};

export type TickerLookupResult = {
  name: string;
  symbol: string;
  itemType: TickerItemType | null;
  sector: string | null;
  industry: string | null;
  exchange: TickerLookupExchange | null;
  currentPrice?: number | null;
  currency?: string | null;
  priceCurrency?: string | null;
  priceUpdatedAt?: string | null;
  eodDate?: string | null;
};

export type StockPriceResult = {
  ticker: string;
  price: number;
  currency: string;
  tradeLast: string | null;
  eodDate?: string | null;
  priceCurrency?: string | null;
};

export type HoldingPriceSyncIssue = {
  holdingId: number;
  ticker: string;
  reason: string;
};

export type HoldingPriceSyncResult = {
  requestedHoldings: number;
  requestedSymbols: number;
  updatedHoldings: number;
  skippedHoldings: number;
  issues: HoldingPriceSyncIssue[];
  syncedAt: string;
};

// ── Holdings ─────────────────────────────────────────────────────────────────

export type Holding = {
  id: number;
  name: string;
  ticker: string;
  currentPrice: number;
  currency: CurrencyCode;
  sector: string;
  itemType?: TickerItemType | null;
  exchangeMic?: string | null;
  industry?: string | null;
  priceUpdatedAt?: string | null;
  manualPrice?: number | null;
  excludeFromSync?: boolean;
  archivedAt?: string | null;
  /** Set by the person; null while the holding is unclassified. */
  assetClass?: AssetClass | null;
  /** A fund's own risk class (1 to 7), used instead of the default for its asset class. */
  riskClassOverride?: number | null;
};

export const HOLDING_TRANSACTION_TYPES = ['buy', 'sell', 'dividend'] as const;
export type HoldingTransactionType = (typeof HOLDING_TRANSACTION_TYPES)[number];

export type HoldingTransaction = {
  id: number;
  holdingId: number;
  type: HoldingTransactionType;
  shares: number | null;
  /** Price per share of a buy or sell; null on a dividend. */
  price: number | null;
  /** The money a dividend paid; null on a buy or sell. */
  amount: number | null;
  date: string;
  note: string;
};

export type HoldingPriceHistoryEntry = {
  id: number;
  userId: number;
  holdingId: number;
  eodDate: string;
  closePrice: number;
  priceCurrency: string;
  syncedAt: string;
};

export type Property = {
  id: number;
  address: string;
  propertyType: string;
  purchasePrice: number;
  /** `YYYY-MM-DD`; history leaves the property out before it. Null when not recorded. */
  purchaseDate: string | null;
  /** The latest valuation by date, or the entered value while the property has none. */
  currentValue: number;
  mortgageId: number | null;
  monthlyRent: number;
  currency: CurrencyCode;
  emoji: string | null;
  isJoint: boolean;
  userId?: number;
  archivedAt?: string | null;
  /** Derived on the server: the linked active mortgage's outstanding balance, in full; 0 without one. */
  debt: number;
  /** Derived on the server: the whole property's value less `debt`; negative equity is kept. */
  totalEquity: number;
  /** Derived on the server: what the property adds to net worth, each side at its household share. */
  equity: number;
};

/** The fields of a property the server derives, never sent by a client. */
export type PropertyDerivedField = 'debt' | 'totalEquity' | 'equity';

/** A property's ledger records what happens to the asset; repayments belong to its mortgage. */
export const PROPERTY_TRANSACTION_TYPES = ['valuation', 'rent_income', 'expense'] as const;
export type PropertyTransactionType = (typeof PROPERTY_TRANSACTION_TYPES)[number];

export type PropertyTransaction = {
  id: number;
  propertyId: number;
  type: PropertyTransactionType;
  amount: number;
  date: string;
  note: string;
};

export const PENSION_POT_TYPES = [
  'Workplace Pension',
  'Personal Pension',
  'State Pension',
  'Other',
] as const;
export type PensionPotType = (typeof PENSION_POT_TYPES)[number];

export type PensionPot = {
  id: number;
  name: string;
  provider: string;
  type: PensionPotType;
  balance: number;
  currency: CurrencyCode;
  employeeMonthly: number;
  employerMonthly: number;
  investmentStrategy: string | null;
  metadata: Record<string, string>;
  color: string | null;
  emoji: string | null;
  notes: string;
  archivedAt?: string | null;
};

export const PENSION_TRANSACTION_TYPES = ['contribution', 'fee', 'annual_statement'] as const;
export type PensionTransactionType = (typeof PENSION_TRANSACTION_TYPES)[number];

export type PensionTransaction = {
  id: number;
  potId: number;
  type: PensionTransactionType;
  amount: number;
  taxAmount: number;
  date: string;
  note: string;
  isEmployer: boolean | null;
};

export type PdfDocument = {
  fileName: string;
  mimeType: 'application/pdf';
  sizeBytes: number;
  uploadedAt: string;
};

export type PensionStatementDocument = PdfDocument & {
  id: number;
  transactionId: number;
  potId: number;
};

export type PayslipDocument = PdfDocument;

export type PensionImportStatus =
  'queued' | 'processing' | 'ready_for_review' | 'failed' | 'committed' | 'expired' | 'cancelled';

export type PensionImportConfidenceLabel = 'high' | 'medium' | 'low';

export type PensionImportCollisionWarning = {
  existingTransactionId: number;
  reason: string;
};

export type AppCapabilityReason =
  'worker_unavailable' | 'worker_stale' | 'parser_unhealthy' | 'not_configured';

/**
 * How far a feature is supported. A `stable` feature keeps working across upgrades; an
 * `experimental` one may change or be removed in a minor release.
 */
export type AppCapabilityLifecycle = 'stable' | 'experimental';

export type AppCapabilityStatus = {
  enabled: boolean;
  reason: AppCapabilityReason | null;
  message: string;
  lifecycle: AppCapabilityLifecycle;
  checkedAt: string;
};

export type AppCapabilities = {
  pensionStatementImport: AppCapabilityStatus;
  bunq: AppCapabilityStatus;
  documents: AppCapabilityStatus;
};

/** Whether the household holds the records a useful dashboard needs. */
export type SetupProgress = {
  /** A savings account, holding, pension pot, property, mortgage or debt, archived or not. */
  hasAccount: boolean;
  /**
   * A ledger row: a savings, holding, pension, property or mortgage transaction, a debt payment,
   * a payslip or a budget transaction.
   */
  hasTransaction: boolean;
};

export type PensionStatementImport = {
  id: number;
  potId: number;
  status: PensionImportStatus;
  fileName: string;
  mimeType: 'application/pdf';
  sizeBytes: number;
  fileHashSha256: string;
  statementPeriodStart: string | null;
  statementPeriodEnd: string | null;
  languageHints: string[];
  modelName: string | null;
  modelVersion: string | null;
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
  expiresAt: string;
  committedAt: string | null;
  totalRows?: number;
  deletedRows?: number;
  activeRows?: number;
};

export type PensionStatementImportSummary = Pick<
  PensionStatementImport,
  | 'id'
  | 'potId'
  | 'status'
  | 'fileName'
  | 'errorMessage'
  | 'createdAt'
  | 'updatedAt'
  | 'totalRows'
  | 'deletedRows'
  | 'activeRows'
> & {
  potName: string;
  potProvider: string;
  potEmoji: string;
};

export type PensionStatementImportFeedItem = {
  import: PensionStatementImport;
  pot: {
    id: number;
    name: string;
    provider: string;
    emoji: string | null;
  };
};

export type PensionStatementImportRow = {
  id: number;
  importId: number;
  rowOrder: number;
  type: PensionTransaction['type'];
  amount: number;
  taxAmount: number;
  date: string;
  note: string;
  isEmployer: boolean | null;
  confidence: number;
  confidenceLabel: PensionImportConfidenceLabel;
  evidence: Array<{ page: number | null; snippet: string }>;
  isDerived: boolean;
  isDeleted: boolean;
  collisionWarning: PensionImportCollisionWarning | null;
  committedTransactionId: number | null;
  editedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export const MORTGAGE_RATE_TYPES = ['Fixed', 'Variable'] as const;
export type MortgageRateType = (typeof MORTGAGE_RATE_TYPES)[number];

export const MORTGAGE_REPAYMENT_TYPES = ['Annuity', 'Linear'] as const;
export type MortgageRepaymentType = (typeof MORTGAGE_REPAYMENT_TYPES)[number];

export type Mortgage = {
  id: number;
  /** The property this mortgage is linked to, read from that property; null when unlinked. */
  linkedPropertyId: number | null;
  propertyAddress: string | null;
  /** The linked property's current value; loan-to-value and equity use it. */
  propertyValue: number | null;
  lender: string;
  currency: CurrencyCode;
  originalAmount: number;
  outstandingBalance: number;
  monthlyPayment: number;
  interestRate: number;
  rateType: MortgageRateType;
  repaymentType: MortgageRepaymentType;
  /** `YYYY-MM`, `YYYY-MM-DD` or free text such as `N/A`; null when never set. */
  fixedUntil: string | null;
  termYears: number;
  startDate: string;
  endDate: string;
  overpaymentLimit: number;
  isJoint: boolean;
  userId?: number;
  archivedAt?: string | null;
};

/** A mortgage's ledger records what happens to the loan; valuations belong to its property. */
export const MORTGAGE_TRANSACTION_TYPES = ['repayment', 'rate_change'] as const;
export type MortgageTransactionType = (typeof MORTGAGE_TRANSACTION_TYPES)[number];

export type MortgageTransaction = {
  id: number;
  mortgageId: number;
  type: MortgageTransactionType;
  amount: number;
  interest: number | null;
  principal: number | null;
  date: string;
  note: string;
  fixedYears: number | null;
  /** The principal a repayment could not apply because the balance reached zero. */
  unappliedPrincipal?: number;
};

export const DEBT_TYPES = [
  'car_loan',
  'student_loan',
  'personal_loan',
  'credit_card',
  'overdraft',
  'other',
] as const;

export type DebtType = (typeof DEBT_TYPES)[number];

export type Debt = {
  id: number;
  name: string;
  type: DebtType;
  lender: string;
  originalAmount: number;
  remainingBalance: number;
  currency: CurrencyCode;
  interestRate: number;
  monthlyPayment: number;
  startDate: string;
  endDate: string | null;
  color: string;
  emoji: string;
  notes: string | null;
  archivedAt?: string | null;
};

export type DebtPayment = {
  id: number;
  debtId: number;
  date: string;
  amount: number;
  principal: number;
  interest: number;
  note: string;
};

export type Payslip = {
  id: number;
  employmentId: number | null;
  month: string;
  date: string;
  gross: number;
  tax: number;
  pension: number;
  net: number;
  bonus: number | null;
  currency: CurrencyCode;
  document: PayslipDocument | null;
};

export type SalaryHistory = {
  id: number;
  year: number;
  annualSalary: number;
  currency: CurrencyCode;
};

export const GOAL_TYPES = [
  'savings',
  'salary',
  'invest_habit',
  'portfolio',
  'net_worth',
  'annual',
] as const;

export type GoalType = (typeof GOAL_TYPES)[number];

export const GOAL_SOURCE_TYPES = [
  'manual',
  'salary_latest_gross',
  'savings_account',
  'portfolio_total',
  'net_worth_total',
  'invest_habit_buys',
] as const;

export type GoalSourceType = (typeof GOAL_SOURCE_TYPES)[number];

export type Goal = {
  id: number;
  type?: GoalType | null;
  sourceType: GoalSourceType;
  sourceId?: number | null;
  name: string;
  emoji: string | null;
  currentAmount: number;
  targetAmount: number;
  deadline: string;
  year?: number | null;
  category: string;
  monthlyContribution: number;
  monthlyTarget?: number | null;
  monthsCompleted?: number | null;
  totalMonths?: number | null;
  unit?: string | null;
  color: string;
  notes: string;
  currency: CurrencyCode;
  startMonth?: string | null;
  missedMonths?: string[] | null;
};

export type BudgetCategory = {
  currency: CurrencyCode;
  currencyNeedsReview: boolean;
  id: number;
  name: string;
  emoji: string;
  budgeted: number;
  spent: number;
  color: string;
  month: BudgetMonth;
  year: number;
  expenseClass: ExpenseClass;
  expenseClassConfirmed: boolean;
};

export type BudgetTransaction = {
  currency: CurrencyCode;
  currencyNeedsReview: boolean;
  sourceAmount?: number | null;
  sourceCurrency?: CurrencyCode | null;
  id: number;
  categoryId: number;
  description: string;
  amount: number;
  date: string;
  merchant: string;
  bunqTransactionId?: string | null;
  importId?: number | null;
  importSource?: string | null;
  externalId?: string | null;
  sourceProvider?: string | null;
  sourceAccountId?: string | null;
  sourceAccountName?: string | null;
  sourceAccountType?: 'BANK' | 'JOINT' | 'SAVINGS' | string | null;
};

export type NetWorthSnapshot = {
  id: number;
  month: string;
  year: number;
  /** The as-of date of the point (`YYYY-MM-DD`, UTC): a month end, a day, or today. */
  date: string;
  totalValue: number;
  currency: CurrencyCode;
  isEstimated: boolean;
};

/**
 * Ranges of `GET /api/dashboard/net-worth?range=`. `1m` is one point per day for the last 30
 * days; `6m` and `1y` are month-end points for the last 6 or 12 months plus today; `all` is
 * month-end points from the household's first dated record, at most 30 years back.
 */
export const NET_WORTH_RANGES = ['1m', '6m', '1y', 'all'] as const;
export type NetWorthRange = (typeof NET_WORTH_RANGES)[number];
/** The range answered when none is given; `/api/dashboard/summary` always uses it. */
export const DEFAULT_NET_WORTH_RANGE: NetWorthRange = '6m';

/**
 * The point the dashboard's "year to date" change measures from, in `/api/dashboard/summary`:
 * the previous year end (`previous-year-end`) when the household has a record before 1 January,
 * otherwise its first point of this year (`first-point`). Null when the household has no record.
 */
export type NetWorthYearStart = {
  from: 'previous-year-end' | 'first-point';
  month: string;
  year: number;
  date: string;
  totalValue: number;
  currency: CurrencyCode;
  isEstimated: boolean;
};

export function isNetWorthRange(value: unknown): value is NetWorthRange {
  return typeof value === 'string' && (NET_WORTH_RANGES as readonly string[]).includes(value);
}

export const EXPENSE_CLASSES = ['essential', 'discretionary', 'employment_linked'] as const;
export type ExpenseClass = (typeof EXPENSE_CLASSES)[number];

export const EMPLOYMENT_TYPES = ['employed', 'self_employed', 'other'] as const;
export type EmploymentType = (typeof EMPLOYMENT_TYPES)[number];

export type Employment = {
  id: number;
  employerName: string | null;
  employmentType: EmploymentType;
  serviceStartDate: string | null;
  endDate: string | null;
  noticePeriodMonths: number | null;
  isPrimary: boolean;
  createdAt: string;
  updatedAt: string;
};

export type EmploymentInput = {
  employerName: string;
  employmentType: EmploymentType;
  serviceStartDate: string | null;
  endDate: string | null;
  noticePeriodMonths: number | null;
  isPrimary: boolean;
};

export type EmploymentPatch = Partial<EmploymentInput>;

export const WW_WEEKLY_REQUIREMENT_STATUSES = ['unknown', 'met', 'not_met'] as const;
export type WwWeeklyRequirementStatus = (typeof WW_WEEKLY_REQUIREMENT_STATUSES)[number];

export type PlanAssumptions = {
  id: number;
  userId: number;
  leanBurnOverride: number | null;
  emergencyLifestylePct: number | null;
  excludedTiers: number[] | null;
  countFullJointBalances: boolean | null;
  benefitMonthlyOverride: number | null;
  benefitMaxMonthsOverride: number | null;
  wwWeeklyRequirement: WwWeeklyRequirementStatus | null;
  wwDurationMonths: number | null;
  wwDurationConfirmedAt: string | null;
  severanceMonthlySalaryOverride: number | null;
  updatedAt: string;
};

export type PlanAssumptionsInput = Partial<Omit<PlanAssumptions, 'id' | 'userId' | 'updatedAt'>>;

export type RunwayBurnSource = 'envelopes' | 'envelopes_partial' | 'derived_cashflow';
export type RunwayBand = 'critical' | 'building' | 'resilient';
export type CalculationComponentStatus = 'included' | 'unknown' | 'not_applicable' | 'excluded';

export type CalculationRuleSource = {
  id: string;
  title: string;
  publisher: string;
  url: string;
  reviewedAt: string;
  effectiveFrom: string;
  effectiveTo: string | null;
  isExtrapolated: boolean;
};

export type IncomeSupportCalculation = {
  effectiveTaxRate: number;
  taxRateSource: 'payslips' | 'jurisdiction_default';
  salaryBasis: {
    status: 'linked_payslips' | 'unlinked_fallback' | 'missing';
    payslipId: number | null;
    payslipDate: string | null;
    monthlyGross: number;
    monthlyNet: number;
    currency: CurrencyCode;
    note: string;
  };
  notice: {
    status: CalculationComponentStatus;
    months: number | null;
    monthlyNet: number;
    totalNet: number;
    reason: string;
  };
  severance: {
    status: CalculationComponentStatus;
    serviceStartDate: string | null;
    serviceDays: number | null;
    serviceYears: number | null;
    monthlyGross: number;
    gross: number;
    net: number;
    cap: number | null;
    reason: string;
  };
  unemployment: {
    status: CalculationComponentStatus;
    weeklyRequirement: WwWeeklyRequirementStatus;
    durationMonths: number | null;
    durationConfirmedAt: string | null;
    durationSource: 'confirmed' | 'minimum' | 'override' | 'unknown';
    monthlyNetByMonth: number[];
    unverifiedConditions: string[];
    reason: string;
  };
  sources: CalculationRuleSource[];
  warnings: string[];
};

export type RunwayResponse = {
  budgetCurrencyNeedsReview: boolean;
  baseCurrency: CurrencyCode;
  asOf: string;
  jurisdiction: {
    code: JurisdictionCode;
    labels: PlanningLabels;
    unemploymentModel: UnemploymentModel;
    /** The newest effective date among the rules the runway used; null when it used none. */
    rulesEffectiveFrom: string | null;
    isExtrapolated: boolean;
  };
  employment: {
    primary: Employment | null;
    derived: {
      asOf: string;
      completedMonths: number;
      serviceDays: number;
      serviceYears: number;
    } | null;
    missingFields: string[];
  };
  burn: {
    lean: number;
    current: number;
    burnSource: RunwayBurnSource;
    isPartialHistory: boolean;
    unclassifiedCategoryCount: number;
    components: Array<{
      label: string;
      amount: number;
      source: 'budget_category' | 'mortgage' | 'debt';
      expenseClass: ExpenseClass;
    }>;
  };
  tiers: Array<{
    tier: number;
    label: string;
    amount: number;
    haircutPct: number;
    note: string;
    included: boolean;
  }>;
  incomeSupport: IncomeSupportCalculation;
  runway: {
    monthsCashOnly: number;
    monthsAllLiquid: number;
    monthsWithIncomeSupport: number | null;
    band: RunwayBand;
    ledger: Array<{
      month: number;
      income: number;
      burn: number;
      drawdown: number;
      liquidRemaining: number;
    }>;
  };
  depositGuarantee: Array<{
    entityId: string | null;
    entityName: string;
    scheme: string;
    total: number;
    cap: number | null;
    excess: number | null;
    ineligibleCurrencyTotal: number;
    confidence: 'verified' | 'unverified';
    accountIds: number[];
    source: RuleSource | null;
  }>;
  setupComplete: boolean;
  isEstimated: boolean;
};

export type AllocationKey = 'savings' | 'brokerage' | 'property_equity' | 'pension';

export type AssetAllocation = {
  key: AllocationKey;
  id: number;
  name: string;
  value: number;
  currency: CurrencyCode;
};

export type DashboardAllocationsSummary = {
  allocations: AssetAllocation[];
  currency: CurrencyCode;
  netWorth: number;
  portfolioTotal: number;
  totalAssets: number;
  liabilitiesCurrency: CurrencyCode;
  liabilitiesTotal: number;
  debtCount: number;
};

export type CurrencyRate = {
  fromCurrency: CurrencyCode;
  toCurrency: CurrencyCode;
  rate: number;
  updatedAt: string;
};

/** Compact inputs for dashboard salary metrics and current-year investing goals. */
export type DashboardInsights = {
  latestPayslip: Pick<Payslip, 'date' | 'gross' | 'currency'> | null;
  /** Take-home pay per month and currency; a payslip's net already includes its bonus. */
  salaryMonths: Pick<Payslip, 'date' | 'net' | 'currency'>[];
  /** Buys per month and currency over the months of the user's invest habits. */
  investHabitBuys: InvestHabitBuyTotal[];
};

export type DashboardTransaction = {
  id: number;
  name: string;
  type: 'income' | 'expense' | 'transfer';
  amount: number;
  date: string;
  category: string;
  currency: CurrencyCode;
  isJoint: boolean;
};

export type BunqConnection = {
  id: number;
  userId: number;
  bunqUserId: string | null;
  lastSyncAt: string | null;
  syncStatus: 'idle' | 'syncing' | 'error';
  syncError: string | null;
  createdAt: string;
};

export type CurrencyMeta = {
  symbol: string;
  name: string;
  flag: string;
};

export const CURRENCY_META: Record<CurrencyCode, CurrencyMeta> = {
  EUR: { symbol: '\u20ac', name: 'Euro', flag: '\ud83c\uddea\ud83c\uddfa' },
  GBP: { symbol: '\u00a3', name: 'British Pound', flag: '\ud83c\uddec\ud83c\udde7' },
  USD: { symbol: '$', name: 'US Dollar', flag: '\ud83c\uddfa\ud83c\uddf8' },
  AUD: { symbol: 'A$', name: 'Australian Dollar', flag: '\ud83c\udde6\ud83c\uddfa' },
  NZD: { symbol: 'NZ$', name: 'New Zealand Dollar', flag: '\ud83c\uddf3\ud83c\uddff' },
  CAD: { symbol: 'CA$', name: 'Canadian Dollar', flag: '\ud83c\udde8\ud83c\udde6' },
  CHF: { symbol: 'CHF', name: 'Swiss Franc', flag: '\ud83c\udde8\ud83c\udded' },
  SGD: { symbol: 'S$', name: 'Singapore Dollar', flag: '\ud83c\uddf8\ud83c\uddec' },
};

const CURRENCY_SET = new Set<CurrencyCode>(CURRENCY_CODES);

export function isCurrencyCode(value: unknown): value is CurrencyCode {
  return typeof value === 'string' && CURRENCY_SET.has(value as CurrencyCode);
}
