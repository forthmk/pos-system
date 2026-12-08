import { PropsWithChildren, Suspense } from 'react';
import App from '../../App';
import { LoadingState } from '../ui/Progress';
import Sidebar from './Sidebar';

// The cashier screens (Home, Menu, Report, Store Setup): the sidebar on the
// left (a bar on top on phones and portrait tablets), the page beside it.
// The kiosk and the kitchen display have full-screen layouts of their own.
const DefaultLayout = ({ children }: PropsWithChildren) => (
    <App>
        <div className="flex h-dvh overflow-hidden bg-[#F5F7FA] text-slate-900 max-md:!flex-col">
            <Sidebar />
            <main className="min-w-0 flex-1 overflow-y-auto">
                <Suspense fallback={<LoadingState fullPage />}>{children}</Suspense>
            </main>
        </div>
    </App>
);

export default DefaultLayout;
