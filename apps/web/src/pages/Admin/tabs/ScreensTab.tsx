import { useEffect, useState } from 'react';
import { Copy, Link2, Unlink } from 'lucide-react';
import type { KdsStationRow, PairTerminalResponse, TerminalRow } from '@shared/model';
import Modal from '../../../components/modals/Modal';
import { LoadingState } from '../../../components/ui/Progress';
import { useCreateTerminal, usePairTerminal, useSaveStation, useStations, useTerminals, useUnpairTerminal, useUpdateTerminal } from '../../../hooks/api/useAdmin';
import { useConfirm } from '../../../hooks/useConfirm';
import { friendlyError } from '../../../utils/friendlyError';
import { ActiveBadge, AddButton, ErrorText, Field, inputClass, SaveButton, SectionHeader, Toggle } from '../components/fields';

/* ──────────────────────────────────────────────────────────────────────────
 * Screens (design §2.2): cashier registers (staff sign in with a PIN),
 * self-service kiosks (paired once with a device code) and kitchen displays
 * (kitchen staff sign in there with their PIN, like at a register)
 * and the kitchen stations tickets are routed to.
 *
 *   Pair    makes a new device code, shown ONCE — type / paste it on that
 *           screen's "Set up this screen" page. Pairing again cuts off the
 *           old screen.
 *   Unpair  a lost or replaced tablet stops working at once.
 * ────────────────────────────────────────────────────────────────────────── */

const TYPE = { pos: 'Cashier register', kiosk: 'Self-service kiosk', kds: 'Kitchen display' } as const;

const TerminalDialog = ({ open, terminal, stations, onClose }: { open: boolean; terminal: TerminalRow | null; stations: KdsStationRow[]; onClose: () => void }) => {
    const create = useCreateTerminal();
    const update = useUpdateTerminal();
    const [f, setF] = useState({ code: '', type: 'kiosk' as TerminalRow['type'], name: '', station: '', active: true });
    const [error, setError] = useState('');
    useEffect(() => {
        setError('');
        setF({ code: terminal?.code ?? '', type: terminal?.type ?? 'kiosk', name: terminal?.name ?? '', station: terminal?.kds_station_id ? String(terminal.kds_station_id) : '', active: terminal?.is_active ?? true });
    }, [terminal, open]);
    const station = f.type === 'kds' && f.station ? Number(f.station) : null;
    return (
        <Modal isOpen={open} onClose={onClose} title={terminal ? `Edit ${terminal.code}` : 'New screen'}>
            <form
                className="space-y-4"
                onSubmit={(e) => {
                    e.preventDefault();
                    setError('');
                    const done = { onSuccess: onClose, onError: (err: unknown) => setError(friendlyError(err, 'Could not save the screen.')) };
                    if (terminal) update.mutate({ id: terminal.id, body: { name: f.name.trim(), is_active: f.active, ...(terminal.type === 'kds' ? { kds_station_id: station } : {}) } }, done);
                    else create.mutate({ code: f.code.trim(), type: f.type, name: f.name.trim(), kds_station_id: station }, done);
                }}
            >
                <div className="grid grid-cols-2 gap-3">
                    <Field label="Code" required={!terminal} hint={terminal ? 'Can’t be changed' : 'e.g. KIOSK-02, POS-02'}>
                        <input
                            value={f.code}
                            disabled={!!terminal}
                            onChange={(e) => setF({ ...f, code: e.target.value.replace(/[^A-Za-z0-9-]/g, '').toUpperCase() })}
                            maxLength={20}
                            className={`${inputClass} font-mono`}
                        />
                    </Field>
                    <Field label="Type" hint={terminal ? 'Can’t be changed' : undefined}>
                        <select value={f.type} disabled={!!terminal} onChange={(e) => setF({ ...f, type: e.target.value as TerminalRow['type'] })} className={inputClass}>
                            {(Object.keys(TYPE) as TerminalRow['type'][]).map((t) => (
                                <option key={t} value={t}>
                                    {TYPE[t]}
                                </option>
                            ))}
                        </select>
                    </Field>
                </div>
                <Field label="Name" required hint="Where it is, e.g. Kiosk by the door">
                    <input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} maxLength={60} className={inputClass} />
                </Field>
                {f.type === 'kds' && (
                    <Field label="Kitchen station" hint="Which tickets this screen shows">
                        <select value={f.station} onChange={(e) => setF({ ...f, station: e.target.value })} className={inputClass}>
                            <option value="">Every station</option>
                            {stations.map((s) => (
                                <option key={s.id} value={s.id}>
                                    {s.code} · {s.name}
                                </option>
                            ))}
                        </select>
                    </Field>
                )}
                {terminal && <Toggle checked={f.active} onChange={(active) => setF({ ...f, active })} label={f.active ? 'In use' : 'Switched off — can’t be used'} />}
                <ErrorText error={error} />
                <SaveButton busy={create.isPending || update.isPending} disabled={!f.name.trim() || (!terminal && f.code.length < 2)} />
            </form>
        </Modal>
    );
};

