import { useEffect, useState } from 'react';
import type { VoucherRow } from '@shared/model';
import Modal from '../../../components/modals/Modal';
import { LoadingState } from '../../../components/ui/Progress';
import { useSaveVoucher, useVouchers } from '../../../hooks/api/useAdmin';
import { friendlyError } from '../../../utils/friendlyError';
import { ActiveBadge, AddButton, decimalOnly, ErrorText, Field, inputClass, peso, SaveButton, SectionHeader, Toggle } from '../components/fields';

// Voucher codes (design §7.5, decision 12): percent or fixed peso off, a
// minimum spend, valid dates and a use limit. Managers and admins. The
// cashier types the code on the register; the server checks it.

const dateInput = (iso: string | null) => (iso ? iso.slice(0, 10) : '');
const fromDate = (d: string) => (d ? new Date(`${d}T00:00:00`).toISOString() : null);
const toDate = (d: string) => (d ? new Date(`${d}T23:59:59`).toISOString() : null);

const describe = (v: VoucherRow) =>
    [
        v.kind === 'percent' ? `${v.value}% off` : `${peso(v.value)} off`,
        v.min_spend ? `min ${peso(v.min_spend)}` : null,
        v.valid_from || v.valid_to ? `${v.valid_from ? new Date(v.valid_from).toLocaleDateString('en-PH') : '…'} – ${v.valid_to ? new Date(v.valid_to).toLocaleDateString('en-PH') : '…'}` : null,
        `${v.used_count}${v.max_uses ? ` / ${v.max_uses}` : ''} used`,
    ]
        .filter(Boolean)
        .join(' · ');

const VoucherDialog = ({ open, voucher, onClose }: { open: boolean; voucher: VoucherRow | null; onClose: () => void }) => {
    const save = useSaveVoucher();
    const [f, setF] = useState({ code: '', kind: 'percent' as 'percent' | 'fixed', value: '', min: '', from: '', to: '', max: '', active: true });
    const [error, setError] = useState('');
    useEffect(() => {
        setError('');
        setF({
            code: voucher?.code ?? '',
            kind: voucher?.kind ?? 'percent',
            value: voucher ? String(voucher.value) : '',
            min: voucher?.min_spend ? String(voucher.min_spend) : '',
            from: dateInput(voucher?.valid_from ?? null),
            to: dateInput(voucher?.valid_to ?? null),
            max: voucher?.max_uses ? String(voucher.max_uses) : '',
            active: voucher?.is_active ?? true,
        });
    }, [voucher, open]);
    const set = (k: keyof typeof f) => (v: string | boolean) => setF((x) => ({ ...x, [k]: v }));
    return (
        <Modal isOpen={open} onClose={onClose} title={voucher ? `Edit ${voucher.code}` : 'New voucher'}>
            <form
                className="space-y-4"
                onSubmit={(e) => {
                    e.preventDefault();
                    setError('');
                    save.mutate(
                        {
                            id: voucher?.id ?? null,
                            body: {
                                code: f.code.trim(),
                                kind: f.kind,
                                value: Number(f.value),
                                min_spend: Number(f.min || 0),
                                valid_from: fromDate(f.from),
                                valid_to: toDate(f.to),
                                max_uses: f.max ? Number(f.max) : null,
                                is_active: f.active,
                            },
                        },
                        { onSuccess: onClose, onError: (err) => setError(friendlyError(err, 'Could not save the voucher.')) },
                    );
                }}
            >
                <Field label="Code" required hint="What the customer shows, e.g. SAVE50">
                    <input value={f.code} onChange={(e) => set('code')(e.target.value.replace(/[^A-Za-z0-9_-]/g, '').toUpperCase())} maxLength={40} className={`${inputClass} font-mono`} />
                </Field>
                <div className="grid grid-cols-2 gap-3">
                    <Field label="Type">
                        <select value={f.kind} onChange={(e) => set('kind')(e.target.value)} className={inputClass}>
                            <option value="percent">Percent off</option>
                            <option value="fixed">Pesos off</option>
                        </select>
                    </Field>
                    <Field label={f.kind === 'percent' ? 'Percent (1–100)' : 'Amount (₱)'} required>
                        <input value={f.value} onChange={(e) => set('value')(decimalOnly(e.target.value))} inputMode="decimal" className={`${inputClass} font-mono`} />
                    </Field>
                </div>
                <div className="grid grid-cols-2 gap-3">
                    <Field label="Minimum spend (₱)" hint="Empty = no minimum">
                        <input value={f.min} onChange={(e) => set('min')(decimalOnly(e.target.value))} inputMode="decimal" className={`${inputClass} font-mono`} />
                    </Field>
                    <Field label="Max uses" hint="Empty = unlimited">
                        <input value={f.max} onChange={(e) => set('max')(e.target.value.replace(/\D/g, ''))} inputMode="numeric" className={`${inputClass} font-mono`} />
                    </Field>
                </div>
                <div className="grid grid-cols-2 gap-3">
                    <Field label="Valid from">
                        <input type="date" value={f.from} onChange={(e) => set('from')(e.target.value)} className={inputClass} />
                    </Field>
                    <Field label="Valid to" hint="Until the end of that day">
                        <input type="date" value={f.to} onChange={(e) => set('to')(e.target.value)} className={inputClass} />
                    </Field>
                </div>
                <Toggle checked={f.active} onChange={set('active')} label={f.active ? 'Can be used' : 'Switched off'} />
                <ErrorText error={error} />
                <SaveButton busy={save.isPending} disabled={f.code.length < 3 || !f.value} />
            </form>
        </Modal>
    );
};

const VouchersTab = () => {
    const vouchers = useVouchers();
    const [dialog, setDialog] = useState<{ open: boolean; voucher: VoucherRow | null }>({ open: false, voucher: null });
    if (vouchers.isLoading) return <LoadingState label="Loading vouchers…" />;
    return (
        <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
            <SectionHeader title="Vouchers" hint="Codes the cashier types with the Voucher button." action={<AddButton label="Voucher" onClick={() => setDialog({ open: true, voucher: null })} />} />
            {vouchers.data?.length ? (
                <ul className="divide-y divide-slate-100!">
                    {vouchers.data.map((v) => (
                        <li key={v.id} className="flex flex-wrap items-center gap-3 py-3">
                            <span className="min-w-0 flex-1">
                                <span className={`block font-mono font-bold ${v.is_active ? 'text-slate-800' : 'text-slate-400 line-through'}`}>{v.code}</span>
                                <span className="block text-xs text-slate-500">{describe(v)}</span>
                            </span>
                            <ActiveBadge active={v.is_active} />
                            <button type="button" onClick={() => setDialog({ open: true, voucher: v })} className="rounded-xl px-3.5 py-2 text-sm font-bold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50">
                                Edit
                            </button>
                        </li>
                    ))}
                </ul>
            ) : (
                <p className="py-8 text-center text-sm text-slate-400">No vouchers yet.</p>
            )}
            <VoucherDialog open={dialog.open} voucher={dialog.voucher} onClose={() => setDialog({ open: false, voucher: null })} />
        </section>
    );
};

export default VouchersTab;
