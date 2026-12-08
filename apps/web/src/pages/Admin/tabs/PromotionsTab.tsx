import { useEffect, useMemo, useState } from 'react';
import { CalendarClock, Sparkles } from 'lucide-react';
import type { AdminCategory, PromotionRow } from '@shared/model';
import { promoPrice, promotionStatus, type PromotionKind, type PromotionStatus } from '@shared/utils';
import Modal from '../../../components/modals/Modal';
import { LoadingState } from '../../../components/ui/Progress';
import { useAdminMenu, usePromotions, useSavePromotion } from '../../../hooks/api/useAdmin';
import { friendlyError } from '../../../utils/friendlyError';
import { AddButton, decimalOnly, ErrorText, Field, inputClass, peso, SaveButton, SectionHeader, Toggle } from '../components/fields';

/* ──────────────────────────────────────────────────────────────────────────
 * Promotions (admin only): a name, % off / ₱ off / a special price, a start
 * and an end (date and time) and the menu items or meals it applies to — e.g.
 * "Valentine's Meal ₱299, Feb 13 → Feb 15". It starts and expires by itself:
 * the kiosk and register price with it only while it runs (pipeline/promotions
 * on the server). "Only on the menu while it runs" hides a seasonal meal
 * outside its dates. Nothing is deleted — switch it off.
 * ────────────────────────────────────────────────────────────────────────── */

const KIND_LABEL: Record<PromotionKind, string> = { percent: 'Percent off', fixed_off: 'Pesos off', promo_price: 'Special price' };

