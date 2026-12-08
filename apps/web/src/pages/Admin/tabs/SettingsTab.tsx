import { useEffect, useState } from 'react';
import { SETTINGS_SPEC, type SettingKey } from '@shared/model';
import { LoadingState } from '../../../components/ui/Progress';
import { useSaveSettings, useStoreSettings } from '../../../hooks/api/useAdmin';
import { friendlyError } from '../../../utils/friendlyError';
import { ErrorText, inputClass, SaveButton, SectionHeader } from '../components/fields';

// Store settings (design §6.2 settings): the timers and limits screens use,
// each within safe limits (SETTINGS_SPEC, shared with the API). Saving
// reaches kiosks and kitchen screens live (settings.changed). VAT 12% and the
// Senior / PWD 20% are set by law; kiosk online payment is off in version 1.

const SettingsTab = () => {
    const settings = useStoreSettings();
    const save = useSaveSettings();
    const [values, setValues] = useState<Record<string, string>>({});
    const [error, setError] = useState('');
    const [saved, setSaved] = useState(false);
    useEffect(() => {
        if (settings.data) setValues(Object.fromEntries(Object.entries(settings.data.values).map(([k, v]) => [k, String(v)])));
    }, [settings.data]);

    if (settings.isLoading || !settings.data) return <LoadingState label="Loading settings…" />;
    const { store, fixed } = settings.data;
    const invalid = SETTINGS_SPEC.find((s) => {
        const v = Number(values[s.key]);
        return values[s.key] === '' || Number.isNaN(v) || v < s.min || v > s.max;
    });
    const changed = SETTINGS_SPEC.filter((s) => Number(values[s.key]) !== settings.data.values[s.key as SettingKey]);

    return (
        <form
            className="space-y-6"
            onSubmit={(e) => {
                e.preventDefault();
                setError('');
                setSaved(false);
                save.mutate(Object.fromEntries(changed.map((s) => [s.key, Number(values[s.key])])), {
                    onSuccess: () => setSaved(true),
                    onError: (err) => setError(friendlyError(err, 'Could not save the settings.')),
                });
            }}
        >
            <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
                <SectionHeader title={`${store.name} · store ${store.code}`} hint="Timers and limits used by the kiosk, register and kitchen. Changes apply at once." />
                <ul className="divide-y divide-slate-100!">
                    {SETTINGS_SPEC.map((s) => {
                        const v = values[s.key] ?? '';
                        const bad = v === '' || Number(v) < s.min || Number(v) > s.max;
                        return (
                            <li key={s.key} className="flex flex-wrap items-center gap-3 py-3">
                                <label htmlFor={s.key} className="min-w-0 flex-1 font-semibold text-slate-800">
                                    {s.label}
                                    <span className="block text-xs font-medium text-slate-400">
                                        {s.min}–{s.max} {s.unit}
                                    </span>
                                </label>
                                <input
                                    id={s.key}
                                    value={v}
                                    onChange={(e) => setValues({ ...values, [s.key]: e.target.value.replace(/\D/g, '') })}
                                    inputMode="numeric"
                                    aria-invalid={bad}
                                    className={`${inputClass} mt-0 w-28 text-right font-mono ${bad ? 'ring-rose-400!' : ''}`}
                                />
                                <span className="w-16 text-sm text-slate-500">{s.unit}</span>
                            </li>
                        );
                    })}
                </ul>
            </section>

            <section className="rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-200">
                <h3 className="mb-2 text-sm font-extrabold tracking-wide text-slate-700">FIXED</h3>
                <ul className="space-y-1 text-sm text-slate-600">
                    <li>VAT: {Math.round(fixed.vat_rate * 100)}% (included in menu prices)</li>
                    <li>Senior Citizen / PWD: VAT-exempt + {Math.round(fixed.senior_pwd_rate * 100)}% off (law)</li>
                    <li>Kiosk online payment (GCash / card at the kiosk): {fixed.kiosk_online_payment === 'on' ? 'on' : 'off — paid at the counter (version 1)'}</li>
                </ul>
            </section>

            <ErrorText error={error || (invalid ? `${invalid.label}: ${invalid.min}–${invalid.max} ${invalid.unit}.` : '')} />
            {saved && !changed.length && <p className="text-sm font-semibold text-emerald-700">Saved. Screens use the new values now.</p>}
            <div className="max-w-xs">
                <SaveButton busy={save.isPending} disabled={!!invalid || !changed.length} label={changed.length ? `Save ${changed.length} change${changed.length > 1 ? 's' : ''}` : 'No changes'} />
            </div>
        </form>
    );
};

export default SettingsTab;
