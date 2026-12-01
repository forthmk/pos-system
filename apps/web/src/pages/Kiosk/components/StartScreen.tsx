import { Trans, useTranslation } from 'react-i18next';
import { useEffect, useState } from 'react';
import { ChevronRight, Globe, ShoppingBag, Sparkles, Utensils, type LucideIcon } from 'lucide-react';
import type { Language } from '@shared/model';
import type { DiningMode } from '../cart';
import { DINE_IN_PHOTO, TAKE_OUT_PHOTO } from '../images';

// UI reference 1: "Where will you be dining?" — IN (eat here, table service)
// or OUT (grab & go, packed bag), and the language. Tapping IN / OUT opens
// the menu. Top right: "Orders (n)" opens the Orders board (Preparing / Ready).

const LANGUAGES: { code: Language; native: string; sub: string }[] = [
    { code: 'en', native: 'English', sub: 'EN • INTERNATIONAL' },
    { code: 'zh', native: '中文', sub: 'CHINESE • 简体中文' },
    { code: 'ko', native: '한국어', sub: 'KOREAN • 대한민국' },
];

interface Props {
    language: Language;
    onLanguage: (l: Language) => void;
    onChoose: (m: DiningMode) => void;
    /** Orders being prepared + ready (the board's numbers). */
    ordersCount: number;
    onOrders: () => void;
}

/** 06:10 PM, refreshed every 15 s. */
const useClock = () => {
    const [now, setNow] = useState(() => new Date());
    useEffect(() => {
        const id = setInterval(() => setNow(new Date()), 15_000);
        return () => clearInterval(id);
    }, []);
    return now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
};

