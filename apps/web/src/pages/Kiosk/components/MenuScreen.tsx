import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronRight, Plus, ShoppingCart, Sparkles } from 'lucide-react';
import type { MenuCategory, MenuItem } from '@shared/model';
import { ItemPhoto } from './MenuIcon';
import { peso } from '../cart';

// UI reference 2: categories down the left, the category's items as photo
// cards (badge, name, description, price, + Add; sold out greyed), and the
// dock along the bottom: Cancel Order + Review & Pay (count, total). The top
// bar is passed in.

const MenuScreen = ({
    topBar,
    categories,
    count,
    total,
    onPick,
    onCancel,
    onCart,
}: {
    topBar: React.ReactNode;
    categories: MenuCategory[];
    count: number;
    total: number;
    onPick: (item: MenuItem, category: MenuCategory) => void;
    onCancel: () => void;
    onCart: () => void;
}) => {
    const { t } = useTranslation();
    const [activeId, setActiveId] = useState<number | null>(categories[0]?.id ?? null);
    useEffect(() => {
        if (!categories.some((c) => c.id === activeId)) setActiveId(categories[0]?.id ?? null);
    }, [categories, activeId]);
    const active = categories.find((c) => c.id === activeId) ?? categories[0];

    return (
        <div className="flex h-dvh flex-col bg-[#F8F7F4]">
            {topBar}
            <div className="flex min-h-0 flex-1">
                <nav className="w-32 shrink-0 overflow-y-auto border-r border-slate-200 bg-white sm:w-56 lg:w-72">
                    <p className="px-6 pb-4 pt-7 font-kmono text-xs font-bold tracking-[0.25em] text-slate-400 max-sm:hidden">{t('kiosk.menuCategories')}</p>
                    {categories.map((c) => {
                        const on = c.id === active?.id;
                        return (
                            <button
                                key={c.id}
                                type="button"
                                onClick={() => setActiveId(c.id)}
                                aria-current={on}
                                className={`relative block w-full border-b border-slate-100 px-4 py-6 text-left transition sm:px-6 sm:py-7 ${on ? 'bg-orange-50/70' : 'hover:bg-slate-50'}`}
                            >
                                {on && <span className="absolute inset-y-0 left-0 w-1.5 bg-orange-600" />}
                                <span className={`block text-base font-extrabold leading-snug sm:text-xl ${on ? 'text-orange-600' : 'text-slate-900'}`}>{c.name}</span>
                                <span className="mt-1 block font-kmono text-xs text-slate-400 sm:text-sm">{t('kiosk.items', { count: c.items.length })}</span>
                            </button>
                        );
                    })}
                </nav>

                <section className="min-w-0 flex-1 overflow-y-auto px-4 pb-8 pt-6 sm:px-8">
                    {active && (
                        <>
                            <div className="mb-6 flex items-end justify-between gap-3 border-b border-slate-200 pb-5">
                                <div className="min-w-0">
                                    <p className="font-kmono text-xs font-bold tracking-[0.25em] text-orange-600 sm:text-sm">{t('kiosk.kitchenTag')}</p>
                                    <h2 className="mt-1 text-2xl font-black leading-tight tracking-tight text-slate-950 [overflow-wrap:anywhere] sm:text-5xl">{active.name}</h2>
                                </div>
                                <span className="shrink-0 rounded-full bg-white px-4 py-2 font-kmono text-xs font-bold text-slate-700 ring-1 ring-slate-200 max-sm:!hidden sm:text-sm">
                                    {t('kiosk.selections', { count: active.items.length })}
                                </span>
                            </div>
                            <div className="grid grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-4 sm:gap-6">
                                {active.items.map((item) => (
                                    <button
                                        key={item.id}
                                        type="button"
                                        disabled={!item.available}
                                        onClick={() => onPick(item, active)}
                                        className="group flex flex-col overflow-hidden rounded-[1.75rem] bg-white text-left shadow-sm ring-1 ring-slate-200 transition hover:shadow-xl hover:ring-2 hover:ring-orange-500 active:scale-[0.99] disabled:cursor-not-allowed"
                                    >
                                        <span className={`relative block aspect-[4/3] overflow-hidden bg-slate-100 ${item.available ? '' : 'grayscale'}`}>
                                            <span className="block h-full w-full transition duration-500 group-hover:scale-105">
                                                <ItemPhoto categoryCode={active.code} imageUrl={item.image_url} />
                                            </span>
                                            {item.promotion ? (
                                                <span className="absolute left-4 top-4 flex max-w-[85%] items-center gap-1.5 rounded-xl bg-orange-600 px-3 py-1.5 text-xs font-extrabold text-white shadow-md">
                                                    <Sparkles className="h-3.5 w-3.5 shrink-0" />
                                                    <span className="truncate">{item.promotion.name}</span>
                                                </span>
                                            ) : (
                                                (item.is_bestseller || item.is_combo) && (
                                                    <span className="absolute left-4 top-4 rounded-xl bg-slate-950/90 px-3 py-1.5 font-kmono text-xs font-bold tracking-wider text-white">
                                                        {item.is_bestseller ? t('kiosk.bestseller') : t('kiosk.combo')}
                                                    </span>
                                                )
                                            )}
                                            {!item.available && (
                                                <span className="absolute inset-0 flex items-center justify-center bg-white/55">
                                                    <span className="rounded-xl bg-slate-900 px-4 py-2 font-kmono text-sm font-bold tracking-wider text-white">{t('kiosk.soldOut')}</span>
                                                </span>
                                            )}
                                        </span>
                                        <span className="flex flex-1 flex-col px-5 pb-5 pt-5">
                                            <span className="text-xl font-extrabold leading-snug text-slate-950 transition group-hover:text-orange-600 sm:text-2xl">{item.name}</span>
                                            {item.description && <span className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-500 sm:text-base">{item.description}</span>}
                                            <span className="mt-auto flex items-end justify-between gap-3 pt-5">
                                                <span>
                                                    <span className="block font-kmono text-[11px] font-semibold tracking-[0.2em] text-slate-400">{t('kiosk.price')}</span>
                                                    {item.regular_price !== null && <span className="block font-kmono text-sm font-semibold text-slate-400 line-through">{peso(item.regular_price)}</span>}
                                                    <span className={`block font-kmono text-2xl font-extrabold sm:text-3xl ${item.regular_price !== null ? 'text-orange-600' : 'text-slate-950'}`}>{peso(item.price)}</span>
                                                </span>
                                                {item.available && (
                                                    <span className="flex items-center gap-1.5 rounded-2xl bg-slate-950 px-4 py-3 text-base font-bold text-white transition group-hover:bg-orange-600">
                                                        <Plus className="h-5 w-5" strokeWidth={2.5} />
                                                        {t('kiosk.addShort')}
                                                    </span>
                                                )}
                                            </span>
                                        </span>
                                    </button>
                                ))}
                            </div>
                        </>
                    )}
                </section>
            </div>

            <footer className="flex items-center gap-3 bg-slate-950 px-3 py-3 sm:gap-4 sm:px-6 sm:py-4">
                <button type="button" onClick={onCancel} className="shrink-0 rounded-2xl bg-slate-800 px-4 py-4 text-base font-bold text-slate-200 transition hover:bg-slate-700 sm:px-8 sm:text-lg">
                    {t('kiosk.cancelOrder')}
                </button>
                <button
                    type="button"
                    onClick={onCart}
                    className="flex min-w-0 flex-1 items-center justify-between gap-2 rounded-2xl bg-linear-to-r from-red-600 to-orange-500 px-4 py-4 text-white shadow-lg shadow-orange-600/30 transition active:scale-[0.99] sm:px-7"
                >
                    <span className="flex min-w-0 items-center gap-2 sm:gap-3">
                        <ShoppingCart className="h-6 w-6 shrink-0 max-sm:!hidden" />
                        <span className="truncate text-base font-extrabold sm:text-xl">{t('kiosk.reviewPay')}</span>
                        <span className="rounded-full bg-black/20 px-2.5 py-0.5 font-kmono text-sm font-bold">{count}</span>
                    </span>
                    <span className="flex shrink-0 items-center gap-1 font-kmono text-lg font-extrabold sm:gap-2 sm:text-2xl">
                        {peso(total)}
                        <ChevronRight className="h-6 w-6 max-sm:!hidden" />
                    </span>
                </button>
            </footer>
        </div>
    );
};

export default MenuScreen;