/** The device code, shown once. */
const PairedDialog = ({ paired, onClose }: { paired: PairTerminalResponse | null; onClose: () => void }) => {
    const [copied, setCopied] = useState(false);
    useEffect(() => setCopied(false), [paired]);
    return (
        <Modal isOpen={!!paired} onClose={onClose} title={paired ? `Device code for ${paired.terminal.code}` : ''}>
            {paired && (
                <div className="space-y-4">
                    <p className="text-slate-600">
                        On the {TYPE[paired.terminal.type as TerminalRow['type']].toLowerCase()}, open <b>Set up this screen as a self-service kiosk</b> on the sign-in page and paste this code. It is shown{' '}
                        <b>only now</b>.
                    </p>
                    <code className="block break-all rounded-xl bg-slate-900 p-4 font-mono text-sm text-emerald-300 select-all">{paired.device_token}</code>
                    <div className="grid grid-cols-2 gap-3">
                        <button
                            type="button"
                            onClick={() =>
                                void navigator.clipboard?.writeText(paired.device_token).then(
                                    () => setCopied(true),
                                    () => setCopied(false),
                                )
                            }
                            className="flex items-center justify-center gap-2 rounded-xl py-3 font-bold text-slate-700 ring-1 ring-slate-300"
                        >
                            <Copy className="h-4 w-4" /> {copied ? 'Copied' : 'Copy code'}
                        </button>
                        <button type="button" onClick={onClose} className="rounded-xl bg-slate-900 py-3 font-bold text-white">
                            Done
                        </button>
                    </div>
                </div>
            )}
        </Modal>
    );
};

const StationDialog = ({ open, station, onClose }: { open: boolean; station: KdsStationRow | null; onClose: () => void }) => {
    const save = useSaveStation();
    const [f, setF] = useState({ code: '', name: '', active: true });
    const [error, setError] = useState('');
    useEffect(() => {
        setError('');
        setF({ code: station?.code ?? '', name: station?.name ?? '', active: station?.is_active ?? true });
    }, [station, open]);
    return (
        <Modal isOpen={open} onClose={onClose} title={station ? `Edit ${station.code}` : 'New kitchen station'}>
            <form
                className="space-y-4"
                onSubmit={(e) => {
                    e.preventDefault();
                    setError('');
                    save.mutate(
                        { id: station?.id ?? null, body: { code: f.code.trim(), name: f.name.trim(), is_active: f.active } },
                        { onSuccess: onClose, onError: (err) => setError(friendlyError(err, 'Could not save the station.')) },
                    );
                }}
            >
                <div className="grid grid-cols-[9rem_1fr] gap-3">
                    <Field label="Code" required hint="e.g. DRINKS-01">
                        <input value={f.code} onChange={(e) => setF({ ...f, code: e.target.value.replace(/[^A-Za-z0-9-]/g, '').toUpperCase() })} maxLength={20} className={`${inputClass} font-mono`} />
                    </Field>
                    <Field label="Name" required>
                        <input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} maxLength={60} className={inputClass} />
                    </Field>
                </div>
                <Toggle checked={f.active} onChange={(active) => setF({ ...f, active })} label={f.active ? 'In use' : 'Switched off'} />
                <p className="text-xs text-slate-400">Send a category's items here in Menu → Edit category → Kitchen station.</p>
                <ErrorText error={error} />
                <SaveButton busy={save.isPending} disabled={f.code.length < 2 || !f.name.trim()} />
            </form>
        </Modal>
    );
};

