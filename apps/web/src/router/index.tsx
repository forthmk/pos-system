import { createBrowserRouter } from 'react-router-dom';
import BlankLayout from '../components/Layouts/BlankLayout';
import DefaultLayout from '../components/Layouts/DefaultLayout';
import KioskLayout from '../components/Layouts/KioskLayout';
import AuthGuard from '../providers/AuthGuard';
import PermissionGuard from '../providers/PermissionGuard';
import ScreenGuard from '../providers/ScreenGuard';
import { routes } from './routes';

// Every sidebar / kiosk page needs someone signed in, and so does any blank page
// marked `auth`. A route naming a `screen` opens only on that kind of terminal;
// one naming a `permission` also needs that permission.
const router = createBrowserRouter(
    routes.map(({ auth, permission, screen, layout, ...route }) => {
        const allowed = permission ? <PermissionGuard permission={permission}>{route.element}</PermissionGuard> : route.element;
        const element = screen ? <ScreenGuard screen={screen}>{allowed}</ScreenGuard> : allowed;
        const page =
            layout === 'blank' ? (
                <BlankLayout>{element}</BlankLayout>
            ) : layout === 'kiosk' ? (
                <KioskLayout>{element}</KioskLayout>
            ) : (
                <DefaultLayout>{element}</DefaultLayout>
            );
        return { ...route, element: layout !== 'blank' || auth ? <AuthGuard>{page}</AuthGuard> : page };
    }),
);

export default router;
