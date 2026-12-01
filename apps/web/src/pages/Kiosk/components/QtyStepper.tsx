import { useTranslation } from 'react-i18next';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { MAX_QTY } from '../cart';

// − qty + (item screen and cart lines). With min 0 (cart lines), the − on the
// last one becomes a red bin: one more tap removes the line.
const QtyStepper = ({ value, min = 1, onChange, size = 'lg' }: { value: number; min?: number; onChange: (v: number) => void; size?: 'md' | 'lg' }) => {
    const { t } = useTranslation();
    const btn = size === 'lg' ? 'h-16 w-16 rounded-2xl' : 'h-12 w-12 rounded-xl';
    const glyph = size === 'lg' ? 'h-7 w-7' : 'h-5 w-5';
    const removes = min === 0 && value === 1;
    return (
        <div className="flex items-center gap-3">
            <button
                type="button"
                aria-label={removes ? t('kiosk.removeLine') : t('kiosk.decreaseOne')}
                onClick={() => onChange(Math.max(min, value - 1))}
                disabled={value <= min}
                className={`${btn} flex items-center justify-center bg-slate-100 transition active:scale-95 disabled:opacity-40 ${removes ? 'text-rose-600' : 'text-slate-800'}`}
            >
                {removes ? <Trash2 className={glyph} /> : <Minus className={glyph} strokeWidth={2.5} />}
            </button>
            <span className={`min-w-12 text-center font-kmono font-extrabold tabular-nums text-slate-950 ${size === 'lg' ? 'text-4xl' : 'text-2xl'}`}>{value}</span>
            <button
                type="button"
                aria-label={t('kiosk.increaseOne')}
                onClick={() => onChange(Math.min(MAX_QTY, value + 1))}
                disabled={value >= MAX_QTY}
                className={`${btn} flex items-center justify-center bg-slate-950 text-white transition active:scale-95 disabled:opacity-40`}
            >
                <Plus className={glyph} strokeWidth={2.5} />
            </button>
        </div>
    );
};

export default QtyStepper;
