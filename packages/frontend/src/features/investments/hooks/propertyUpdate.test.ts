/// <reference types="bun-types" />

import { expect, test } from 'bun:test';
import type { Property } from '@quro/shared';
import { propertyUpdate } from './useInvestmentActions';

const property: Property = {
  id: 7,
  userId: 3,
  address: '8 Sample Court',
  propertyType: 'Buy-to-Let',
  purchasePrice: 210000,
  purchaseDate: null,
  currentValue: 178000,
  mortgageId: 2,
  monthlyRent: 950,
  currency: 'GBP',
  emoji: 'H',
  isJoint: false,
  archivedAt: null,
  debt: 191010.1,
  totalEquity: -13010.1,
  equity: -13010.1,
};

test('an update sends only the fields the property form edits', () => {
  // The read-only and server-derived fields of the row are never sent back.
  const edit = { value: 178000, rent: 975, isJoint: true, purchaseDate: null };
  expect(propertyUpdate(property, edit)).toEqual({
    id: 7,
    monthlyRent: 975,
    isJoint: true,
  });
  expect(
    propertyUpdate(property, {
      value: 180000,
      rent: 950,
      isJoint: false,
      purchaseDate: '2026-03-15',
    }),
  ).toEqual({
    id: 7,
    monthlyRent: 950,
    isJoint: false,
    currentValue: 180000,
    purchaseDate: '2026-03-15',
  });
});
