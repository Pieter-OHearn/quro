import type { Holding, Property } from '@quro/shared';
import type { InvestmentActions, InvestmentUIState, PropertyEdit } from '../types';
import {
  useCreateHolding,
  useCreateHoldingTransaction,
  useCreateProperty,
  useCreatePropertyTransaction,
  useDeleteHolding,
  useDeleteHoldingTransaction,
  useDeleteProperty,
  useDeletePropertyTransaction,
  useUpdateHolding,
  useUpdateHoldingTransaction,
  useUpdateProperty,
  useUpdatePropertyTransaction,
} from './mutations';

function mutateTransaction<TCreate extends object, TUpdate extends TCreate & { id: number }>(
  transaction: TCreate & { id?: number },
  update: (transaction: TUpdate) => void,
  create: (transaction: TCreate) => void,
): void {
  const { id, ...payload } = transaction;
  if (typeof id === 'number') {
    update({ id, ...payload } as TUpdate);
    return;
  }

  create(payload as TCreate);
}

// Only the edited fields are sent. An unchanged value is left out, so a value a valuation set is
// never sent back from a stale copy.
export function propertyUpdate(existing: Property, edit: PropertyEdit) {
  const { value, rent, isJoint, purchaseDate } = edit;
  return {
    id: existing.id,
    monthlyRent: rent,
    isJoint,
    ...(value === existing.currentValue ? {} : { currentValue: value }),
    ...(purchaseDate === existing.purchaseDate ? {} : { purchaseDate }),
  };
}

export function useInvestmentActions(
  holdings: Holding[],
  properties: Property[],
  ui: InvestmentUIState,
): InvestmentActions {
  const createHolding = useCreateHolding();
  const updateHolding = useUpdateHolding();
  const deleteHolding = useDeleteHolding();
  const createHoldingTxn = useCreateHoldingTransaction();
  const updateHoldingTxn = useUpdateHoldingTransaction();
  const deleteHoldingTxn = useDeleteHoldingTransaction();
  const createProperty = useCreateProperty();
  const updateProperty = useUpdateProperty();
  const deleteProperty = useDeleteProperty();
  const createPropertyTxn = useCreatePropertyTransaction();
  const updatePropertyTxn = useUpdatePropertyTransaction();
  const deletePropertyTxn = useDeletePropertyTransaction();
  function handleSaveHolding(
    holding: Holding,
    initialBuy?: { shares: number; price: number; date: string },
    lookupSnapshot?: {
      priceCurrency?: string | null;
      eodDate?: string | null;
      priceUpdatedAt?: string | null;
    },
  ) {
    if (holdings.find((entry) => entry.id === holding.id)) {
      updateHolding.mutate(holding);
      return;
    }
    const { id: _id, ...body } = holding;
    createHolding.mutate(
      { ...body, ...lookupSnapshot },
      {
        onSuccess: (created: Holding) => {
          if (!initialBuy) return;
          createHoldingTxn.mutate({
            holdingId: created.id,
            type: 'buy',
            shares: initialBuy.shares,
            price: initialBuy.price,
            amount: null,
            date: initialBuy.date,
            note: 'Initial position',
          });
          ui.setExpandedHoldingId(created.id);
        },
      },
    );
  }
  return {
    handleSaveHolding,
    handleDeleteHolding: (id, mode = 'preserveTransactions') => {
      deleteHolding.mutate({ id, mode });
      if (ui.expandedHoldingId === id) ui.setExpandedHoldingId(null);
    },
    handleAddHoldingTxn: (transaction) =>
      mutateTransaction(transaction, updateHoldingTxn.mutate, createHoldingTxn.mutate),
    handleDeleteHoldingTxn: (id: number) => deleteHoldingTxn.mutate(id),
    handleUpdateProperty: (id: number, edit: PropertyEdit) => {
      const existing = properties.find((property) => property.id === id);
      if (existing) updateProperty.mutate(propertyUpdate(existing, edit));
    },
    handleSaveProperty: (property) => {
      createProperty.mutate(property);
      ui.setShowAddProperty(false);
    },
    handleDeleteProperty: (id, mode = 'preserveTransactions') => {
      deleteProperty.mutate({ id, mode });
      if (ui.expandedPropertyId === id) ui.setExpandedPropertyId(null);
      ui.setUpdatingProperty(null);
    },
    handleAddPropertyTxn: (transaction) =>
      mutateTransaction(transaction, updatePropertyTxn.mutate, createPropertyTxn.mutate),
    handleDeletePropertyTxn: (id: number) => deletePropertyTxn.mutate(id),
  };
}
