import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CircleCheck, Printer } from 'lucide-react';
import { kioskApi } from '@shared/api';
import type { OrderSummary } from '@shared/model';
import { formatSlipCode } from '@shared/utils';
import Barcode from '../../../components/pos/Barcode';
import { printSlip, slipHtml } from '../../../utils/printSlip';
import { peso } from '../cart';

// UI reference 6 — "Order Sent!": the order number, dining mode, payment,
// items, total and time, then "Start New Order (Ns)" counting down to a fresh
// start screen. A kiosk order waits for payment at the counter (design
// decision 1): the order slip with its barcode prints by itself (once per
// order), and the barcode also shows here so a 2D scanner can read the screen
// if the printer is out of paper (§7.10). "Reprint slip" prints it again.

const printed = new Set<number>(); // survives React's dev double-mount

interface Props {
    order: OrderSummary;
    resetSeconds: number;
    payWithinMinutes: number;
    terminalCode: string;
    onDone: () => void;
}

const OrderSentScreen = ({ order, resetSeconds, payWithinMinutes, terminalCode, onDone }: Props) => {
    const { t } = useTranslation();
    const [left, setLeft] = useState(resetSeconds);

    const print = () =>
        printSlip(slipHtml(order, { storeName: 'QUICKBITE', terminalCode, expiryMinutes: payWithinMinutes }))
            .then(() => kioskApi.slipPrinted(order.id))
            .catch(() => undefined);

    useEffect(() => {
        if (!order.slip_code || printed.has(order.id)) return;
        printed.add(order.id);
        void print();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [order.id]);

    useEffect(() => {
        if (left <= 0) {
            onDone();
            return;
        }
        const timer = window.setTimeout(() => setLeft((s) => s - 1), 1000);
        return () => window.clearTimeout(timer);
    }, [left, onDone]);

    const payAtCounter = order.status === 'awaiting_payment';
    const rows: [string, React.ReactNode][] = [
        [t('kiosk.diningMode'), order.dining_mode === 'IN' ? `${t('kiosk.in')} — ${t('kiosk.dineIn')}` : `${t('kiosk.out')} — ${t('kiosk.takeOut')}`],
        [t('kiosk.payment'), t(`kiosk.${order.payment_method}`)],
        [t('kiosk.itemsOrdered'), t('kiosk.items', { count: order.item_count })],
    ];

    return (
        <div className="flex min-h-dvh items-center justify-center bg-[#F8F7F4] px-4 py-8">
            <div className="w-full max-w-xl rounded-[2.5rem] bg-white px-6 pb-8 pt-10 text-center shadow-2xl shadow-slate-900/10 ring-1 ring-slate-200 sm:px-12">
                <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200">
                    <CircleCheck className="h-11 w-11" strokeWidth={2.25} />
                </span>
                <h1 className="mt-6 text-4xl font-black tracking-tight text-slate-950 sm:text-5xl">{t('kiosk.orderSent')}</h1>
                <p className="mt-2 text-lg font-bold text-orange-600 sm:text-xl">
                    {t('kiosk.orderNumber', { number: order.display_no })} • {payAtCounter ? t('kiosk.payAtCounter') : t('kiosk.preparingNow')}
                </p>

                <div className="mt-7 rounded-3xl bg-slate-950 px-6 py-6">
                    <p className="font-kmono text-xs font-bold uppercase tracking-[0.3em] text-slate-400 sm:text-sm">{t('kiosk.yourNumber')}</p>
                    <p className="mt-1 font-kmono text-6xl font-extrabold tracking-wider text-white tabular-nums sm:text-7xl">{order.display_no}</p>
                </div>

                <dl className="mt-6 rounded-3xl border-2 border-dashed border-slate-200 bg-[#F8F7F4] px-6 py-5 text-left">
                    {rows.map(([label, value]) => (
                        <div key={label} className="flex items-center justify-between gap-4 py-2">
                            <dt className="font-kmono text-sm font-semibold uppercase tracking-wider text-slate-400">{label}</dt>
                            <dd className="text-right text-lg font-extrabold uppercase text-slate-950">{value}</dd>
                        </div>
                    ))}
                    <div className="mt-2 flex items-center justify-between gap-4 border-t border-slate-200 pt-4">
                        <dt className="font-kmono text-sm font-bold uppercase tracking-wider text-slate-600">{payAtCounter ? t('kiosk.totalToPay') : t('kiosk.totalPaid')}</dt>
                        <dd className="font-kmono text-3xl font-extrabold text-emerald-600">{peso(order.total_due)}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-4 py-2">
                        <dt className="font-kmono text-sm font-semibold uppercase tracking-wider text-slate-400">{t('kiosk.time')}</dt>
                        <dd className="font-kmono text-lg font-bold text-slate-800">
                            {new Date(order.placed_at).toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit' })}
                        </dd>
                    </div>
                </dl>

                {order.slip_code && (
                    <div className="mt-6 flex flex-col items-center">
                        <Barcode value={order.slip_code} height={64} />
                        <span className="mt-2 font-kmono text-base font-bold tracking-[0.2em] text-slate-700">{formatSlipCode(order.slip_code)}</span>
                    </div>
                )}
                {payAtCounter && <p className="mx-auto mt-4 max-w-sm text-base font-medium text-slate-500">{t('kiosk.bringSlip', { minutes: payWithinMinutes })}</p>}
                {order.slip_code && (
                    <button
                        type="button"
                        onClick={() => void print()}
                        className="mx-auto mt-5 flex items-center gap-2.5 rounded-2xl bg-white px-6 py-3.5 text-base font-bold text-slate-900 ring-1 ring-slate-300 transition active:scale-95"
                    >
                        <Printer className="h-5 w-5 text-orange-600" /> {t('kiosk.reprintSlip')}
                    </button>
                )}

                <button
                    type="button"
                    onClick={onDone}
                    className="mt-7 w-full rounded-3xl bg-linear-to-r from-orange-600 to-orange-500 py-5 text-xl font-extrabold text-white shadow-xl shadow-orange-600/25 transition active:scale-[0.99] sm:text-2xl"
                >
                    {t('kiosk.startNewOrder', { seconds: left })}
                </button>
            </div>
        </div>
    );
};

export default OrderSentScreen;
