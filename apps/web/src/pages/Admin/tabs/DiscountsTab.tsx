import { useEffect, useState } from 'react';
import type { DiscountTypeRow } from '@shared/model';
import Modal from '../../../components/modals/Modal';
import { LoadingState } from '../../../components/ui/Progress';
import { useDiscountTypesAdmin, useUpdateDiscountType } from '../../../hooks/api/useAdmin';
import { friendlyError } from '../../../utils/friendlyError';
import { ActiveBadge, decimalOnly, ErrorText, Field, inputClass, SaveButton, SectionHeader, Toggle } from '../components/fields';

// The register's discount buttons (design §7.5–7.6, decisions 11–12): rename,
// reorder, switch off. Only percent discounts (Student) have a rate to change;
// the Senior / PWD 20% (VAT-exempt) is set by law.

const KIND = { none: 'Regular price', percent: 'Percent off', senior_pwd: 'VAT-exempt + 20% (law)', voucher: 'Voucher code' } as const;

const EditDialog = ({ row, onClose }: { row: DiscountTypeRow | null; onClose: () => void }) => {
    const save = useUpdateDiscountType();
    const [f, setF] = useState({ name: '', rate: '', sort: '0', active: true });
    const [error, setError] = useState('');
    useEffect(() => {
        setError('');
        if (row) setF({ name: row.name, rate: String(Math.round(row.rate * 10000) / 100), sort: String(row.sort_order), active: row.is_active });
    }, [row]);
    return (
        <Modal isOpen={!!row} onClose={onClose} title={row ? `Edit ${row.code}` : ''}>
            {row && (
                <form
                    className="space-y-4"
                    onSubmit={(e) => {
                        e.preventDefault();
                        setError('');
                        save.mutate(
                            {
                                id: row.id,
                                body: { name: f.name.trim(), sort_order: Number(f.sort || 0), is_active: f.active, ...(row.rate_editable ? { rate: Number(f.rate) / 100 } : {}) },
                            },
                            { onSuccess: onClose, onError: (err) => setError(friendlyError(err, 'Could not save the discount.')) },
                        );
                    }}
                >
                    <Field label="Button name" required>
                        <input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} maxLength={60} className={inputClass} />
                    </Field>
                    <div className="grid grid-cols-2 gap-3">
                        <Field label="Rate (%)" hint={row.rate_editable ? '0–100' : 'Fixed'}>
                            <input
                                value={row.rate_editable ? f.rate : row.kind === 'senior_pwd' ? '20 (law)' : '—'}
                                disabled={!row.rate_editable}
                                onChange={(e) => setF({ ...f, rate: decimalOnly(e.target.value) })}
                                inputMode="decimal"
                                className={`${inputClass} font-mono`}
                            />
                        </Field>
                        <Field label="Order" hint="Lower comes first">
                            <input value={f.sort} onChange={(e) => setF({ ...f, sort: e.target.value.replace(/\D/g, '') })} inputMode="numeric" className={inputClass} />
                        </Field>
                    </div>
                    <Toggle checked={f.active} onChange={(active) => setF({ ...f, active })} label={f.active ? 'Button shown on the register' : 'Button hidden'} />
                    <ErrorText error={error} />
                    <SaveButton busy={save.isPending} disabled={!f.name.trim() || (row.rate_editable && (f.rate === '' || Number(f.rate) > 100))} />
                </form>
            )}
        </Modal>
    );
};

const DiscountsTab = () => {
    const types = useDiscountTypesAdmin();
    const [editing, setEditing] = useState<DiscountTypeRow | null>(null);
    if (types.isLoading) return <LoadingState label="Loading discounts…" />;
    return (
        <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
            <SectionHeader title="Discount buttons" hint="The buttons on the register's action bar. Vouchers have their own tab." />
            <ul className="divide-y divide-slate-100!">
                {(types.data ?? []).map((t) => (
                    <li key={t.id} className="flex flex-wrap items-center gap-3 py-3">
                        <span className="w-20 font-mono text-sm font-bold text-slate-700">{t.code}</span>
                        <span className="min-w-0 flex-1">
                            <span className="block font-semibold text-slate-800">{t.name}</span>
                            <span className="block text-xs text-slate-400">
                                {KIND[t.kind]}
                                {t.kind === 'percent' ? ` · ${Math.round(t.rate * 1000) / 10}%` : ''}
                                {t.requires_id ? ' · ID and name required' : ''}
                            </span>
                        </span>
                        <ActiveBadge active={t.is_active} on="Shown" off="Hidden" />
                        <button type="button" onClick={() => setEditing(t)} className="rounded-xl px-3.5 py-2 text-sm font-bold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50">
                            Edit
                        </button>
                    </li>
                ))}
            </ul>
            <EditDialog row={editing} onClose={() => setEditing(null)} />
        </section>
    );
};

export default DiscountsTab;
