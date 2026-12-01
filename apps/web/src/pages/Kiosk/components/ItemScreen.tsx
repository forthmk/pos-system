import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Check, ShoppingCart, Sparkles } from 'lucide-react';
import type { MenuItem } from '@shared/model';
import { ItemPhoto } from './MenuIcon';
import QtyStepper from './QtyStepper';
import { peso } from '../cart';

// UI references 3–4: the item (photo, category, name, description, base
// price), quantity − / +, the extras it offers (tick any; sold-out ones can't
// be ticked), and "Add to Order ₱(price + extras) × qty".

const ItemScreen = ({
    item,
    category,
    cartCount,
    onBack,
    onAdd,
}: {
    item: MenuItem;
    category: { code: string; name: string };
    cartCount: number;
    onBack: () => void;
    onAdd: (quantity: number, addonIds: number[]) => void;
}) => {
    const { t } = useTranslation();
    const [quantity, setQuantity] = useState(1);
    const [picked, setPicked] = useState<number[]>([]);

    const toggle = (id: number) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
    const unitCents = Math.round(item.price * 100) + item.addons.filter((a) => picked.includes(a.id)).reduce((s, a) => s + Math.round(a.price * 100), 0);
    const total = (unitCents * quantity) / 100;

    return (
        <div className="flex h-dvh flex-col bg-[#F8F7F4]">
            <header className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 border-b border-slate-200 bg-white px-4 py-4 sm:px-8">
                <button type="button" onClick={onBack} className="flex items-center gap-3 justify-self-start text-lg font-bold text-slate-900">
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100">
                        <ArrowLeft className="h-6 w-6" />
                    </span>
                    <span className="max-sm:hidden">{t('kiosk.backToMenu')}</span>
                </button>
                <span className="font-kmono text-xs font-bold tracking-[0.25em] text-slate-400 sm:text-sm">{t('kiosk.customize')}</span>
                <span className="flex items-center gap-2 justify-self-end rounded-2xl bg-slate-950 px-4 py-2.5 text-white" aria-label={t('kiosk.viewCart')}>
                    <ShoppingCart className="h-5 w-5 text-orange-400" />
                    <span className="font-kmono text-lg font-extrabold">{cartCount}</span>
                </span>
            </header>

            <main className="flex-1 overflow-y-auto px-4 py-6 sm:px-8">
                <div className="mx-auto max-w-4xl space-y-5">
                    <section className="overflow-hidden rounded-[2rem] bg-white shadow-sm ring-1 ring-slate-200">
                        <div className="relative aspect-[16/9] max-h-[26rem] w-full overflow-hidden bg-slate-100">
                            <ItemPhoto categoryCode={category.code} imageUrl={item.image_url} glyph="h-1/3 w-1/3" />
                            {item.promotion ? (
                                <span className="absolute left-5 top-5 flex items-center gap-1.5 rounded-xl bg-orange-600 px-3.5 py-1.5 text-sm font-extrabold text-white shadow-md">
                                    <Sparkles className="h-4 w-4" /> {item.promotion.name}
                                </span>
                            ) : (
                                (item.is_bestseller || item.is_combo) && (
                                    <span className="absolute left-5 top-5 rounded-xl bg-slate-950/90 px-3.5 py-1.5 font-kmono text-sm font-bold tracking-wider text-white">
                                        {item.is_bestseller ? t('kiosk.bestseller') : t('kiosk.combo')}
                                    </span>
                                )
                            )}
                        </div>
                        <div className="px-6 pb-7 pt-6 sm:px-10">
                            <p className="font-kmono text-sm font-bold uppercase tracking-[0.2em] text-orange-600">{category.name}</p>
                            <h1 className="mt-2 text-4xl font-black leading-tight tracking-tight text-slate-950 sm:text-5xl">{item.name}</h1>
                            {item.description && <p className="mt-3 text-lg text-slate-600 sm:text-xl">{item.description}</p>}
                            <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-6">
                                <span className="font-kmono text-sm font-semibold tracking-[0.2em] text-slate-400">{t('kiosk.basePrice')}</span>
                                <span className="text-right">
                                    {item.regular_price !== null && <span className="block font-kmono text-lg font-semibold text-slate-400 line-through">{peso(item.regular_price)}</span>}
                                    <span className="block font-kmono text-4xl font-extrabold text-orange-600">{peso(item.price)}</span>
                                </span>
                            </div>
                        </div>
                    </section>

                    <section className="flex flex-wrap items-center justify-between gap-4 rounded-[2rem] bg-white px-6 py-6 shadow-sm ring-1 ring-slate-200 sm:px-10">
                        <div>
                            <p className="font-kmono text-sm font-semibold tracking-[0.2em] text-slate-400">{t('kiosk.quantity')}</p>
                            <p className="mt-1 text-lg font-bold text-slate-800 sm:text-xl">{t('kiosk.quantityHint')}</p>
                        </div>
                        <QtyStepper value={quantity} onChange={setQuantity} />
                    </section>

                    {item.addons.length > 0 && (
                        <section className="rounded-[2rem] bg-white px-6 py-7 shadow-sm ring-1 ring-slate-200 sm:px-10">
                            <div className="mb-5 flex items-center justify-between gap-3">
                                <h2 className="font-kmono text-sm font-extrabold tracking-[0.2em] text-slate-900 sm:text-base">{t('kiosk.extras')}</h2>
                                <span className="rounded-lg bg-slate-100 px-3 py-1 font-kmono text-xs font-bold tracking-wider text-slate-500">{t('kiosk.optional')}</span>
                            </div>
                            <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
                                {item.addons.map((a) => {
                                    const on = picked.includes(a.id);
                                    return (
                                        <button
                                            key={a.id}
                                            type="button"
                                            disabled={!a.available}
                                            aria-pressed={on}
                                            onClick={() => toggle(a.id)}
                                            className={`flex items-center justify-between gap-3 rounded-3xl px-5 py-5 text-left ring-2 transition disabled:opacity-50 ${
                                                on ? 'bg-orange-50 ring-orange-500' : 'bg-white ring-slate-200 hover:ring-slate-300'
                                            }`}
                                        >
                                            <span className="min-w-0">
                                                <span className="block text-lg font-extrabold text-slate-950 sm:text-xl">{a.name}</span>
                                                <span className="mt-0.5 block font-kmono text-base font-bold text-orange-600">{a.available ? `+${peso(a.price)}` : t('kiosk.soldOut')}</span>
                                            </span>
                                            <span
                                                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                                                    on ? 'bg-orange-600 text-white' : 'ring-2 ring-slate-300'
                                                }`}
                                            >
                                                {on && <Check className="h-5 w-5" strokeWidth={3} />}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        </section>
                    )}
                </div>
            </main>

            <footer className="border-t border-slate-200 bg-white px-4 py-4 sm:px-8">
                <button
                    type="button"
                    onClick={() => onAdd(quantity, picked)}
                    className="mx-auto flex w-full max-w-4xl items-center justify-between rounded-3xl bg-linear-to-r from-orange-600 to-orange-500 px-7 py-5 text-2xl font-extrabold text-white shadow-xl shadow-orange-600/25 transition active:scale-[0.99]"
                >
                    {t('kiosk.addToOrder')}
                    <span className="rounded-2xl bg-black/15 px-5 py-2 font-kmono">{peso(total)}</span>
                </button>
            </footer>
        </div>
    );
};

export default ItemScreen;
