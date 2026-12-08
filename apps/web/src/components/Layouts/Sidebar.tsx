import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { ChartColumn, LayoutGrid, Settings2, Utensils, type LucideIcon } from 'lucide-react';
import { useCurrentShift } from '../../hooks/api/usePos';
import { useAuth } from '../../hooks/useAuth';
import { usePermission } from '../../hooks/usePermission';
import LogoutButton from './LogoutButton';

// The cashier screens' sidebar (UI reference): QUICKBITE · terminal · who is
// signed in; Report and Menu (and Store Setup for the admin); at the bottom
// the shift, the clock and Lock / Sign Out. Phones and portrait tablets get
// it as a bar along the top.

interface Item {
    to: string;
    label: string;
    icon: LucideIcon;
    /** Colour when open (reference: Report navy, Menu orange). */
    active: string;
    show: boolean;
}

const Clock = () => {
    const [now, setNow] = useState(() => new Date());
    useEffect(() => {
        const t = window.setInterval(() => setNow(new Date()), 1000);
        return () => window.clearInterval(t);
    }, []);
    return <span className="font-mono text-xs font-bold tabular-nums text-slate-500">{now.toLocaleTimeString('en-GB', { hour12: false })}</span>;
};

const ShiftBadge = () => {
    const shift = useCurrentShift();
    if (shift.isLoading) return null;
    const open = !!shift.data;
    return (
        <span
            className={`flex items-center gap-2 rounded-xl px-3 py-2 font-mono text-[11px] font-bold ring-1 ${
                open ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : 'bg-slate-50 text-slate-500 ring-slate-200'
            }`}
        >
            <span className={`h-2 w-2 shrink-0 rounded-full ${open ? 'animate-pulse bg-emerald-500' : 'bg-slate-400'}`} />
            {open ? 'SHIFT OPEN' : 'NO OPEN SHIFT'}
        </span>
    );
};

const Sidebar = () => {
    const { principal } = useAuth();
    const { can } = usePermission();
    const staff = principal?.kind === 'staff' ? principal : null;

    const items: Item[] = [
        { to: '/reports', label: 'Report', icon: ChartColumn, active: 'bg-slate-900 text-white', show: can('reports.view') },
        { to: '/register', label: 'Menu', icon: LayoutGrid, active: 'bg-orange-600 text-white', show: can('orders.settle') },
        { to: '/admin', label: 'Store Setup', icon: Settings2, active: 'bg-slate-900 text-white', show: can('settings.manage') },
    ];

    return (
        <aside className="z-30 flex w-60 shrink-0 flex-col justify-between border-r border-slate-200 bg-white max-md:!w-full max-md:!flex-row max-md:!items-center max-md:!gap-2 max-md:!border-r-0 max-md:!border-b max-md:!px-3 max-md:!py-2">
            <div className="min-w-0 max-md:!flex max-md:!items-center max-md:!gap-2">
                <Link to="/home" className="flex min-w-0 items-center gap-3 border-b border-slate-100 px-5 py-5 max-md:!border-b-0 max-md:!p-0" aria-label="QuickBite — home">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-600 text-white shadow-sm">
                        <Utensils className="h-5 w-5" />
                    </span>
                    <span className="min-w-0 max-sm:!hidden">
                        <span className="block text-sm font-black tracking-[0.15em] text-slate-900">QUICKBITE</span>
                        <span className="block truncate font-mono text-[11px] font-bold text-slate-400">
                            {staff?.terminal?.code ?? '—'} • {staff?.name}
                        </span>
                    </span>
                </Link>
                <nav className="flex flex-col gap-2 p-3 max-md:!flex-row max-md:!gap-1.5 max-md:!p-0" aria-label="Cashier screens">
                    {items
                        .filter((i) => i.show)
                        .map(({ to, label, icon: Icon, active }) => (
                            <NavLink
                                key={to}
                                to={to}
                                className={({ isActive }) =>
                                    `flex items-center gap-3 rounded-xl px-4 py-3.5 text-sm font-extrabold transition max-md:!px-3.5 max-md:!py-2.5 ${
                                        isActive ? `${active} shadow-sm` : 'text-slate-700 hover:bg-slate-100'
                                    }`
                                }
                            >
                                {({ isActive }) => (
                                    <>
                                        <Icon className={`h-4 w-4 shrink-0 ${isActive ? (to === '/register' ? 'text-white' : 'text-orange-400') : 'text-slate-500'}`} />
                                        <span className="max-sm:!hidden">{label}</span>
                                    </>
                                )}
                            </NavLink>
                        ))}
                </nav>
            </div>
            <div className="flex flex-col gap-2 border-t border-slate-100 p-4 max-md:!flex-row max-md:!items-center max-md:!border-t-0 max-md:!p-0">
                {can('shifts.use') && (
                    <div className="max-md:!hidden">
                        <ShiftBadge />
                    </div>
                )}
                <div className="px-1 max-md:!hidden">
                    <Clock />
                </div>
                <LogoutButton />
            </div>
        </aside>
    );
};

export default Sidebar;
