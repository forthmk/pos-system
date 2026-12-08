import { useEffect } from 'react';

// A promotion starts or ends at a set time (menu.changes_at): read the menu
// again right then, so the kiosk and register show the new prices without
// waiting for anyone to tap. Timers longer than a day are left to the next
// read (browsers cap long timeouts anyway).
const DAY = 24 * 60 * 60 * 1000;

export function useRefreshAt(at: string | null | undefined, refresh: () => unknown) {
    useEffect(() => {
        if (!at) return;
        const wait = new Date(at).getTime() - Date.now() + 1000;
        if (wait > DAY) return;
        const id = window.setTimeout(() => void refresh(), Math.max(0, wait));
        return () => window.clearTimeout(id);
    }, [at, refresh]);
}
