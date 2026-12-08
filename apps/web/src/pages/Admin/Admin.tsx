import { lazy, Suspense } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { Permission } from '@shared/utils';
import { LoadingState } from '../../components/ui/Progress';
import { useLiveFeed } from '../../hooks/useLiveFeed';
import { usePermission } from '../../hooks/usePermission';

/* ──────────────────────────────────────────────────────────────────────────
 * Store Setup (design §8.1 /api/admin/*). One page, a tab per area, each tab
 * shown only to who may use it (packages/shared/utils/permissions.ts):
 * the admin only (Store Setup is the admin's). The open tab is in the URL
 * (?tab=menu) so a refresh stays put.
 * ────────────────────────────────────────────────────────────────────────── */

const MenuTab = lazy(() => import('./tabs/MenuTab'));
const PromotionsTab = lazy(() => import('./tabs/PromotionsTab'));
const DiscountsTab = lazy(() => import('./tabs/DiscountsTab'));
const VouchersTab = lazy(() => import('./tabs/VouchersTab'));
const StaffTab = lazy(() => import('./tabs/StaffTab'));
const ScreensTab = lazy(() => import('./tabs/ScreensTab'));
const SettingsTab = lazy(() => import('./tabs/SettingsTab'));

const TABS: { key: string; label: string; permission: Permission; Tab: React.ComponentType }[] = [
    { key: 'menu', label: 'Menu', permission: 'menu.edit', Tab: MenuTab },
    { key: 'promotions', label: 'Promotions', permission: 'promotions.manage', Tab: PromotionsTab },
    { key: 'discounts', label: 'Discounts', permission: 'settings.manage', Tab: DiscountsTab },
    { key: 'vouchers', label: 'Vouchers', permission: 'vouchers.manage', Tab: VouchersTab },
    { key: 'staff', label: 'Staff', permission: 'users.manage', Tab: StaffTab },
    { key: 'screens', label: 'Screens', permission: 'terminals.manage', Tab: ScreensTab },
    { key: 'settings', label: 'Settings', permission: 'settings.manage', Tab: SettingsTab },
];

const Admin = () => {
    const { can } = usePermission();
    // Menu / settings edits made elsewhere (another admin) show here too.
    useLiveFeed();
    const [params, setParams] = useSearchParams();
    const tabs = TABS.filter((t) => can(t.permission));
    const active = tabs.find((t) => t.key === params.get('tab')) ?? tabs[0];

    return (
        <div className="mx-auto max-w-[1400px] space-y-5 p-3 sm:p-5">
            <div>
                <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Store Setup</h1>
                <p className="mt-1 text-sm font-medium text-slate-500">Menu, promotions, discounts, vouchers, staff, screens and settings. Nothing is deleted — switch it off instead.</p>
            </div>
            <nav className="flex gap-1 overflow-x-auto rounded-xl bg-slate-100 p-1 ring-1 ring-slate-200" aria-label="Setup sections">
                {tabs.map((t) => (
                    <button
                        key={t.key}
                        type="button"
                        onClick={() => setParams({ tab: t.key }, { replace: true })}
                        aria-current={t.key === active?.key ? 'page' : undefined}
                        className={`shrink-0 rounded-lg px-4 py-2 text-sm font-bold transition ${t.key === active?.key ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
                    >
                        {t.label}
                    </button>
                ))}
            </nav>
            <Suspense fallback={<LoadingState label="Loading…" />}>{active ? <active.Tab /> : <p className="text-slate-500">Nothing to set up for your role.</p>}</Suspense>
        </div>
    );
};

export default Admin;
