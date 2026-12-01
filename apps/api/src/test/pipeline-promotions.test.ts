import { describe, test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { bestPromotion, promoPrice, promotionStatus } from '@pos-system/shared';

// Promotions (Store Setup → Promotions): % off / ₱ off / special price on chosen
// items, only while starts_at <= now < ends_at — they start and expire by
// themselves. pipeline/promotions is what the menu and order pricing ask.

const promotions: Record<string, any> = require('../pipeline/promotions');

const at = (s: string) => new Date(`${s}+08:00`);
const row = (o: Partial<Record<string, any>>) => ({
    id: 1,
    name: 'Burger Week',
    kind: 'percent',
    value: '10.00',
    starts_at: at('2026-12-01T00:00:00'),
    ends_at: at('2026-12-08T00:00:00'),
    items_only_during: 0,
    menu_item_id: 5,
    ...o,
});
let rows: any[] = [];
beforeEach(() => {
    rows = [];
    promotions.queries.links = async () => rows;
});

describe('shared · promotion rules', () => {
    test('% off, ₱ off (never below 0), special price', () => {
        assert.equal(promoPrice(150, 'percent', 10), 135);
        assert.equal(promoPrice(165, 'percent', 15), 140.25);
        assert.equal(promoPrice(150, 'fixed_off', 20), 130);
        assert.equal(promoPrice(30, 'fixed_off', 50), 0);
        assert.equal(promoPrice(245, 'promo_price', 199), 199);
    });

    test('status from the dates: scheduled → running → ended (by itself); off when switched off', () => {
        const p = { starts_at: at('2026-12-01T00:00:00'), ends_at: at('2026-12-08T00:00:00'), is_active: true };
        assert.equal(promotionStatus(p, at('2026-11-30T23:59:59')), 'scheduled');
        assert.equal(promotionStatus(p, at('2026-12-01T00:00:00')), 'running');
        assert.equal(promotionStatus(p, at('2026-12-08T00:00:00')), 'ended');
        assert.equal(promotionStatus({ ...p, is_active: false }, at('2026-12-02T00:00:00')), 'off');
    });

    test('two running on one item: the lowest price wins; a "special price" above the usual one is ignored', () => {
        const best = bestPromotion(150, [
            { name: 'a', kind: 'percent' as const, value: 10 },
            { name: 'b', kind: 'fixed_off' as const, value: 25 },
            { name: 'c', kind: 'promo_price' as const, value: 199 },
        ]);
        assert.deepEqual([best?.promotion.name, best?.price], ['b', 125]);
        assert.equal(bestPromotion(150, [{ kind: 'promo_price' as const, value: 199 }]), null);
    });
});

describe('pipeline/promotions · promotionsNow', () => {
    test('a running promotion prices its items; others keep the usual price', async () => {
        rows = [row({})];
        const now = await promotions.promotionsNow(1, at('2026-12-03T12:00:00'));
        const p = now.priceOf(5, 150);
        assert.deepEqual([p.price, p.promotion.name], [135, 'Burger Week']);
        assert.deepEqual(now.priceOf(6, 110), { price: 110, promotion: null });
    });

    test('before it starts and after it ends, nothing changes — no one has to switch it off', async () => {
        rows = [row({})];
        assert.equal((await promotions.promotionsNow(1, at('2026-11-30T12:00:00'))).priceOf(5, 150).price, 150);
        assert.equal((await promotions.promotionsNow(1, at('2026-12-08T00:00:00'))).priceOf(5, 150).price, 150);
    });

    test('a promo-only meal is hidden outside its dates and shown while it runs', async () => {
        rows = [row({ id: 3, name: 'Valentine Meal', kind: 'promo_price', value: '299.00', starts_at: at('2027-02-13T00:00:00'), ends_at: at('2027-02-15T00:00:00'), items_only_during: 1, menu_item_id: 40 })];
        assert.equal((await promotions.promotionsNow(1, at('2027-02-12T23:00:00'))).hidden(40), true);
        const during = await promotions.promotionsNow(1, at('2027-02-14T12:00:00'));
        assert.equal(during.hidden(40), false);
        assert.equal(during.priceOf(40, 349).price, 299);
        assert.equal((await promotions.promotionsNow(1, at('2027-02-15T00:00:01'))).hidden(40), true);
        assert.equal(during.hidden(5), false); // an ordinary item is never hidden
    });

    test('changesAt: the next start or end, so screens read the menu again then', async () => {
        rows = [row({}), row({ id: 2, starts_at: at('2026-12-05T00:00:00'), ends_at: at('2026-12-06T00:00:00') })];
        assert.equal((await promotions.promotionsNow(1, at('2026-12-03T12:00:00'))).changesAt.toISOString(), at('2026-12-05T00:00:00').toISOString());
        assert.equal((await promotions.promotionsNow(1, at('2026-12-09T00:00:00'))).changesAt, null);
    });
});
