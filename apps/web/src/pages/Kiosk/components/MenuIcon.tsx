import { useState } from 'react';
import { CupSoda, Drumstick, Hamburger, IceCreamCone, Package, UtensilsCrossed, type LucideIcon } from 'lucide-react';

// An item's picture. Items with a photo (Store Setup → Menu → Photo) show it;
// the rest — or a photo that can't load — show their category's icon on a
// soft tile, so the menu never has a broken image.

const ICONS: Record<string, { icon: LucideIcon; tone: string }> = {
    C: { icon: Drumstick, tone: 'from-amber-100 to-orange-50 text-amber-600' },
    B: { icon: Hamburger, tone: 'from-orange-100 to-amber-50 text-orange-600' },
    D: { icon: IceCreamCone, tone: 'from-rose-100 to-orange-50 text-rose-500' },
    R: { icon: CupSoda, tone: 'from-emerald-100 to-teal-50 text-emerald-600' },
    M: { icon: UtensilsCrossed, tone: 'from-sky-100 to-indigo-50 text-sky-600' },
};
const FALLBACK = { icon: Package, tone: 'from-slate-100 to-slate-50 text-slate-500' };

/** Fills its box (the parent sets the size and rounding). */
export const ItemPhoto = ({ categoryCode, imageUrl, glyph = 'h-1/3 w-1/3' }: { categoryCode: string; imageUrl?: string | null; glyph?: string }) => {
    const [broken, setBroken] = useState<string | null>(null);
    if (imageUrl && broken !== imageUrl) {
        return <img src={imageUrl} alt="" loading="lazy" draggable={false} onError={() => setBroken(imageUrl)} className="h-full w-full object-cover" />;
    }
    const { icon: Icon, tone } = ICONS[categoryCode] ?? FALLBACK;
    return (
        <span className={`flex h-full w-full items-center justify-center bg-linear-to-br ${tone}`} aria-hidden="true">
            <Icon className={glyph} strokeWidth={1.5} />
        </span>
    );
};

/** A small rounded square (cart lines). */
const MenuIcon = ({ categoryCode, imageUrl, className = 'h-20 w-20' }: { categoryCode: string; imageUrl?: string | null; className?: string }) => (
    <span className={`block shrink-0 overflow-hidden rounded-2xl ${className}`}>
        <ItemPhoto categoryCode={categoryCode} imageUrl={imageUrl} glyph="h-1/2 w-1/2" />
    </span>
);

export default MenuIcon;
