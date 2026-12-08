import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import ConfirmDialog from '../dialogs/ConfirmDialog';

// Lock / Sign Out. It asks first, so a stray tap doesn't end the session; the
// next person signs in with their own username and PIN. `sidebar`: the row at
// the bottom of the cashier sidebar; `pill`: the kitchen display's header.
const LogoutButton = ({ variant = 'sidebar' }: { variant?: 'sidebar' | 'pill' }) => {
    const navigate = useNavigate();
    const { logout } = useAuth();
    const [confirmLogout, setConfirmLogout] = useState(false);

    return (
        <>
            <button
                type="button"
                onClick={() => setConfirmLogout(true)}
                aria-label="Lock / Sign Out"
                className={
                    variant === 'sidebar'
                        ? 'flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-bold text-slate-500 transition hover:bg-rose-50 hover:text-rose-600'
                        : 'flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-bold text-slate-500 ring-1 ring-slate-200 transition hover:bg-rose-50 hover:text-rose-600'
                }
            >
                <LogOut className="h-4 w-4 shrink-0" />
                <span className={variant === 'sidebar' ? 'max-md:!hidden' : ''}>Lock / Sign Out</span>
            </button>
            <ConfirmDialog
                open={confirmLogout}
                onClose={() => setConfirmLogout(false)}
                onConfirm={async () => {
                    setConfirmLogout(false);
                    logout();
                    navigate('/login', { replace: true });
                }}
                title="Lock this terminal?"
                description="You'll be signed out. The next person signs in with their own username and PIN."
                confirmLabel="Lock / Sign Out"
                tone="danger"
            />
        </>
    );
};

export default LogoutButton;
