import type { AuthDevice, AuthStaff } from '@shared/model';
import { useAuth } from './useAuth';

// The terminal decides the screen (shared TERMINAL_ROLES): staff signed in at a
// register use the cashier screens, at a kitchen screen the kitchen display —
// never both. The paired self-service kiosk has its ordering screen only.

export type Screen = 'register' | 'kitchen' | 'kiosk';

/** Where each screen starts. */
export const SCREEN_HOME: Record<Screen, string> = { register: '/home', kitchen: '/kitchen', kiosk: '/kiosk' };

export const screenOf = (principal: AuthStaff | AuthDevice | null): Screen | null => {
    if (!principal) return null;
    if (principal.kind === 'device') return principal.type === 'kiosk' ? 'kiosk' : 'kitchen';
    return principal.terminal?.type === 'kds' ? 'kitchen' : 'register';
};

export function useScreen() {
    const { principal } = useAuth();
    return screenOf(principal);
}
