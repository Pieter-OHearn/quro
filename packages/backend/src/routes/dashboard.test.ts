import { describe, expect, test } from 'bun:test';
import { computeDerivedAllocations } from '../lib/netWorth';
import { buildActivityList, buildNetWorthHistory, getActivityCutoff } from './dashboard';

describe('dashboard debt integration helpers', () => {
  test('bounds activity queries from the start of the previous UTC month', () => {
    expect(getActivityCutoff(new Date('2026-08-04T12:00:00Z'))).toBe('2026-07-01');
    expect(getActivityCutoff(new Date('2026-01-15T12:00:00Z'))).toBe('2025-12-01');
  });

  test('includes liabilities metadata alongside asset allocations', () => {
    const summary = computeDerivedAllocations(
      new Map([['EUR', 1]]),
      [{ id: 1, balance: '1500', currency: 'EUR' }] as any,
      [] as any,
      [] as any,
      [] as any,
      [] as any,
      [] as any,
      [{ id: 1, remainingBalance: '250', currency: 'EUR' }] as any,
    );

    expect(summary.allocations.find((item) => item.name === 'Savings')?.value).toBe(1500);
    expect(summary.liabilitiesTotal).toBe(250);
    expect(summary.debtCount).toBe(1);
  });

  test('does not silently convert missing FX rates as 1:1', () => {
    expect(() =>
      computeDerivedAllocations(
        new Map([['EUR', 1]]),
        [{ id: 1, balance: '1500', currency: 'GBP' }] as any,
        [] as any,
        [] as any,
        [] as any,
        [] as any,
        [] as any,
        [] as any,
      ),
    ).toThrow('Missing FX rate for GBP -> EUR');
  });

  test('values property equity from active mortgages, treating archived links as unencumbered', () => {
    const summary = computeDerivedAllocations(
      new Map([['EUR', 1]]),
      [] as any,
      [] as any,
      [] as any,
      [
        // Linked to an active mortgage → its balance is subtracted.
        {
          id: 1,
          currentValue: '400000',
          purchasePrice: '350000',
          mortgageId: 10,
          currency: 'EUR',
        },
        // Linked to an archived mortgage (absent from the active set) →
        // treated as unencumbered.
        {
          id: 2,
          currentValue: '300000',
          purchasePrice: '280000',
          mortgageId: 99,
          currency: 'EUR',
        },
        // No linked mortgage → no debt.
        {
          id: 3,
          currentValue: '250000',
          purchasePrice: '250000',
          mortgageId: null,
          currency: 'EUR',
        },
      ] as any,
      [] as any,
      [{ id: 10, outstandingBalance: '250000' }] as any,
      [] as any,
    );

    const propertyEquity = summary.allocations.find(
      (item) => item.name === 'Property Equity',
    )?.value;
    expect(propertyEquity).toBe(150000 + 300000 + 250000);
  });

  test('subtracts non-mortgage debts from historical and current net worth', () => {
    const today = new Date();
    const todayIso = today.toISOString().slice(0, 10);
    const history = buildNetWorthHistory({
      rates: new Map([['EUR', 1]]),
      savings: [{ id: 1, balance: '1500', currency: 'EUR' }] as any,
      savingsTransactions: [] as any,
      holdings: [] as any,
      holdingTransactions: [] as any,
      properties: [] as any,
      propertyTransactions: [] as any,
      pensions: [] as any,
      pensionTransactions: [] as any,
      mortgages: [] as any,
      mortgageRepayments: [] as any,
      debts: [{ id: 1, remainingBalance: '800', currency: 'EUR' }] as any,
      debtPayments: [
        {
          debtId: 1,
          amount: '250',
          principal: '200',
          interest: '50',
          date: todayIso,
          note: 'Monthly payment',
        },
      ] as any,
    } as any);

    const currentPoint = history.at(-1);
    const previousPoint = history.at(-2);

    expect(currentPoint?.totalValue).toBe(700);
    expect(previousPoint?.totalValue).toBe(500);
  });

  test('rebuilds the current month while retaining completed-month snapshots', () => {
    const now = new Date();
    const currentSnapshotDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0))
      .toISOString()
      .slice(0, 10);
    const previousSnapshotDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 0))
      .toISOString()
      .slice(0, 10);
    const history = buildNetWorthHistory({
      rates: new Map([['EUR', 1]]),
      savings: [{ id: 1, balance: '500', currency: 'EUR' }] as any,
      savingsTransactions: [] as any,
      holdings: [] as any,
      holdingTransactions: [] as any,
      properties: [] as any,
      propertyTransactions: [] as any,
      pensions: [] as any,
      pensionTransactions: [] as any,
      mortgages: [] as any,
      mortgageRepayments: [] as any,
      debts: [] as any,
      debtPayments: [] as any,
      snapshots: [
        {
          snapshotDate: previousSnapshotDate,
          totalValue: '125',
          baseCurrency: 'EUR',
          isEstimated: false,
        },
        {
          snapshotDate: currentSnapshotDate,
          totalValue: '1',
          baseCurrency: 'EUR',
          isEstimated: false,
        },
      ],
    } as any);

    expect(history.at(-2)?.totalValue).toBe(125);
    expect(history.at(-1)?.totalValue).toBe(500);
  });

  test('maps a payslip into dashboard activity at its net, which already includes the bonus', () => {
    const activity = buildActivityList(
      [{ month: '2026-03', date: '2026-03-25', net: '2300', bonus: '200', currency: 'EUR' }] as any,
      [],
      [],
      [],
      [],
      [],
      [],
      [],
      new Map(),
      new Map(),
      new Map(),
      new Map(),
      new Map(),
      new Map(),
    );

    expect(activity[0]).toMatchObject({
      name: 'Salary 2026-03',
      type: 'income',
      amount: 2300,
      category: 'Salary',
      currency: 'EUR',
    });
  });

  test('maps debt payments into dashboard activity as debt expenses', () => {
    const activity = buildActivityList(
      [],
      [],
      [],
      [],
      [],
      [
        {
          debtId: 42,
          date: '2026-03-05',
          amount: '200',
          principal: '160',
          interest: '40',
          note: 'Card payment',
        },
      ] as any,
      [],
      [],
      new Map(),
      new Map(),
      new Map(),
      new Map([[42, 'EUR']]),
      new Map(),
      new Map(),
    );

    expect(activity[0]).toMatchObject({
      name: 'Card payment',
      type: 'expense',
      amount: -200,
      category: 'Debt',
      currency: 'EUR',
    });
  });
});
