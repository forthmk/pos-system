import { useEffect, useState } from 'react';
import type { AdminAddon, AdminCategory, AdminItem, KdsStationRow } from '@shared/model';
import Modal from '../../../components/modals/Modal';
import { useSaveAddon, useSaveCategory, useSaveItem } from '../../../hooks/api/useAdmin';
import { friendlyError } from '../../../utils/friendlyError';
import { decimalOnly, ErrorText, Field, inputClass, num, peso, SaveButton, Toggle } from '../components/fields';

// The menu editor's dialogs: category, item (with its extras), extra. English
// is the main name (receipts, kitchen); Chinese / Korean are for the kiosk —
// leave one empty and the kiosk shows English.

const LangNames = ({ zh, ko, setZh, setKo }: { zh: string; ko: string; setZh: (v: string) => void; setKo: (v: string) => void }) => (
    <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Chinese name (中文)" hint="Kiosk only. Empty = English">
            <input value={zh} onChange={(e) => setZh(e.target.value)} maxLength={120} className={inputClass} />
        </Field>
        <Field label="Korean name (한국어)" hint="Kiosk only. Empty = English">
            <input value={ko} onChange={(e) => setKo(e.target.value)} maxLength={120} className={inputClass} />
        </Field>
    </div>
);

/* ── category ──────────────────────────────────────────────────────────── */

export const CategoryDialog = ({ open, category, stations, onClose }: { open: boolean; category: AdminCategory | null; stations: KdsStationRow[]; onClose: () => void }) => {
    const save = useSaveCategory();
    const [f, setF] = useState({ code: '', name: '', sort: '0', station: '', zh: '', ko: '', active: true });
    const [error, setError] = useState('');
    useEffect(() => {
        setError('');
        setF({
            code: category?.code ?? '',
            name: category?.name ?? '',
            sort: String(category?.sort_order ?? 0),
            station: category?.kds_station_id ? String(category.kds_station_id) : '',
            zh: category?.translations.zh?.name ?? '',
            ko: category?.translations.ko?.name ?? '',
            active: category?.is_active ?? true,
        });
    }, [category, open]);
    const set = (k: keyof typeof f) => (v: string | boolean) => setF((x) => ({ ...x, [k]: v }));

    return (
        <Modal isOpen={open} onClose={onClose} title={category ? `Edit ${category.name}` : 'New category'}>
            <form
                className="space-y-4"
                onSubmit={(e) => {
                    e.preventDefault();
                    setError('');
                    save.mutate(
                        {
                            id: category?.id ?? null,
                            body: {
                                code: f.code.trim(),
                                name: f.name.trim(),
                                sort_order: Number(f.sort || 0),
                                kds_station_id: f.station ? Number(f.station) : null,
                                is_active: f.active,
                                translations: { zh: { name: f.zh }, ko: { name: f.ko } },
                            },
                        },
                        { onSuccess: onClose, onError: (err) => setError(friendlyError(err, 'Could not save the category.')) },
                    );
                }}
            >
                <div className="grid grid-cols-[7rem_1fr] gap-3">
                    <Field label="Code" required hint="Tab letter, e.g. B">
                        <input value={f.code} onChange={(e) => set('code')(e.target.value.replace(/[^A-Za-z0-9]/g, '').toUpperCase())} maxLength={5} className={`${inputClass} font-mono`} />
                    </Field>
                    <Field label="Name (English)" required>
                        <input value={f.name} onChange={(e) => set('name')(e.target.value)} maxLength={60} className={inputClass} />
                    </Field>
                </div>
                <LangNames zh={f.zh} ko={f.ko} setZh={set('zh')} setKo={set('ko')} />
                <div className="grid grid-cols-2 gap-3">
                    <Field label="Kitchen station" hint="Which kitchen screen gets these items">
                        <select value={f.station} onChange={(e) => set('station')(e.target.value)} className={inputClass}>
                            <option value="">Every station</option>
                            {stations.map((s) => (
                                <option key={s.id} value={s.id}>
                                    {s.code} · {s.name}
                                </option>
                            ))}
                        </select>
                    </Field>
                    <Field label="Order" hint="Lower comes first">
                        <input value={f.sort} onChange={(e) => set('sort')(e.target.value.replace(/\D/g, ''))} inputMode="numeric" className={inputClass} />
                    </Field>
                </div>
                <Toggle checked={f.active} onChange={set('active')} label={f.active ? 'Shown on the kiosk and register' : 'Hidden (switched off)'} />
                <ErrorText error={error} />
                <SaveButton busy={save.isPending} disabled={!f.code || !f.name.trim()} />
            </form>
        </Modal>
    );
};

/* ── item ──────────────────────────────────────────────────────────────── */

interface ItemDialogProps {
    open: boolean;
    item: AdminItem | null;
    categoryId: number | null;
    categories: AdminCategory[];
    addons: AdminAddon[];
    onClose: () => void;
}

