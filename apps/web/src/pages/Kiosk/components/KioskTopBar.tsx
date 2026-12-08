import { useTranslation } from 'react-i18next';
import { ArrowLeftRight, ShoppingCart, Utensils } from 'lucide-react';
import type { Language } from '@shared/model';
import type { DiningMode } from '../cart';

// Menu top bar (UI reference 2): QUICKBITE · "IN • Dine-In ⇄" (tap to switch)
// · EN / 中文 / 한국 · cart with its count.

export const LANGUAGE_SHORT: Record<Language, string> = { en: 'EN', zh: '中文', ko: '한국' };

const KioskTopBar = ({
    mode,
    language,
    count,
    onToggleMode,
    onLanguage,
    onCart,
}: {
    mode: DiningMode;
    language: Language;
    count: number;
    onToggleMode: () => void;
    onLanguage: (l: Language) => void;
    onCart: () => void;
}) => {
    const { t } = useTranslation();
    return (
        <header className="flex items-center justify-between gap-2 bg-slate-950 px-3 py-3 text-white sm:px-6">
            <div className="flex min-w-0 items-center gap-2">
                <span className="flex items-center gap-2 rounded-full bg-orange-600 px-4 py-2 text-xs font-extrabold tracking-wider max-sm:!hidden">
                    <Utensils className="h-4 w-4" /> QUICKBITE
                </span>
                <button
                    type="button"
                    onClick={onToggleMode}
                    aria-label={t('kiosk.switchMode')}
                    className="flex items-center gap-2 whitespace-nowrap rounded-full bg-slate-900 px-3 py-2 text-sm font-bold text-orange-400 sm:px-4 ring-1 ring-slate-700 transition hover:ring-orange-500"
                >
                    {mode === 'IN' ? `${t('kiosk.in')} • ${t('kiosk.dineIn')}` : `${t('kiosk.out')} • ${t('kiosk.takeOut')}`}
                    <ArrowLeftRight className="h-4 w-4 text-slate-400" />
                </button>
            </div>
            <div className="flex items-center gap-2 sm:gap-3">
                <div className="flex rounded-full bg-slate-900 p-1 ring-1 ring-slate-800">
                    {(Object.keys(LANGUAGE_SHORT) as Language[]).map((l) => (
                        <button
                            key={l}
                            type="button"
                            onClick={() => onLanguage(l)}
                            aria-pressed={language === l}
                            className={`whitespace-nowrap rounded-full px-2.5 py-1.5 text-xs font-bold transition sm:px-3 sm:text-sm ${language === l ? 'bg-orange-600 text-white' : 'text-slate-400 hover:text-white'}`}
                        >
                            {LANGUAGE_SHORT[l]}
                        </button>
                    ))}
                </div>
                <button
                    type="button"
                    onClick={onCart}
                    aria-label={t('kiosk.viewCart')}
                    className="relative flex h-11 w-11 items-center justify-center rounded-full bg-slate-900 ring-1 ring-slate-700 transition hover:ring-orange-500"
                >
                    <ShoppingCart className="h-5 w-5" />
                    <span className="absolute -right-1.5 -top-1.5 flex h-6 min-w-6 items-center justify-center rounded-full bg-orange-600 px-1.5 font-kmono text-xs font-extrabold">{count}</span>
                </button>
            </div>
        </header>
    );
};

export default KioskTopBar;
