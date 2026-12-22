export type { ConvertToBaseFn, IsForeignFn } from '@/lib/CurrencyContext';
import type {
  Holding,
  HoldingTransaction,
  Mortgage,
  MortgageTransaction,
  Property,
  PropertyDerivedField,
  PropertyTransaction,
} from '@quro/shared';
import type { Position } from './utils/position';
import type { FailedRouteQuery } from '@/lib/routeQueryErrors';

export type Tab = 'brokerage' | 'property';

export type InvestmentFormatFn = (value: number, currency?: string, compact?: boolean) => string;
export type InvestmentNativeFormatFn = (
  value: number,
  currency: string,
  compact?: boolean,
) => string;

export type PortfolioHistoryPoint = {
  month: string;
  brokerage: number;
  propertyEquity: number;
  isEstimated: boolean;
};

export type SaveHoldingTxnInput = Omit<HoldingTransaction, 'id'> & { id?: number };
export type SavePropertyTxnInput = Omit<PropertyTransaction, 'id'> & { id?: number };
/** A property as a client creates it: the server derives its debt and equity. */
export type NewProperty = Omit<Property, 'id' | PropertyDerivedField>;

/** What the update property form edits. */
export type PropertyEdit = {
  value: number;
  rent: number;
  isJoint: boolean;
  purchaseDate: string | null;
};

export type InvestmentUIState = {
  tab: Tab;
  editingHolding: Holding | null;
  showAddHolding: boolean;
  addTxnForHolding: Holding | null;
  editingHoldingTxn: HoldingTransaction | null;
  expandedHoldingId: number | null;
  updatingProperty: Property | null;
  showAddProperty: boolean;
  addTxnForProperty: Property | null;
  editingPropertyTxn: PropertyTransaction | null;
  expandedPropertyId: number | null;
  setTab: (tab: Tab) => void;
  setEditingHolding: (holding: Holding | null) => void;
  setShowAddHolding: (show: boolean) => void;
  setAddTxnForHolding: (holding: Holding | null) => void;
  setEditingHoldingTxn: (transaction: HoldingTransaction | null) => void;
  setExpandedHoldingId: (id: number | null) => void;
  setUpdatingProperty: (property: Property | null) => void;
  setShowAddProperty: (show: boolean) => void;
  setAddTxnForProperty: (property: Property | null) => void;
  setEditingPropertyTxn: (transaction: PropertyTransaction | null) => void;
  setExpandedPropertyId: (id: number | null) => void;
};

export type InvestmentPortfolioStats = {
  totalBrokerageBase: number;
  totalCostBase: number;
  totalGainBase: number;
  gainPct: number;
  totalDividendsBase: number;
  totalRealizedBase: number;
  totalPropertyEquityBase: number;
  totalRentalBase: number;
};

/** A signed change in the display currency, rendered by the stat card through `Change`. */
export type InvestmentStatTrend = {
  amount: number;
  label: string;
  details: string;
};

export type InvestmentStatTrends = {
  brokerageValue: InvestmentStatTrend;
  unrealizedGain: InvestmentStatTrend;
  dividendsReceived: InvestmentStatTrend;
  propertyEquity: InvestmentStatTrend;
};

export type InvestmentActions = {
  handleSaveHolding: (
    holding: Holding,
    initialBuy?: { shares: number; price: number; date: string },
    lookupSnapshot?: {
      priceCurrency?: string | null;
      eodDate?: string | null;
      priceUpdatedAt?: string | null;
    },
  ) => void;
  handleDeleteHolding: (id: number, mode?: 'preserveTransactions' | 'deleteTransactions') => void;
  handleAddHoldingTxn: (transaction: SaveHoldingTxnInput) => void;
  handleDeleteHoldingTxn: (id: number) => void;
  handleUpdateProperty: (id: number, edit: PropertyEdit) => void;
  handleSaveProperty: (property: NewProperty) => void;
  handleDeleteProperty: (id: number, mode?: 'preserveTransactions' | 'deleteTransactions') => void;
  handleAddPropertyTxn: (transaction: SavePropertyTxnInput) => void;
  handleDeletePropertyTxn: (id: number) => void;
};

export type InvestmentData = {
  holdings: Holding[];
  holdingTxns: HoldingTransaction[];
  properties: Property[];
  propertyTxns: PropertyTransaction[];
  mortgages: Mortgage[];
  /** The household's mortgage ledgers, shown read-only on the linked property cards. */
  mortgageTxns: MortgageTransaction[];
  isLoading: boolean;
  queryFailures: FailedRouteQuery[];
};

export type HoldingModalsProps = {
  showAddHolding: boolean;
  editingHolding: Holding | null;
  addTxnForHolding: Holding | null;
  editingHoldingTxn: HoldingTransaction | null;
  holdings: Holding[];
  holdingTxns: HoldingTransaction[];
  positions: Record<number, Position>;
  onCloseEditHolding: () => void;
  onSaveHolding: (
    holding: Holding,
    initialBuy?: { shares: number; price: number; date: string },
    lookupSnapshot?: {
      priceCurrency?: string | null;
      eodDate?: string | null;
      priceUpdatedAt?: string | null;
    },
  ) => void;
  onDeleteHolding: (id: number, mode?: 'preserveTransactions' | 'deleteTransactions') => void;
  onCloseAddHoldingTxn: () => void;
  onSaveHoldingTxn: (transaction: SaveHoldingTxnInput) => void;
};

export type PropertyModalsProps = {
  updatingProperty: Property | null;
  showAddProperty: boolean;
  addTxnForProperty: Property | null;
  editingPropertyTxn: PropertyTransaction | null;
  properties: Property[];
  propertyTxns: PropertyTransaction[];
  onCloseUpdateProperty: () => void;
  onSaveUpdateProperty: (id: number, edit: PropertyEdit) => void;
  onDeleteProperty: (id: number, mode?: 'preserveTransactions' | 'deleteTransactions') => void;
  onCloseAddProperty: () => void;
  onSaveAddProperty: (property: NewProperty) => void;
  onCloseAddPropertyTxn: () => void;
  onSavePropertyTxn: (transaction: SavePropertyTxnInput) => void;
};
