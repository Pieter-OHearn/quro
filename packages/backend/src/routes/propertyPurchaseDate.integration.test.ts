import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { and, asc, eq } from 'drizzle-orm';
import type { Property } from '@quro/shared';
import { db } from '../db/client';
import { netWorthSnapshots } from '../db/schema';
import { invalidateCurrentCurrencyRateCache } from '../lib/currencyRateSync';
import { useFixtureCurrencyRates } from '../test/currencyRates';
import { createIntegrationHelpers, type AuthSession } from '../test/integration';

const integration = createIntegrationHelpers('purchase-date.integration.quro.test');

async function readData<T>(response: Response, status = 200): Promise<T> {
  expect(response.status).toBe(status);
  return ((await response.json()) as { data: T }).data;
}

const HOME = {
  address: '1 Synthetic Lane',
  propertyType: 'Primary Residence',
  purchasePrice: 200_000,
  currentValue: 210_000,
  monthlyRent: 0,
  currency: 'EUR',
};

const post = (session: AuthSession, json: object) =>
  integration.request('/api/investments/properties', {
    method: 'POST',
    cookie: session.cookie,
    json,
  });

const patch = (session: AuthSession, id: number, json: object) =>
  integration.request(`/api/investments/properties/${id}`, {
    method: 'PATCH',
    cookie: session.cookie,
    json,
  });

/** The last day of the month `back` months before this one. */
function monthEnd(back: number): string {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - back + 1, 0))
    .toISOString()
    .slice(0, 10);
}

async function storeSnapshot(userId: number, snapshotDate: string): Promise<void> {
  await db.insert(netWorthSnapshots).values({
    userId,
    snapshotDate,
    baseCurrency: 'EUR',
    savings: 0,
    brokerage: 0,
    propertyEquity: 1,
    pension: 0,
    liabilities: 0,
    totalValue: 1,
    isEstimated: false,
    computedAt: new Date(),
  });
}

async function storedDates(userId: number): Promise<string[]> {
  const rows = await db
    .select({ date: netWorthSnapshots.snapshotDate })
    .from(netWorthSnapshots)
    .where(and(eq(netWorthSnapshots.userId, userId)))
    .orderBy(asc(netWorthSnapshots.snapshotDate));
  return rows.map((row) => row.date);
}

describe('property purchase date', () => {
  let session: AuthSession;

  beforeAll(async () => {
    await integration.cleanup();
    await useFixtureCurrencyRates('purchase-date-fixture');
    session = await integration.signUp('owner');
  });

  afterAll(async () => {
    await integration.cleanup();
    invalidateCurrentCurrencyRateCache();
  });

  test('is optional, validated and clearable', async () => {
    const created = await readData<Property>(await post(session, HOME), 201);
    expect(created.purchaseDate).toBeNull();
    const dated = await readData<Property>(
      await patch(session, created.id, { purchaseDate: '2025-03-04' }),
    );
    expect(dated.purchaseDate).toBe('2025-03-04');
    const cleared = await readData<Property>(
      await patch(session, created.id, { purchaseDate: null }),
    );
    expect(cleared.purchaseDate).toBeNull();
    for (const purchaseDate of ['4 March 2025', '2025-02-30', '2999-01-01']) {
      expect((await patch(session, created.id, { purchaseDate })).status).toBe(400);
      expect((await post(session, { ...HOME, purchaseDate })).status).toBe(400);
    }
    await integration.request(`/api/investments/properties/${created.id}`, {
      method: 'DELETE',
      cookie: session.cookie,
    });
  });

  test('history leaves the property out before the date and stale snapshots are dropped', async () => {
    const owner = await integration.signUp('history');
    const purchaseDate = monthEnd(2);
    const home = await readData<Property>(await post(owner, HOME), 201);
    await readData(
      await integration.request('/api/investments/property-transactions', {
        method: 'POST',
        cookie: owner.cookie,
        json: { propertyId: home.id, type: 'valuation', amount: 210_000, date: monthEnd(5) },
      }),
      201,
    );
    const userId = home.userId!;
    for (const back of [4, 3, 2, 1]) await storeSnapshot(userId, monthEnd(back));

    await readData(await patch(owner, home.id, { purchaseDate }));
    expect(await storedDates(userId)).toEqual([monthEnd(2), monthEnd(1)]);

    const history = await readData<{ date: string; totalValue: number }[]>(
      await integration.request('/api/dashboard/net-worth?range=6m', { cookie: owner.cookie }),
    );
    const at = (date: string) => history.find((point) => point.date === date)?.totalValue;
    expect(at(monthEnd(4))).toBe(0);
    expect(at(monthEnd(3))).toBe(0);
    expect(history.at(-1)?.totalValue).toBe(210_000);

    // Moving the date drops only the month ends between the old and the new one.
    for (const back of [4, 3]) await storeSnapshot(userId, monthEnd(back));
    await readData(await patch(owner, home.id, { purchaseDate: monthEnd(3) }));
    expect(await storedDates(userId)).toEqual([monthEnd(4), monthEnd(2), monthEnd(1)]);
  });
});
