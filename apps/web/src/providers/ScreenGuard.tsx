import type { PropsWithChildren } from 'react';
import { Navigate } from 'react-router-dom';
import { SCREEN_HOME, useScreen, type Screen } from '../hooks/useScreen';

// The terminal decides the screen: a page of the cashier screens opened at a
// kitchen terminal (or the other way round) goes to that terminal's own start
// page. Like PermissionGuard, not the security boundary — the API refuses a
// cashier at a kitchen screen and a chef at a register.
const ScreenGuard = ({ screen, children }: PropsWithChildren<{ screen: Screen }>) => {
    const current = useScreen();
    if (current && current !== screen) return <Navigate to={SCREEN_HOME[current]} replace />;
    return <>{children}</>;
};

export default ScreenGuard;
