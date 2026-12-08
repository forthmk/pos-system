// Promotions (Store Setup, admin only) — the rules the API prices with and the
// web shows, in one place. A promotion applies only while
// starts_at <= now < ends_at and it is switched on: it starts and expires by
// itself, nobody has to switch it off.

export const PROMOTION_KINDS = ['percent', 'fixed_off', 'promo_price'] as const;
export type PromotionKind = (typeof PROMOTION_KINDS)[number];

export type PromotionStatus = 'scheduled' | 'running' | 'ended' | 'off';

export interface PromotionTiming {
    starts_at: string | Date;
    ends_at: string | Date;
    is_active: boolean;
}

const ms = (d: string | Date) => (d instanceof Date ? d.getTime() : new Date(d).getTime());

export function promotionStatus(p: PromotionTiming, now: Date = new Date()): PromotionStatus {
    if (!p.is_active) return 'off';
    const t = now.getTime();
    if (t < ms(p.starts_at)) return 'scheduled';
    if (t >= ms(p.ends_at)) return 'ended';
    return 'running';
}

/** The item's price while the promotion runs, in pesos (never below 0). */
export function promoPrice(regular: number, kind: PromotionKind, value: number): number {
    const cents = Math.round(regular * 100);
    const off =
        kind === 'percent' ? Math.round((cents * Math.min(value, 100)) / 100) : kind === 'fixed_off' ? Math.round(value * 100) : cents - Math.round(value * 100);
    return Math.max(0, cents - off) / 100;
}

/** Several running promotions on one item: the customer gets the lowest price. */
export function bestPromotion<P extends { kind: PromotionKind; value: number }>(regular: number, running: P[]): { promotion: P; price: number } | null {
    let best: { promotion: P; price: number } | null = null;
    for (const p of running) {
        const price = promoPrice(regular, p.kind, p.value);
        if (price < regular && (!best || price < best.price)) best = { promotion: p, price };
    }
    return best;
}
