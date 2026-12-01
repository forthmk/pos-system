import { Link, Navigate } from 'react-router-dom';
import { ChartColumn, LayoutGrid, Settings2, Sparkles, type LucideIcon } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { usePermission } from '../../hooks/usePermission';
import { SCREEN_HOME, screenOf } from '../../hooks/useScreen';

// Home of the cashier screens (UI reference "Welcome back"): who is signed in
// at which register, and a card per module — Menu & Register, Shift Reports &
// Z-Read, and Store Setup for the admin. Kitchen and kiosk terminals never
// see it: the terminal decides the screen.

const ROLE_LABEL = { admin: 'ADMIN', manager: 'MANAGER', cashier: 'CASHIER', chef: 'KITCHEN' } as const;

const ModuleCard = ({ to, icon: Icon, title, text, tone }: { to: string; icon: LucideIcon; title: string; text: string; tone: 'orange' | 'navy' }) => (
    <Link
        to={to}
        className={`group flex flex-col gap-6 rounded-3xl bg-white p-7 text-left shadow-sm ring-2 ring-slate-200 transition hover:shadow-xl ${
            tone === 'orange' ? 'hover:ring-orange-600' : 'hover:ring-slate-900'
        }`}
    >
        <span
            className={`flex h-14 w-14 items-center justify-center rounded-2xl transition ${
                tone === 'orange' ? 'bg-orange-50 text-orange-600 group-hover:bg-orange-600 group-hover:text-white' : 'bg-slate-100 text-slate-900 group-hover:bg-slate-900 group-hover:text-white'
            }`}
        >
            <Icon className="h-7 w-7" />
        </span>
        <span>
            <span className="block text-2xl font-black text-slate-900">{title}</span>
            <span className="mt-1 block text-sm text-slate-500">{text}</span>
        </span>
    </Link>
);

const Home = () => {
    const { principal } = useAuth();
    const { can } = usePermission();
    const screen = screenOf(principal);
    if (!principal || !screen) return null;
    if (screen !== 'register') return <Navigate to={SCREEN_HOME[screen]} replace />;
    const staff = principal.kind === 'staff' ? principal : null;

    return (
        <div className="mx-auto flex min-h-full w-full max-w-5xl flex-col justify-center space-y-8 p-6 sm:p-10">
            <div className="space-y-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-100 px-3 py-1 font-mono text-xs font-extrabold text-orange-600">
                    <Sparkles className="h-3.5 w-3.5" />
                    {staff?.terminal?.code ?? 'NO TERMINAL'} • ACTIVE {staff ? ROLE_LABEL[staff.role] : ''} SESSION
                </span>
                <h1 className="text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">Welcome back, {staff?.name ?? principal.name}</h1>
                <p className="text-sm text-slate-500">Select a module from the sidebar or launch directly below.</p>
            </div>

            <div className="grid gap-6 sm:grid-cols-2">
                {can('orders.settle') && (
                    <ModuleCard
                        to="/register"
                        icon={LayoutGrid}
                        tone="orange"
                        title="Menu & Register"
                        text="Ring up walk-in orders, scan kiosk slips, apply PWD / Senior / Student discounts and vouchers, and settle GCash, Cash or Card."
                    />
                )}
                {can('reports.view') && (
                    <ModuleCard
                        to="/reports"
                        icon={ChartColumn}
                        tone="navy"
                        title="Shift Reports & Z-Read"
                        text="Shift sales, tender reconciliation, cash drawer, voids, and Close Shift with the Z-reading."
                    />
                )}
                {can('settings.manage') && (
                    <ModuleCard
                        to="/admin"
                        icon={Settings2}
                        tone="navy"
                        title="Store Setup"
                        text="Admin only: menu and prices, discounts, vouchers and promotions, staff and PINs, screens and settings."
                    />
                )}
            </div>
        </div>
    );
};

export default Home;
