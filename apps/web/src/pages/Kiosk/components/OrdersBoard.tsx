import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { ChefHat, CircleCheck, ReceiptText, X } from 'lucide-react';
import type { OrdersBoard as Board } from '@shared/model';

/* ──────────────────────────────────────────────────────────────────────────
 * The kiosk's Orders board (design decision 8, §5.6): order numbers being
 * prepared and ready to collect, live from the kitchen. Opened from the
 * "Orders" button on the start screen; closes itself after a minute so the
 * kiosk is back on its start screen for the next customer.
 * ────────────────────────────────────────────────────────────────────────── */

const AUTO_CLOSE_MS = 60_000;

const Column = ({ title, numbers, tone, icon }: { title: string; numbers: string[]; tone: 'orange' | 'green'; icon: React.ReactNode }) => {
    const green = tone === 'green';
    return (
        <section className={`flex flex-col rounded-3xl p-5 ring-1 ${green ? 'bg-emerald-50 ring-emerald-200' : 'bg-amber-50 ring-amber-200'}`}>
            <h3 className={`mb-4 flex items-center gap-2 font-kmono text-sm font-extrabold uppercase tracking-[0.15em] ${green ? 'text-emerald-700' : 'text-amber-700'}`}>
                {icon} {title}
                <span className="ml-auto rounded-full bg-white px-2.5 py-0.5 text-base">{numbers.length}</span>
            </h3>
            {numbers.length === 0 ? (
                <p className="py-8 text-center font-kmono text-lg font-medium text-slate-400">—</p>
            ) : (
                <ul className="grid grid-cols-2 gap-2.5">
                    {numbers.map((n) => (
                        <li key={n} className={`rounded-2xl bg-white py-3 text-center font-kmono text-2xl font-extrabold tracking-wider shadow-sm sm:text-3xl ${green ? 'text-emerald-700' : 'text-slate-900'}`}>
                            {n}
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
};

const OrdersBoard = ({ board, onClose }: { board: Board | undefined; onClose: () => void }) => {
    const { t } = useTranslation();
    useEffect(() => {
        const id = setTimeout(onClose, AUTO_CLOSE_MS);
        return () => clearTimeout(id);
    }, [onClose]);

    return (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/60 p-4 font-kiosk backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={t('kiosk.orders')} onClick={onClose}>
            <div className="flex max-h-full w-full max-w-3xl flex-col rounded-[2rem] bg-white p-6 shadow-2xl sm:p-8" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
                    <h2 className="flex items-center gap-3 text-3xl font-black tracking-tight text-slate-950">
                        <ReceiptText className="h-7 w-7 text-orange-600" />
                        {t('kiosk.liveQueue')}
                    </h2>
                    <button type="button" onClick={onClose} aria-label={t('kiosk.close')} className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-600 active:scale-95">
                        <X className="h-5 w-5" />
                    </button>
                </div>
                <p className="mt-4 text-lg font-medium text-slate-500">{t('kiosk.boardHint')}</p>
                <div className="mt-5 grid min-h-0 flex-1 content-start gap-4 overflow-y-auto sm:grid-cols-2">
                    <Column title={t('kiosk.preparing')} numbers={board?.preparing ?? []} tone="orange" icon={<ChefHat className="h-5 w-5" />} />
                    <Column title={t('kiosk.ready')} numbers={board?.ready ?? []} tone="green" icon={<CircleCheck className="h-5 w-5" />} />
                </div>
                <button type="button" onClick={onClose} className="mt-6 w-full rounded-2xl bg-slate-950 py-4 text-lg font-bold text-white active:scale-[0.99]">
                    {t('kiosk.close')}
                </button>
            </div>
        </div>
    );
};

export default OrdersBoard;
