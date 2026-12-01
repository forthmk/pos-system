import { useTranslation } from 'react-i18next';
import { Banknote, Check, CreditCard, Plus, ShoppingCart, Wallet, type LucideIcon } from 'lucide-react';
import MenuIcon from './MenuIcon';
import QtyStepper from './QtyStepper';
import { cartTotals, peso, type DiningMode, type PaymentMethod, type PricedLine } from '../cart';

// UI reference 5: the order summary — IN • Dine-In, N items; each line with
// its photo, "+ extras", "₱each • Total ₱line", qty − / + (the bin removes
// it); payment GCash / Cash / Card; subtotal and total payable; Proceed Order
// (sends the order — design §7.2).

const PAYMENTS: { method: PaymentMethod; icon: LucideIcon }[] = [
    { method: 'gcash', icon: Wallet },
    { method: 'cash', icon: Banknote },
    { method: 'card', icon: CreditCard },
];

const CartScreen = ({
    mode,
    lines,
    payment,
    onPayment,
    onQuantity,
    onMenu,
    onProceed,
    sending,
    error,
}: {
    mode: DiningMode;
    lines: PricedLine[];
    payment: PaymentMethod;
    onPayment: (p: PaymentMethod) => void;
    onQuantity: (key: string, quantity: number) => void;
    onMenu: () => void;
    onProceed: () => void;
    sending: boolean;
    error: string;
}) => {
    const { t } = useTranslation();
    const { count, total } = cartTotals(lines);

    return (
        <div className="flex h-dvh flex-col bg-[#F8F7F4]">
            <header className="flex items-center justify-between gap-3 bg-slate-950 px-4 py-4 text-white sm:px-8">
                <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
                    <h1 className="text-2xl font-black tracking-tight sm:text-3xl">{t('kiosk.cartTitle')}</h1>
                    <span className="rounded-full bg-orange-600/20 px-3 py-1 text-sm font-bold text-orange-400 ring-1 ring-orange-500/40">
                        {mode === 'IN' ? `${t('kiosk.in')} • ${t('kiosk.dineIn')}` : `${t('kiosk.out')} • ${t('kiosk.takeOut')}`}
                    </span>
                    <span className="font-kmono text-sm text-slate-400">{t('kiosk.items', { count })}</span>
                </div>
                <button
                    type="button"
                    onClick={onMenu}
                    className="flex shrink-0 items-center gap-2 rounded-full bg-slate-900 px-5 py-2.5 text-base font-bold ring-1 ring-slate-700 transition hover:ring-orange-500"
                >
                    <Plus className="h-4 w-4 text-orange-400" />
                    {t('kiosk.addMore')}
                </button>
            </header>

            <main className="flex-1 overflow-y-auto px-4 py-6 sm:px-8">
                <div className="mx-auto max-w-4xl space-y-4">
                    {lines.length === 0 ? (
                        <div className="flex flex-col items-center gap-4 rounded-[2rem] bg-white px-6 py-16 text-center ring-1 ring-slate-200">
                            <ShoppingCart className="h-14 w-14 text-slate-300" />
                            <p className="text-2xl font-extrabold text-slate-900">{t('kiosk.emptyCart')}</p>
                            <p className="text-lg text-slate-500">{t('kiosk.emptyCartHint')}</p>
                            <button type="button" onClick={onMenu} className="mt-2 rounded-2xl bg-orange-600 px-8 py-4 text-lg font-bold text-white">
                                {t('kiosk.backToMenu')}
                            </button>
                        </div>
                    ) : (
                        lines.map((line) => (
                            <div
                                key={line.key}
                                className={`flex flex-wrap items-center gap-4 rounded-[1.75rem] bg-white p-4 shadow-sm ring-1 sm:flex-nowrap sm:gap-5 sm:p-5 ${line.unavailable ? 'ring-2 ring-rose-300' : 'ring-slate-200'}`}
                            >
                                <MenuIcon categoryCode={line.categoryCode} imageUrl={line.item?.image_url} className="h-20 w-20 sm:h-24 sm:w-24" />
                                <div className="min-w-0 flex-[1_1_10rem]">
                                    <p className="line-clamp-2 text-lg font-extrabold text-slate-950 sm:text-2xl">{line.item?.name ?? '—'}</p>
                                    {line.addons.length > 0 && (
                                        <p className="line-clamp-2 text-base font-semibold text-orange-600 sm:text-lg">+ {line.addons.map((a) => a.name).join(', ')}</p>
                                    )}
                                    <p className="mt-0.5 font-kmono text-sm text-slate-500 sm:text-base">
                                        {line.unavailable ? (
                                            <span className="font-bold text-rose-600">{t('kiosk.soldOut')}</span>
                                        ) : (
                                            `${peso(line.unitPrice)} ${t('kiosk.each')} • ${t('kiosk.lineTotal', { amount: peso(line.lineTotal) })}`
                                        )}
                                    </p>
                                </div>
                                <div className="max-sm:ml-auto">
                                    <QtyStepper value={line.quantity} min={0} onChange={(q) => onQuantity(line.key, q)} size="md" />
                                </div>
                            </div>
                        ))
                    )}

                    {lines.length > 0 && (
                        <section className="rounded-[2rem] bg-white px-5 py-7 shadow-sm ring-1 ring-slate-200 sm:px-8">
                            <h2 className="mb-5 font-kmono text-sm font-bold tracking-[0.2em] text-slate-400">{t('kiosk.choosePayment')}</h2>
                            <div className="space-y-3">
                                {PAYMENTS.map(({ method, icon: Icon }) => {
                                    const on = payment === method;
                                    return (
                                        <button
                                            key={method}
                                            type="button"
                                            aria-pressed={on}
                                            onClick={() => onPayment(method)}
                                            className={`flex w-full items-center gap-4 rounded-3xl px-4 py-4 text-left ring-2 transition sm:px-5 ${
                                                on ? 'bg-emerald-50 ring-emerald-600' : 'bg-white ring-slate-200 hover:ring-slate-300'
                                            }`}
                                        >
                                            <span className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white ring-1 ring-slate-200 ${on ? 'text-emerald-700' : 'text-slate-700'}`}>
                                                <Icon className="h-6 w-6" />
                                            </span>
                                            <span className="min-w-0 flex-1">
                                                <span className="block text-lg font-extrabold text-slate-950 sm:text-xl">{t(`kiosk.${method}Name`)}</span>
                                                <span className="block text-sm text-slate-500 sm:text-base">{t(`kiosk.${method}Hint`)}</span>
                                            </span>
                                            <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${on ? 'bg-slate-950 text-white' : 'ring-2 ring-slate-300'}`}>
                                                {on && <Check className="h-4 w-4" strokeWidth={3} />}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>

                            <div className="mt-6 flex items-center justify-between border-t border-slate-200 pt-5 text-lg text-slate-500 sm:text-xl">
                                <span>{t('kiosk.subtotal')}</span>
                                <span className="font-kmono">{peso(total)}</span>
                            </div>
                            <div className="mt-4 flex items-end justify-between border-t border-slate-200 pt-5">
                                <span className="text-xl font-extrabold text-slate-950 sm:text-2xl">{t('kiosk.totalPayable')}</span>
                                <span className="font-kmono text-4xl font-extrabold text-orange-600 sm:text-5xl">{peso(total)}</span>
                            </div>
                            {error && (
                                <p role="alert" className="mt-5 rounded-2xl bg-rose-50 px-4 py-3 text-center text-base font-bold text-rose-700 ring-1 ring-rose-200">
                                    {error}
                                </p>
                            )}
                            <button
                                type="button"
                                onClick={onProceed}
                                disabled={sending || lines.some((l) => l.unavailable)}
                                className="mt-6 w-full rounded-3xl bg-linear-to-r from-orange-600 to-orange-500 py-5 text-2xl font-extrabold text-white shadow-xl shadow-orange-600/25 transition active:scale-[0.99] disabled:opacity-50"
                            >
                                {sending ? t('kiosk.sending') : t('kiosk.proceed')}
                            </button>
                        </section>
                    )}
                </div>
            </main>
        </div>
    );
};

export default CartScreen;
