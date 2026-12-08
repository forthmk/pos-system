import { lazy, type ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import type { Permission } from '@shared/utils';
import type { Screen } from '../hooks/useScreen';

const PinLogin = lazy(() => import('../pages/Login/PinLogin'));
const PairScreen = lazy(() => import('../pages/Login/PairScreen'));
const Home = lazy(() => import('../pages/Home/Home'));
const Kiosk = lazy(() => import('../pages/Kiosk/Kiosk'));
const Register = lazy(() => import('../pages/Register/Register'));
const Kitchen = lazy(() => import('../pages/Kitchen/Kitchen'));
const Reports = lazy(() => import('../pages/Reports/Reports'));
const Admin = lazy(() => import('../pages/Admin/Admin'));
const Error404 = lazy(() => import('../pages/Error404'));

// layout 'default' = cashier sidebar + signed-in only; 'kiosk' = full screen +
// signed-in only. 'blank' pages are open unless they set `auth`. A page that
// needs a permission names it (PermissionGuard); `screen` = which terminal's
// screens it belongs to — register, kitchen or kiosk (ScreenGuard).
export type AppRoute = {
    path: string;
    element: ReactNode;
    layout: 'default' | 'blank' | 'kiosk';
    auth?: boolean;
    permission?: Permission;
    screen?: Screen;
};

export const routes: AppRoute[] = [
    { path: '/', element: <Navigate to="/home" replace />, layout: 'blank' },
    { path: '/login', element: <PinLogin />, layout: 'blank' },
    { path: '/pair', element: <PairScreen />, layout: 'blank' },
    { path: '/home', element: <Home />, layout: 'default', screen: 'register' },
    // The self-service kiosk (design §5.1): a paired kiosk opens here.
    { path: '/kiosk', element: <Kiosk />, layout: 'kiosk', permission: 'orders.create', screen: 'kiosk' },
    // The cashier register (design §5.3–5.4, §5.10).
    { path: '/register', element: <Register />, layout: 'default', permission: 'orders.settle', screen: 'register' },
    // Shift Sales & Z-Reading (design §5.7, §7.9): report, close shift, void, export.
    { path: '/reports', element: <Reports />, layout: 'default', permission: 'reports.view', screen: 'register' },
    // The kitchen display (design §5.5–5.6): staff who sign in at a kitchen screen with their PIN.
    { path: '/kitchen', element: <Kitchen />, layout: 'kiosk', permission: 'kds.use', screen: 'kitchen' },
    // Store Setup (design §8.1): the admin only, at a register.
    { path: '/admin', element: <Admin />, layout: 'default', permission: 'settings.manage', screen: 'register' },
    { path: '*', element: <Error404 />, layout: 'blank' },
];
