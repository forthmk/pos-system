import { bestPromotion, promotionStatus, type PromotionKind } from '@pos-system/shared';
import { db } from '../services/database.service';

/* ──────────────────────────────────────────────────────────────────────────
 * Pipeline · promotions — what is on offer right now (Store Setup → Promotions).
 * The menu (kiosk + register) and order pricing both ask here, so a screen and
 * the server never disagree:
 *
 *   promotionsNow(store, now)  → priceOf(item, regular)  today's price + the promotion
 *                                hidden(item)            a promo-only item outside its dates
 *                                changesAt               when the next one starts / ends
 *
 * Only switched-on promotions count, and only while starts_at <= now < ends_at
 * (shared promotionStatus) — they start and expire by themselves.
 * SQL sits in `queries` so tests can swap it.
 * ────────────────────────────────────────────────────────────────────────── */

export const queries = {
    /** Every switched-on promotion of the store with its items (ended ones included: they still hide promo-only items). */
    links: (storeId: number) =>
        db
            .selectFrom('promotions as p')
            .innerJoin('promotion_items as pi', 'pi.promotion_id', 'p.id')
            .select(['p.id', 'p.name', 'p.kind', 'p.value', 'p.starts_at', 'p.ends_at', 'p.items_only_during', 'pi.menu_item_id'])
            .where('p.store_id', '=', storeId)
            .where('p.is_active', '=', 1)
            .execute(),
};

export interface RunningPromotion {
    id: number;
    name: string;
    kind: PromotionKind;
    value: number;
    ends_at: Date;
}

export interface PromotionsNow {
    /** The item's price now and the promotion giving it (null = regular price). */
    priceOf: (menuItemId: number, regular: number) => { price: number; promotion: RunningPromotion | null };
    /** A promo-only item (items_only_during) none of whose promotions is running now. */
    hidden: (menuItemId: number) => boolean;
    /** The next start / end after now, or null. */
    changesAt: Date | null;
}

export async function promotionsNow(storeId: number, now: Date = new Date()): Promise<PromotionsNow> {
    const rows = await queries.links(storeId);
    const running = new Map<number, RunningPromotion[]>();
    const onlyDuring = new Map<number, boolean>(); // item → has a promo-only promotion running?
    let changesAt: Date | null = null;

    for (const r of rows) {
        const starts = new Date(r.starts_at);
        const ends = new Date(r.ends_at);
        for (const t of [starts, ends]) if (t > now && (!changesAt || t < changesAt)) changesAt = t;
        const isRunning = promotionStatus({ starts_at: starts, ends_at: ends, is_active: true }, now) === 'running';
        if (r.items_only_during) onlyDuring.set(r.menu_item_id, (onlyDuring.get(r.menu_item_id) ?? false) || isRunning);
        if (!isRunning) continue;
        const list = running.get(r.menu_item_id) ?? [];
        list.push({ id: r.id, name: r.name, kind: r.kind, value: Number(r.value), ends_at: ends });
        running.set(r.menu_item_id, list);
    }

    return {
        priceOf: (menuItemId, regular) => {
            const best = bestPromotion(regular, running.get(menuItemId) ?? []);
            return best ? { price: best.price, promotion: best.promotion } : { price: regular, promotion: null };
        },
        hidden: (menuItemId) => onlyDuring.get(menuItemId) === false,
        changesAt,
    };
}