export const ItemDialog = ({ open, item, categoryId, categories, addons, onClose }: ItemDialogProps) => {
    const save = useSaveItem();
    const blank = { category: '', sku: '', name: '', price: '', description: '', photo: '', sort: '0', best: false, combo: false, active: true, zh: '', zhDesc: '', ko: '', koDesc: '' };
    const [f, setF] = useState(blank);
    const [extras, setExtras] = useState<Map<number, string>>(new Map());
    const [error, setError] = useState('');
    useEffect(() => {
        setError('');
        setF({
            category: String(item?.category_id ?? categoryId ?? categories[0]?.id ?? ''),
            sku: item?.sku ?? '',
            name: item?.name ?? '',
            price: item ? String(item.price) : '',
            description: item?.description ?? '',
            photo: item?.image_url ?? '',
            sort: String(item?.sort_order ?? 0),
            best: item?.is_bestseller ?? false,
            combo: item?.is_combo ?? false,
            active: item?.is_active ?? true,
            zh: item?.translations.zh?.name ?? '',
            zhDesc: item?.translations.zh?.description ?? '',
            ko: item?.translations.ko?.name ?? '',
            koDesc: item?.translations.ko?.description ?? '',
        });
        setExtras(new Map((item?.addons ?? []).map((a) => [a.addon_id, a.price_override === null ? '' : String(a.price_override)])));
    }, [item, categoryId, categories, open]);
    const set = (k: keyof typeof f) => (v: string | boolean) => setF((x) => ({ ...x, [k]: v }));
    const toggleExtra = (id: number) =>
        setExtras((m) => {
            const next = new Map(m);
            if (next.has(id)) next.delete(id);
            else next.set(id, '');
            return next;
        });

    return (
        <Modal isOpen={open} onClose={onClose} title={item ? `Edit ${item.sku} · ${item.name}` : 'New menu item'} maxWidthClassName="max-w-2xl">
            <form
                className="space-y-4"
                onSubmit={(e) => {
                    e.preventDefault();
                    setError('');
                    save.mutate(
                        {
                            id: item?.id ?? null,
                            body: {
                                category_id: Number(f.category),
                                sku: f.sku.trim(),
                                name: f.name.trim(),
                                description: f.description.trim() || null,
                                image_url: f.photo.trim() || null,
                                price: Number(f.price),
                                sort_order: Number(f.sort || 0),
                                is_bestseller: f.best,
                                is_combo: f.combo,
                                is_active: f.active,
                                // In the order the extras are listed below.
                                addons: addons.filter((a) => extras.has(a.id)).map((a) => ({ addon_id: a.id, price_override: num(extras.get(a.id) ?? '') })),
                                translations: { zh: { name: f.zh, description: f.zhDesc }, ko: { name: f.ko, description: f.koDesc } },
                            },
                        },
                        { onSuccess: onClose, onError: (err) => setError(friendlyError(err, 'Could not save the item.')) },
                    );
                }}
            >
                <div className="grid gap-3 sm:grid-cols-[1fr_8rem_9rem]">
                    <Field label="Category" required>
                        <select value={f.category} onChange={(e) => set('category')(e.target.value)} className={inputClass}>
                            {categories.map((c) => (
                                <option key={c.id} value={c.id}>
                                    {c.code} · {c.name}
                                </option>
                            ))}
                        </select>
                    </Field>
                    <Field label="SKU" required hint="Search code, e.g. B6">
                        <input value={f.sku} onChange={(e) => set('sku')(e.target.value.replace(/[^A-Za-z0-9-]/g, '').toUpperCase())} maxLength={10} className={`${inputClass} font-mono`} />
                    </Field>
                    <Field label="Price (₱)" required hint="VAT included">
                        <input value={f.price} onChange={(e) => set('price')(decimalOnly(e.target.value))} inputMode="decimal" className={`${inputClass} font-mono`} />
                    </Field>
                </div>
                <Field label="Name (English)" required hint="Shown on receipts and the kitchen screen">
                    <input value={f.name} onChange={(e) => set('name')(e.target.value)} maxLength={120} className={inputClass} />
                </Field>
                <Field label="Description (English)">
                    <input value={f.description} onChange={(e) => set('description')(e.target.value)} maxLength={500} className={inputClass} />
                </Field>
                <Field label="Photo (web address)" hint="Shown on the kiosk menu. Leave empty to show the category icon.">
                    <div className="flex items-center gap-3">
                        <input
                            value={f.photo}
                            onChange={(e) => set('photo')(e.target.value)}
                            placeholder="https://…"
                            maxLength={500}
                            inputMode="url"
                            className={inputClass}
                        />
                        {/^https?:\/\/\S+$/.test(f.photo.trim()) && (
                            <img src={f.photo.trim()} alt="" className="h-11 w-11 shrink-0 rounded-lg object-cover ring-1 ring-slate-200" />
                        )}
                    </div>
                </Field>
                <LangNames zh={f.zh} ko={f.ko} setZh={set('zh')} setKo={set('ko')} />
                <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="Chinese description">
                        <input value={f.zhDesc} onChange={(e) => set('zhDesc')(e.target.value)} maxLength={500} className={inputClass} />
                    </Field>
                    <Field label="Korean description">
                        <input value={f.koDesc} onChange={(e) => set('koDesc')(e.target.value)} maxLength={500} className={inputClass} />
                    </Field>
                </div>

                <fieldset className="rounded-xl p-3 ring-1 ring-slate-200">
                    <legend className="px-1 text-sm font-bold text-slate-700">Extras offered with this item</legend>
                    {addons.length === 0 ? (
                        <p className="text-sm text-slate-400">No extras yet — add them under Extras.</p>
                    ) : (
                        <ul className="space-y-2">
                            {addons.map((a) => (
                                <li key={a.id} className="flex flex-wrap items-center gap-3">
                                    <label className="flex min-w-0 flex-1 items-center gap-2 text-sm font-semibold text-slate-700">
                                        <input type="checkbox" checked={extras.has(a.id)} onChange={() => toggleExtra(a.id)} className="h-4 w-4 accent-orange-500" />
                                        {a.name} <span className="font-mono font-normal text-slate-400">{peso(a.price)}</span>
                                        {!a.is_active && <span className="text-xs text-slate-400">(off)</span>}
                                    </label>
                                    {extras.has(a.id) && (
                                        <input
                                            value={extras.get(a.id)}
                                            onChange={(e) => setExtras((m) => new Map(m).set(a.id, decimalOnly(e.target.value)))}
                                            placeholder="Same price"
                                            aria-label={`Special price for ${a.name}`}
                                            inputMode="decimal"
                                            className="w-32 rounded-lg px-2.5 py-1.5 font-mono text-sm ring-1 ring-slate-200 outline-none focus:ring-2 focus:ring-orange-400"
                                        />
                                    )}
                                </li>
                            ))}
                        </ul>
                    )}
                </fieldset>

                <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                    <Toggle checked={f.active} onChange={set('active')} label={f.active ? 'On the menu' : 'Hidden'} />
                    <Toggle checked={f.best} onChange={set('best')} label="Bestseller" />
                    <Toggle checked={f.combo} onChange={set('combo')} label="Combo / meal" />
                    <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                        Order
                        <input value={f.sort} onChange={(e) => set('sort')(e.target.value.replace(/\D/g, ''))} inputMode="numeric" className="w-20 rounded-lg px-2.5 py-1.5 ring-1 ring-slate-200" />
                    </label>
                </div>
                <p className="text-xs text-slate-400">Price changes apply to new orders; past receipts keep the price they were sold at.</p>
                <ErrorText error={error} />
                <SaveButton busy={save.isPending} disabled={!f.sku || !f.name.trim() || f.price === '' || !f.category || (!!f.photo.trim() && !/^https?:\/\/\S+$/.test(f.photo.trim()))} />
            </form>
        </Modal>
    );
};

