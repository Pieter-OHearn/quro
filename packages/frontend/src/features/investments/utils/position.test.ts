/// <reference types="bun-types" />

import { expect, test } from 'bun:test';
import type { HoldingTransaction, Property } from '@quro/shared';
import {
  computePositions,
  getPropertyOwnershipShare,
  isInvestmentProperty,
  propertyEquityAt,
} from './position';

const property = (isJoint: boolean): Property => ({ isJoint }) as Property;

test('uses a half share for joint properties', () => {
  expect(getPropertyOwnershipShare(property(true))).toBe(0.5);
});

test('uses the full share for individually owned properties', () => {
  expect(getPropertyOwnershipShare(property(false))).toBe(1);
});

test('a property has no equity before its purchase date', () => {
  const home = {
    purchasePrice: 200_000,
    currentValue: 210_000,
    purchaseDate: '2026-03-15',
    debt: 0,
    isJoint: false,
  } as Property;
  const equityOn = (date: string) => propertyEquityAt(home, [], [], undefined, Date.parse(date));
  expect(equityOn('2026-03-14')).toBe(0);
  expect(equityOn('2026-03-15')).toBe(210_000);
  expect(
    propertyEquityAt({ ...home, purchaseDate: null }, [], [], undefined, Date.parse('2020-01-01')),
  ).toBe(210_000);
});

// `value` is a buy's or sell's price per share, or the amount a dividend paid.
const txn = (
  id: number,
  holdingId: number,
  type: HoldingTransaction['type'],
  date: string,
  shares: number | null,
  value: number,
): HoldingTransaction => ({
  id,
  holdingId,
  type,
  date,
  shares,
  price: type === 'dividend' ? null : value,
  amount: type === 'dividend' ? value : null,
  note: '',
});

test('groups positions without mixing holdings, mutating input, or reordering same-day trades', () => {
  const transactions = [
    txn(1, 1, 'sell', '2026-02-01', 5, 30),
    txn(2, 2, 'buy', '2026-01-01', 3, 50),
    txn(3, 1, 'buy', '2026-01-01', 10, 10),
    txn(4, 1, 'buy', '2026-01-01', 10, 20),
    txn(5, 1, 'dividend', '2026-02-02', null, 12),
    txn(6, 2, 'sell', '2026-01-01', 3, 60),
  ];
  const before = structuredClone(transactions);
  expect(computePositions([{ id: 1 }, { id: 2 }, { id: 3 }], transactions)).toEqual({
    1: {
      shares: 15,
      costBasis: 225,
      avgCost: 15,
      realizedGain: 75,
      totalDividends: 12,
      lastTradePrice: 30,
    },
    2: {
      shares: 0,
      costBasis: 0,
      avgCost: 0,
      realizedGain: 30,
      totalDividends: 0,
      lastTradePrice: 60,
    },
    3: {
      shares: 0,
      costBasis: 0,
      avgCost: 0,
      realizedGain: 0,
      totalDividends: 0,
      lastTradePrice: null,
    },
  });
  expect(transactions).toEqual(before);
});

test('offers rent and expense rows for the investment property types the API accepts', () => {
  expect(
    ['Buy-to-Let', 'buy-to-let', 'Rental', 'rental', ' Commercial '].map(isInvestmentProperty),
  ).toEqual([true, true, true, true, true]);
  expect(['primary_home', 'Primary Residence'].map(isInvestmentProperty)).toEqual([false, false]);
});