const ModeCard = ({
    mode,
    photo,
    tag,
    label,
    title,
    hint,
    icon: Icon,
    tone,
    onChoose,
}: {
    mode: string;
    photo: string;
    tag: string;
    label: string;
    title: string;
    hint: string;
    icon: LucideIcon;
    tone: 'orange' | 'green';
    onChoose: () => void;
}) => {
    const orange = tone === 'orange';
    return (
        <button
            type="button"
            onClick={onChoose}
            className={`group flex flex-col overflow-hidden rounded-[2rem] bg-white text-left shadow-xl shadow-slate-900/5 ring-1 ring-slate-200 transition hover:ring-2 active:scale-[0.98] ${
                orange ? 'hover:ring-orange-500' : 'hover:ring-emerald-500'
            }`}
        >
            <span className="relative block h-44 overflow-hidden bg-slate-900 sm:h-56">
                <img
                    src={photo}
                    alt=""
                    draggable={false}
                    onError={(e) => (e.currentTarget.style.display = 'none')}
                    className="absolute inset-0 h-full w-full object-cover opacity-80 transition duration-500 group-hover:scale-105"
                />
                <span className="absolute inset-0 bg-linear-to-t from-slate-950/95 via-slate-950/40 to-slate-950/10" />
                <span
                    className={`absolute left-5 top-5 rounded-xl px-3.5 py-1.5 font-kmono text-xs font-bold tracking-[0.15em] text-white sm:text-sm ${
                        orange ? 'bg-orange-600' : 'bg-emerald-600'
                    }`}
                >
                    {tag}
                </span>
                <span className="absolute inset-x-5 bottom-5 flex items-end justify-between gap-3">
                    <span className="flex flex-wrap items-baseline gap-x-3">
                        <span className="text-6xl font-black tracking-tight text-white sm:text-7xl">{mode}</span>
                        <span className={`text-xl font-extrabold sm:text-2xl ${orange ? 'text-orange-300' : 'text-emerald-300'}`}>— {label}</span>
                    </span>
                    <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-white ring-1 ring-white/25 backdrop-blur-sm">
                        <Icon className="h-7 w-7" />
                    </span>
                </span>
            </span>
            <span className="flex flex-1 items-center justify-between gap-4 px-6 py-6 sm:px-7 sm:py-7">
                <span>
                    <span className="block text-lg font-extrabold leading-snug text-slate-900 sm:text-xl">{title}</span>
                    <span className="mt-1 block text-sm font-medium text-slate-500 sm:text-base">{hint}</span>
                </span>
                <span
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full transition ${
                        orange ? 'bg-orange-50 text-orange-600 group-hover:bg-orange-600 group-hover:text-white' : 'bg-emerald-50 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white'
                    }`}
                >
                    <ChevronRight className="h-6 w-6" />
                </span>
            </span>
        </button>
    );
};

const StartScreen = ({ language, onLanguage, onChoose, ordersCount, onOrders }: Props) => {
    const { t } = useTranslation();
    const clock = useClock();
    return (
        <div className="flex min-h-dvh flex-col bg-[#F8F7F4] px-4 pb-8 pt-5 sm:px-10">
            <header className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2.5">
                    <span className="flex items-center gap-2.5 rounded-full bg-slate-950 py-2 pl-2 pr-4 text-sm font-extrabold tracking-wider text-white shadow-md">
                        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-orange-600">
                            <Utensils className="h-4 w-4" />
                        </span>
                        QUICKBITE
                    </span>
                    <span className="whitespace-nowrap rounded-full bg-white px-3.5 py-2 font-kmono text-sm font-bold text-slate-700 ring-1 ring-slate-200">{clock}</span>
                </span>
                <button
                    type="button"
                    onClick={onOrders}
                    className="flex items-center gap-2.5 rounded-full bg-white py-2 pl-4 pr-2 text-base font-bold text-slate-900 ring-1 ring-slate-200 transition active:scale-95"
                >
                    {t('kiosk.orders')}
                    <span className="flex h-7 min-w-7 items-center justify-center rounded-full bg-orange-100 px-2 font-kmono text-sm font-extrabold text-orange-700">{ordersCount}</span>
                </button>
            </header>

            <main className="my-auto flex flex-col items-center py-8">
                <span className="inline-flex items-center gap-2.5 rounded-full bg-slate-950 px-5 py-2.5 font-kmono text-xs font-bold tracking-[0.2em] text-orange-400 sm:text-sm">
                    <Sparkles className="h-4 w-4" />
                    {t('kiosk.terminalTag')}
                </span>
                <h1 className="mt-6 max-w-3xl text-center text-5xl font-black leading-[1.05] tracking-tight text-slate-950 sm:text-6xl lg:text-7xl">{t('kiosk.whereDining')}</h1>
                <p className="mt-4 max-w-2xl text-center text-lg font-medium text-slate-600 sm:text-xl">
                    <Trans i18nKey="kiosk.selectHint" components={{ in: <b className="font-extrabold text-orange-600" />, out: <b className="font-extrabold text-emerald-600" /> }} />
                </p>

                <div className="mt-10 grid w-full max-w-5xl gap-5 sm:grid-cols-2 sm:gap-7">
                    <ModeCard
                        mode={t('kiosk.in')}
                        photo={DINE_IN_PHOTO}
                        tag={t('kiosk.inTag')}
                        label={t('kiosk.inLabel')}
                        title={t('kiosk.inTitle')}
                        hint={t('kiosk.inDesc')}
                        icon={Utensils}
                        tone="orange"
                        onChoose={() => onChoose('IN')}
                    />
                    <ModeCard
                        mode={t('kiosk.out')}
                        photo={TAKE_OUT_PHOTO}
                        tag={t('kiosk.outTag')}
                        label={t('kiosk.outLabel')}
                        title={t('kiosk.outTitle')}
                        hint={t('kiosk.outDesc')}
                        icon={ShoppingBag}
                        tone="green"
                        onChoose={() => onChoose('OUT')}
                    />
                </div>
            </main>

            <footer className="mx-auto w-full max-w-5xl">
                <p className="mb-4 flex items-center justify-center gap-2 font-kmono text-xs font-bold tracking-[0.25em] text-slate-500 sm:text-sm">
                    <Globe className="h-4 w-4 text-orange-600" />
                    {t('kiosk.chooseLanguage')}
                </p>
                <div className="grid grid-cols-3 gap-3 sm:gap-5">
                    {LANGUAGES.map((l) => {
                        const on = language === l.code;
                        return (
                            <button
                                key={l.code}
                                type="button"
                                onClick={() => onLanguage(l.code)}
                                aria-pressed={on}
                                className={`rounded-3xl px-2 py-4 text-center transition sm:py-5 ${
                                    on ? 'bg-slate-950 text-white shadow-lg ring-[3px] ring-orange-500' : 'bg-white text-slate-900 ring-1 ring-slate-200'
                                }`}
                            >
                                <span className="block text-xl font-extrabold sm:text-2xl">{l.native}</span>
                                <span className={`mt-1 block truncate font-kmono text-[10px] font-semibold tracking-[0.15em] sm:text-xs ${on ? 'text-orange-400' : 'text-slate-400'}`}>
                                    {l.sub}
                                </span>
                            </button>
                        );
                    })}
                </div>
            </footer>
        </div>
    );
};

export default StartScreen;
