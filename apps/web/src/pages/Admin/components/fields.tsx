import type { ReactNode } from 'react';

// Small form pieces for the setup screens (same look as the register's dialogs).

export const inputClass = 'mt-1 w-full rounded-xl bg-white px-3.5 py-2.5 text-base ring-1 ring-slate-200 outline-none focus:ring-2 focus:ring-orange-400 disabled:bg-slate-50 disabled:text-slate-400';

export const Field = ({ label, hint, children, required }: { label: string; hint?: string; children: ReactNode; required?: boolean }) => (
    <label className="block text-sm font-bold text-slate-700">
        {label}
        {required && <span className="text-rose-500"> *</span>}
        {children}
        {hint && <span className="mt-1 block text-xs font-medium text-slate-400">{hint}</span>}
    </label>
);

export const Toggle = ({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) => (
    <label className="flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-slate-700">
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            aria-label={label}
            onClick={() => onChange(!checked)}
            className={`relative h-6 w-11 shrink-0 rounded-full transition ${checked ? 'bg-emerald-500' : 'bg-slate-300'}`}
        >
            <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition ${checked ? 'left-[22px]' : 'left-0.5'}`} />
        </button>
        {label}
    </label>
);

export const ActiveBadge = ({ active, on = 'On', off = 'Off' }: { active: boolean; on?: string; off?: string }) => (
    <span className={`rounded-md px-2 py-0.5 text-xs font-bold ${active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>{active ? on : off}</span>
);

export const SaveButton = ({ busy, label = 'Save', disabled }: { busy: boolean; label?: string; disabled?: boolean }) => (
    <button type="submit" disabled={busy || disabled} className="w-full rounded-xl bg-orange-500 py-3 text-base font-bold text-white disabled:opacity-50">
        {busy ? 'Saving…' : label}
    </button>
);

export const ErrorText = ({ error }: { error: string }) => (error ? <p className="text-sm font-semibold text-rose-600">{error}</p> : null);

export const SectionHeader = ({ title, hint, action }: { title: string; hint?: string; action?: ReactNode }) => (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
            <h2 className="text-lg font-extrabold text-slate-900">{title}</h2>
            {hint && <p className="text-sm text-slate-500">{hint}</p>}
        </div>
        {action}
    </div>
);

export const AddButton = ({ onClick, label }: { onClick: () => void; label: string }) => (
    <button type="button" onClick={onClick} className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-slate-800">
        + {label}
    </button>
);

export const peso = (n: number) => `₱${n.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
/** "12.50" → 12.5; "" → null */
export const num = (v: string) => (v.trim() === '' ? null : Number(v));
export const decimalOnly = (v: string) => v.replace(/[^\d.]/g, '');