const STATUS: Record<PromotionStatus, { label: string; tone: string }> = {
    running: { label: 'Running', tone: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
    scheduled: { label: 'Scheduled', tone: 'bg-sky-50 text-sky-700 ring-sky-200' },
    ended: { label: 'Ended', tone: 'bg-slate-100 text-slate-500 ring-slate-200' },
    off: { label: 'Off', tone: 'bg-slate-100 text-slate-400 ring-slate-200' },
};
const ORDER: PromotionStatus[] = ['running', 'scheduled', 'ended', 'off'];

/** ISO → the datetime-local input's "2026-12-01T16:30" (this device's time). */
const toLocalInput = (iso: string | null) => {
    if (!iso) return '';
    const d = new Date(iso);
    const p = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};
const when = (iso: string) => new Date(iso).toLocaleString('en-PH', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
const offer = (kind: PromotionKind, value: number) => (kind === 'percent' ? `${value}% off` : kind === 'fixed_off' ? `${peso(value)} off` : `${peso(value)} special price`);

const PromotionDialog = ({ open, promotion, categories, onClose }: { open: boolean; promotion: PromotionRow | null; categories: AdminCategory[]; onClose: () => void }) => {
    const save = useSavePromotion();
    const blank = { name: '', kind: 'percent' as PromotionKind, value: '', start: '', end: '', onlyDuring: false, active: true };
    const [f, setF] = useState(blank);
    const [items, setItems] = useState<Set<number>>(new Set());
    const [error, setError] = useState('');
    useEffect(() => {
        setError('');
        setF({
            name: promotion?.name ?? '',
            kind: promotion?.kind ?? 'percent',
            value: promotion ? String(promotion.value) : '',
            start: toLocalInput(promotion?.starts_at ?? null),
            end: toLocalInput(promotion?.ends_at ?? null),
            onlyDuring: promotion?.items_only_during ?? false,
            active: promotion?.is_active ?? true,
        });
        setItems(new Set(promotion?.menu_item_ids ?? []));
    }, [promotion, open]);
    const set = (k: keyof typeof f) => (v: string | boolean) => setF((x) => ({ ...x, [k]: v }));
    const toggle = (id: number) =>
        setItems((s) => {
            const next = new Set(s);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });

    const value = Number(f.value);
    const endsBeforeStart = !!f.start && !!f.end && new Date(f.end) <= new Date(f.start);
    const tooMuch = f.kind === 'percent' && value > 100;
    const ready = f.name.trim() && value > 0 && f.start && f.end && !endsBeforeStart && !tooMuch && items.size > 0;

    return (
        <Modal isOpen={open} onClose={onClose} title={promotion ? `Edit ${promotion.name}` : 'New promotion'} maxWidthClassName="max-w-2xl">
            <form
                className="space-y-4"
                onSubmit={(e) => {
                    e.preventDefault();
                    setError('');
                    save.mutate(
                        {
                            id: promotion?.id ?? null,
                            body: {
                                name: f.name.trim(),
                                kind: f.kind,
                                value,
                                starts_at: new Date(f.start).toISOString(),
                                ends_at: new Date(f.end).toISOString(),
                                items_only_during: f.onlyDuring,
                                is_active: f.active,
                                menu_item_ids: [...items],
                            },
                        },
                        { onSuccess: onClose, onError: (err) => setError(friendlyError(err, 'Could not save the promotion.')) },
                    );
                }}
            >
                <Field label="Promotion name" required hint="e.g. Valentine's Day Meal, Burger Week">
                    <input value={f.name} onChange={(e) => set('name')(e.target.value)} maxLength={120} className={inputClass} />
                </Field>
                <div className="grid grid-cols-2 gap-3">
                    <Field label="Type">
                        <select value={f.kind} onChange={(e) => set('kind')(e.target.value)} className={inputClass}>
                            {(Object.keys(KIND_LABEL) as PromotionKind[]).map((k) => (
                                <option key={k} value={k}>
                                    {KIND_LABEL[k]}
                                </option>
                            ))}
                        </select>
                    </Field>
                    <Field label={f.kind === 'percent' ? 'Percent (1–100)' : f.kind === 'fixed_off' ? 'Amount off (₱)' : 'Special price (₱)'} required>
                        <input value={f.value} onChange={(e) => set('value')(decimalOnly(e.target.value))} inputMode="decimal" className={`${inputClass} font-mono`} />
                    </Field>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="Starts" required>
                        <input type="datetime-local" value={f.start} onChange={(e) => set('start')(e.target.value)} className={inputClass} />
                    </Field>
                    <Field label="Ends" required hint="It expires by itself at this time">
                        <input type="datetime-local" value={f.end} onChange={(e) => set('end')(e.target.value)} className={inputClass} />
                    </Field>
                </div>
                {endsBeforeStart && <p className="text-sm font-semibold text-rose-600">The end must be after the start.</p>}
                {tooMuch && <p className="text-sm font-semibold text-rose-600">A percent promotion is 1–100% off.</p>}

                <fieldset className="rounded-xl p-3 ring-1 ring-slate-200">
                    <legend className="px-1 text-sm font-bold text-slate-700">
                        Menu items or meals <span className="text-rose-500">*</span> <span className="font-normal text-slate-400">({items.size} chosen)</span>
                    </legend>
                    <div className="max-h-72 space-y-3 overflow-y-auto pr-1">
                        {categories.map((c) => (
                            <div key={c.id}>
                                <p className="mb-1 text-xs font-bold uppercase tracking-wider text-slate-400">
                                    {c.code} · {c.name}
                                </p>
                                <ul className="space-y-1">
                                    {c.items.map((i) => {
                                        const on = items.has(i.id);
                                        const now = value > 0 && !tooMuch ? promoPrice(i.price, f.kind, value) : i.price;
                                        return (
                                            <li key={i.id}>
                                                <label className={`flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm ${on ? 'bg-orange-50' : 'hover:bg-slate-50'}`}>
                                                    <input type="checkbox" checked={on} onChange={() => toggle(i.id)} className="h-4 w-4 accent-orange-500" />
                                                    <span className="font-mono text-xs text-slate-400">{i.sku}</span>
                                                    <span className={`min-w-0 flex-1 truncate font-semibold ${i.is_active ? 'text-slate-800' : 'text-slate-400'}`}>{i.name}</span>
                                                    {on && now < i.price ? (
                                                        <span className="font-mono text-xs">
                                                            <s className="text-slate-400">{peso(i.price)}</s> <b className="text-orange-600">{peso(now)}</b>
                                                        </span>
                                                    ) : (
                                                        <span className="font-mono text-xs text-slate-500">{peso(i.price)}</span>
                                                    )}
                                                </label>
                                            </li>
                                        );
                                    })}
                                </ul>
                            </div>
                        ))}
                    </div>
                </fieldset>

                <div className="flex flex-wrap gap-x-6 gap-y-3">
                    <Toggle checked={f.onlyDuring} onChange={set('onlyDuring')} label="Only on the menu while it runs (a seasonal meal)" />
                    <Toggle checked={f.active} onChange={set('active')} label={f.active ? 'On' : 'Switched off'} />
                </div>
                <p className="text-xs text-slate-400">Prices change on the kiosk and register only between the start and the end. Past receipts keep the price they were sold at.</p>
                <ErrorText error={error} />
                <SaveButton busy={save.isPending} disabled={!ready} />
            </form>
        </Modal>
    );
};

const PromotionsTab = () => {
    const promotions = usePromotions();
    const menu = useAdminMenu();
    const [dialog, setDialog] = useState<{ open: boolean; promotion: PromotionRow | null }>({ open: false, promotion: null });
    const itemName = useMemo(() => new Map((menu.data?.categories ?? []).flatMap((c) => c.items.map((i) => [i.id, i.name] as const))), [menu.data]);
    // worked out here too, so a promotion shows Ended the moment it expires
    const sorted = useMemo(
        () => (promotions.data ?? []).map((p) => ({ ...p, status: promotionStatus(p) })).sort((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status)),
        [promotions.data],
    );
    if (promotions.isLoading || menu.isLoading) return <LoadingState label="Loading promotions…" />;

    return (
        <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
            <SectionHeader
                title="Promotions"
                hint="Dated offers on menu items and meals. They start and expire by themselves."
                action={<AddButton label="Promotion" onClick={() => setDialog({ open: true, promotion: null })} />}
            />
            {sorted.length ? (
                <ul className="divide-y divide-slate-100!">
                    {sorted.map((p) => {
                        const names = p.menu_item_ids.map((id) => itemName.get(id)).filter(Boolean);
                        return (
                            <li key={p.id} className="flex flex-wrap items-center gap-3 py-3.5">
                                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
                                    <Sparkles className="h-5 w-5" />
                                </span>
                                <span className="min-w-0 flex-1">
                                    <span className={`block font-bold ${p.status === 'running' || p.status === 'scheduled' ? 'text-slate-900' : 'text-slate-400'}`}>
                                        {p.name} <span className="font-semibold text-orange-600">· {offer(p.kind, p.value)}</span>
                                    </span>
                                    <span className="flex items-center gap-1.5 text-xs text-slate-500">
                                        <CalendarClock className="h-3.5 w-3.5 shrink-0" />
                                        {when(p.starts_at)} → {when(p.ends_at)}
                                    </span>
                                    <span className="block truncate text-xs text-slate-400">
                                        {names.length} item{names.length === 1 ? '' : 's'}: {names.join(', ')}
                                        {p.items_only_during ? ' · only on the menu while it runs' : ''}
                                    </span>
                                </span>
                                <span className={`rounded-md px-2 py-0.5 text-xs font-bold ring-1 ${STATUS[p.status].tone}`}>{STATUS[p.status].label}</span>
                                <button type="button" onClick={() => setDialog({ open: true, promotion: p })} className="rounded-xl px-3.5 py-2 text-sm font-bold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50">
                                    Edit
                                </button>
                            </li>
                        );
                    })}
                </ul>
            ) : (
                <p className="py-8 text-center text-sm text-slate-400">No promotions yet.</p>
            )}
            <PromotionDialog open={dialog.open} promotion={dialog.promotion} categories={menu.data?.categories ?? []} onClose={() => setDialog({ open: false, promotion: null })} />
        </section>
    );
};

export default PromotionsTab;
