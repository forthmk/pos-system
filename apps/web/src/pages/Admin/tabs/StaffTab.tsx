import { useEffect, useState } from 'react';
import type { UserRow } from '@shared/model';
import type { Role } from '@shared/utils';
import Modal from '../../../components/modals/Modal';
import { LoadingState } from '../../../components/ui/Progress';
import { useCreateUser, useUpdateUser, useUsers } from '../../../hooks/api/useAdmin';
import { useAuth } from '../../../hooks/useAuth';
import { friendlyError } from '../../../utils/friendlyError';
import { ActiveBadge, AddButton, ErrorText, Field, inputClass, SaveButton, SectionHeader, Toggle } from '../components/fields';

// Staff (design §2.2): who signs in with which role. PINs are 4–8 digits and
// stored only as a hash — a forgotten PIN is reset here, never shown. The
// store always keeps one active admin; nobody switches themselves off.

const ROLE: Record<Role, { label: string; hint: string }> = {
    admin: { label: 'Admin', hint: 'Everything, including this setup' },
    manager: { label: 'Manager', hint: 'Register or kitchen screen, voids, reports, export' },
    cashier: { label: 'Cashier', hint: 'Signs in at a register: menu, own shift report' },
    chef: { label: 'Chef', hint: 'Signs in at a kitchen screen with their PIN' },
};

const UserDialog = ({ open, user, onClose }: { open: boolean; user: UserRow | null; onClose: () => void }) => {
    const create = useCreateUser();
    const update = useUpdateUser();
    const [f, setF] = useState({ username: '', name: '', role: 'cashier' as Role, pin: '', active: true });
    const [error, setError] = useState('');
    useEffect(() => {
        setError('');
        setF({ username: user?.username ?? '', name: user?.name ?? '', role: user?.role ?? 'cashier', pin: '', active: user?.is_active ?? true });
    }, [user, open]);
    const busy = create.isPending || update.isPending;
    const pinOk = user ? f.pin === '' || /^\d{4,8}$/.test(f.pin) : /^\d{4,8}$/.test(f.pin);
    return (
        <Modal isOpen={open} onClose={onClose} title={user ? `Edit ${user.name}` : 'New staff member'}>
            <form
                className="space-y-4"
                onSubmit={(e) => {
                    e.preventDefault();
                    setError('');
                    const done = { onSuccess: onClose, onError: (err: unknown) => setError(friendlyError(err, 'Could not save.')) };
                    if (user) update.mutate({ id: user.id, body: { name: f.name.trim(), role: f.role, is_active: f.active, ...(f.pin ? { pin: f.pin } : {}) } }, done);
                    else create.mutate({ username: f.username.trim(), name: f.name.trim(), role: f.role, pin: f.pin }, done);
                }}
            >
                <div className="grid grid-cols-2 gap-3">
                    <Field label="Username" required={!user} hint={user ? 'Can’t be changed' : 'Typed at sign-in'}>
                        <input
                            value={f.username}
                            disabled={!!user}
                            onChange={(e) => setF({ ...f, username: e.target.value.replace(/[^A-Za-z0-9._-]/g, '').toLowerCase() })}
                            maxLength={60}
                            autoComplete="off"
                            className={inputClass}
                        />
                    </Field>
                    <Field label="Name" required>
                        <input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} maxLength={120} className={inputClass} />
                    </Field>
                </div>
                <Field label="Role" hint={ROLE[f.role].hint}>
                    <select value={f.role} onChange={(e) => setF({ ...f, role: e.target.value as Role })} className={inputClass}>
                        {(Object.keys(ROLE) as Role[]).map((r) => (
                            <option key={r} value={r}>
                                {ROLE[r].label}
                            </option>
                        ))}
                    </select>
                </Field>
                <Field label={user ? 'New PIN' : 'PIN'} required={!user} hint={user ? 'Leave empty to keep the current PIN' : '4–8 digits'}>
                    <input
                        value={f.pin}
                        onChange={(e) => setF({ ...f, pin: e.target.value.replace(/\D/g, '').slice(0, 8) })}
                        type="password"
                        inputMode="numeric"
                        autoComplete="new-password"
                        className={`${inputClass} font-mono tracking-widest`}
                    />
                </Field>
                {user && <Toggle checked={f.active} onChange={(active) => setF({ ...f, active })} label={f.active ? 'Can sign in' : 'Switched off — can’t sign in'} />}
                <ErrorText error={error} />
                <SaveButton busy={busy} disabled={!f.name.trim() || (!user && f.username.length < 3) || !pinOk} />
            </form>
        </Modal>
    );
};

const StaffTab = () => {
    const { principal } = useAuth();
    const users = useUsers();
    const [dialog, setDialog] = useState<{ open: boolean; user: UserRow | null }>({ open: false, user: null });
    if (users.isLoading) return <LoadingState label="Loading staff…" />;
    return (
        <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
            <SectionHeader title="Staff" hint="Everyone who signs in with a PIN." action={<AddButton label="Staff" onClick={() => setDialog({ open: true, user: null })} />} />
            <ul className="divide-y divide-slate-100!">
                {(users.data ?? []).map((u) => (
                    <li key={u.id} className="flex flex-wrap items-center gap-3 py-3">
                        <span className="min-w-0 flex-1">
                            <span className={`block font-semibold ${u.is_active ? 'text-slate-800' : 'text-slate-400 line-through'}`}>
                                {u.name}
                                {principal?.kind === 'staff' && principal.id === u.id && <span className="ml-2 text-xs font-bold text-orange-600">you</span>}
                            </span>
                            <span className="block text-xs text-slate-500">
                                {u.username} · {ROLE[u.role].label} · {u.last_login_at ? `last sign-in ${new Date(u.last_login_at).toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' })}` : 'never signed in'}
                            </span>
                        </span>
                        <ActiveBadge active={u.is_active} on="Active" off="Off" />
                        <button type="button" onClick={() => setDialog({ open: true, user: u })} className="rounded-xl px-3.5 py-2 text-sm font-bold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50">
                            Edit
                        </button>
                    </li>
                ))}
            </ul>
            <UserDialog open={dialog.open} user={dialog.user} onClose={() => setDialog({ open: false, user: null })} />
        </section>
    );
};

export default StaffTab;