const ScreensTab = () => {
    const terminals = useTerminals();
    const stations = useStations();
    const pair = usePairTerminal();
    const unpair = useUnpairTerminal();
    const { confirm, confirmDialog } = useConfirm();
    const [terminalDialog, setTerminalDialog] = useState<{ open: boolean; terminal: TerminalRow | null }>({ open: false, terminal: null });
    const [stationDialog, setStationDialog] = useState<{ open: boolean; station: KdsStationRow | null }>({ open: false, station: null });
    const [paired, setPaired] = useState<PairTerminalResponse | null>(null);
    const [error, setError] = useState('');

    if (terminals.isLoading || stations.isLoading) return <LoadingState label="Loading screens…" />;
    const stationCode = (id: number | null) => (id ? (stations.data?.find((s) => s.id === id)?.code ?? '—') : 'every station');

    const doPair = async (t: TerminalRow) => {
        setError('');
        if (t.paired && !(await confirm({ title: `Pair ${t.code} again?`, description: 'The screen using the old code stops working until the new code is entered.', confirmLabel: 'Make a new code', tone: 'danger' }))) return;
        pair.mutate(t.id, { onSuccess: setPaired, onError: (e) => setError(friendlyError(e, 'Could not pair the screen.')) });
    };
    const doUnpair = async (t: TerminalRow) => {
        setError('');
        if (!(await confirm({ title: `Unpair ${t.code}?`, description: 'That screen stops working at once (use this for a lost or replaced tablet). Pair it again to use it.', confirmLabel: 'Unpair', tone: 'danger' }))) return;
        unpair.mutate(t.id, { onError: (e) => setError(friendlyError(e, 'Could not unpair the screen.')) });
    };

    return (
        <div className="space-y-6">
            <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
                <SectionHeader title="Screens" hint="Registers and kitchen displays: staff sign in with their PIN — the terminal decides the screen. Kiosks are paired once." action={<AddButton label="Screen" onClick={() => setTerminalDialog({ open: true, terminal: null })} />} />
                <ErrorText error={error} />
                <ul className="divide-y divide-slate-100!">
                    {(terminals.data ?? []).map((t) => (
                        <li key={t.id} className="flex flex-wrap items-center gap-3 py-3">
                            <span className="w-24 font-mono text-sm font-bold text-slate-700">{t.code}</span>
                            <span className="min-w-0 flex-1">
                                <span className={`block font-semibold ${t.is_active ? 'text-slate-800' : 'text-slate-400 line-through'}`}>{t.name}</span>
                                <span className="block text-xs text-slate-500">
                                    {TYPE[t.type]}
                                    {t.type === 'kds' ? ` · ${stationCode(t.kds_station_id)}` : ''}
                                    {t.last_seen_at ? ` · last seen ${new Date(t.last_seen_at).toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' })}` : ''}
                                </span>
                            </span>
                            {t.type === 'kiosk' ? (
                                <span className={`rounded-md px-2 py-0.5 text-xs font-bold ${t.paired ? 'bg-sky-50 text-sky-700' : 'bg-amber-50 text-amber-700'}`}>{t.paired ? 'Paired' : 'Not paired'}</span>
                            ) : (
                                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-600">Staff PIN</span>
                            )}
                            <ActiveBadge active={t.is_active} on="In use" off="Off" />
                            <div className="flex gap-2">
                                {t.type === 'kiosk' && t.is_active && (
                                    <button type="button" onClick={() => void doPair(t)} className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-bold text-sky-700 ring-1 ring-sky-200 hover:bg-sky-50">
                                        <Link2 className="h-4 w-4" /> {t.paired ? 'New code' : 'Pair'}
                                    </button>
                                )}
                                {t.paired && (
                                    <button type="button" onClick={() => void doUnpair(t)} className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-bold text-rose-600 ring-1 ring-rose-200 hover:bg-rose-50">
                                        <Unlink className="h-4 w-4" /> Unpair
                                    </button>
                                )}
                                <button type="button" onClick={() => setTerminalDialog({ open: true, terminal: t })} className="rounded-xl px-3.5 py-2 text-sm font-bold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50">
                                    Edit
                                </button>
                            </div>
                        </li>
                    ))}
                </ul>
            </section>

            <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
                <SectionHeader title="Kitchen stations" hint="Where kitchen tickets go. Version 1 uses one station for everything." action={<AddButton label="Station" onClick={() => setStationDialog({ open: true, station: null })} />} />
                <ul className="divide-y divide-slate-100!">
                    {(stations.data ?? []).map((s) => (
                        <li key={s.id} className="flex items-center gap-3 py-3">
                            <span className="w-28 font-mono text-sm font-bold text-slate-700">{s.code}</span>
                            <span className={`min-w-0 flex-1 font-semibold ${s.is_active ? 'text-slate-800' : 'text-slate-400 line-through'}`}>{s.name}</span>
                            <ActiveBadge active={s.is_active} on="In use" off="Off" />
                            <button type="button" onClick={() => setStationDialog({ open: true, station: s })} className="rounded-xl px-3.5 py-2 text-sm font-bold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50">
                                Edit
                            </button>
                        </li>
                    ))}
                </ul>
            </section>

            <TerminalDialog open={terminalDialog.open} terminal={terminalDialog.terminal} stations={stations.data ?? []} onClose={() => setTerminalDialog({ open: false, terminal: null })} />
            <StationDialog open={stationDialog.open} station={stationDialog.station} onClose={() => setStationDialog({ open: false, station: null })} />
            <PairedDialog paired={paired} onClose={() => setPaired(null)} />
            {confirmDialog}
        </div>
    );
};

export default ScreensTab;