/* ── extra ─────────────────────────────────────────────────────────────── */

export const AddonDialog = ({ open, addon, onClose }: { open: boolean; addon: AdminAddon | null; onClose: () => void }) => {
    const save = useSaveAddon();
    const [f, setF] = useState({ name: '', price: '', zh: '', ko: '', active: true });
    const [error, setError] = useState('');
    useEffect(() => {
        setError('');
        setF({ name: addon?.name ?? '', price: addon ? String(addon.price) : '', zh: addon?.translations.zh?.name ?? '', ko: addon?.translations.ko?.name ?? '', active: addon?.is_active ?? true });
    }, [addon, open]);
    const set = (k: keyof typeof f) => (v: string | boolean) => setF((x) => ({ ...x, [k]: v }));
    return (
        <Modal isOpen={open} onClose={onClose} title={addon ? `Edit ${addon.name}` : 'New extra'}>
            <form
                className="space-y-4"
                onSubmit={(e) => {
                    e.preventDefault();
                    setError('');
                    save.mutate(
                        { id: addon?.id ?? null, body: { name: f.name.trim(), price: Number(f.price), is_active: f.active, translations: { zh: { name: f.zh }, ko: { name: f.ko } } } },
                        { onSuccess: onClose, onError: (err) => setError(friendlyError(err, 'Could not save the extra.')) },
                    );
                }}
            >
                <div className="grid grid-cols-[1fr_9rem] gap-3">
                    <Field label="Name (English)" required>
                        <input value={f.name} onChange={(e) => set('name')(e.target.value)} maxLength={120} className={inputClass} />
                    </Field>
                    <Field label="Price (₱)" required>
                        <input value={f.price} onChange={(e) => set('price')(decimalOnly(e.target.value))} inputMode="decimal" className={`${inputClass} font-mono`} />
                    </Field>
                </div>
                <LangNames zh={f.zh} ko={f.ko} setZh={set('zh')} setKo={set('ko')} />
                <Toggle checked={f.active} onChange={set('active')} label={f.active ? 'Offered' : 'Hidden (switched off)'} />
                <p className="text-xs text-slate-400">Choose which items offer this extra in each item&apos;s Edit dialog.</p>
                <ErrorText error={error} />
                <SaveButton busy={save.isPending} disabled={!f.name.trim() || f.price === ''} />
            </form>
        </Modal>
    );
};
