import { useState } from 'react';
import { Pencil, Star } from 'lucide-react';
import type { AdminAddon, AdminCategory, AdminItem } from '@shared/model';
import { LoadingState } from '../../../components/ui/Progress';
import { useAdminMenu, useSetAvailability } from '../../../hooks/api/useAdmin';
import { friendlyError } from '../../../utils/friendlyError';
import { ActiveBadge, AddButton, peso, SectionHeader } from '../components/fields';
import { AddonDialog, CategoryDialog, ItemDialog } from './MenuDialogs';

/* ──────────────────────────────────────────────────────────────────────────
 * Menu (admin): categories → items → extras, with Chinese / Korean names
 * for the kiosk. Switch things off instead of deleting them; a change shows
 * on the kiosk and the register right away (live feed menu.changed).
 * "Sold out" is for today only (it doesn't hide the item); switching an
 * item off hides it until switched back on.
 * ────────────────────────────────────────────────────────────────────────── */

const edit = 'rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900';

/** Sold out today ⇄ available — greys the item on the kiosk and register at once. */
const SoldOutButton = ({ available, onToggle }: { available: boolean; onToggle: () => void }) => (
    <button
        type="button"
        onClick={onToggle}
        aria-pressed={!available}
        className={`rounded-lg px-2.5 py-1 text-xs font-bold ring-1 transition ${available ? 'text-slate-500 ring-slate-200 hover:bg-slate-50' : 'bg-rose-50 text-rose-700 ring-rose-200'}`}
    >
        {available ? 'Mark sold out' : 'Sold out · undo'}
    </button>
);

const MenuTab = () => {
    const menu = useAdminMenu();
    const availability = useSetAvailability();
    const [selected, setSelected] = useState<number | null>(null);
    const [categoryDialog, setCategoryDialog] = useState<{ open: boolean; category: AdminCategory | null }>({ open: false, category: null });
    const [itemDialog, setItemDialog] = useState<{ open: boolean; item: AdminItem | null }>({ open: false, item: null });
    const [addonDialog, setAddonDialog] = useState<{ open: boolean; addon: AdminAddon | null }>({ open: false, addon: null });

    if (menu.isLoading) return <LoadingState label="Loading the menu…" />;
    if (!menu.data) return <p className="text-rose-600">{friendlyError(menu.error, 'Could not load the menu.')}</p>;
    const { categories, addons, stations } = menu.data;
    const current = categories.find((c) => c.id === selected) ?? categories[0] ?? null;
    const stationName = (id: number | null) => (id ? (stations.find((s) => s.id === id)?.code ?? '—') : 'Every station');

    return (
        <div className="space-y-6">
            <div className="grid gap-5 lg:grid-cols-[18rem_1fr]">
                <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
                    <SectionHeader title="Categories" action={<AddButton label="Category" onClick={() => setCategoryDialog({ open: true, category: null })} />} />
                    <ul className="space-y-1.5">
                        {categories.map((c) => (
                            <li key={c.id}>
                                <button
                                    type="button"
                                    onClick={() => setSelected(c.id)}
                                    className={`flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left transition ${current?.id === c.id ? 'bg-orange-50 ring-1 ring-orange-200' : 'hover:bg-slate-50'}`}
                                >
                                    <span className="rounded-md bg-slate-900 px-1.5 py-0.5 font-mono text-xs font-bold text-white">{c.code}</span>
                                    <span className="min-w-0 flex-1">
                                        <span className={`block truncate font-semibold ${c.is_active ? 'text-slate-800' : 'text-slate-400 line-through'}`}>{c.name}</span>
                                        <span className="block truncate text-xs text-slate-400">{[c.translations.zh?.name, c.translations.ko?.name].filter(Boolean).join(' · ') || 'English only'}</span>
                                    </span>
                                    <span className="text-xs font-bold text-slate-400">{c.items.length}</span>
                                </button>
                            </li>
                        ))}
                    </ul>
                </section>

                <section className="min-w-0 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
                    {current ? (
                        <>
                            <SectionHeader
                                title={`${current.code} · ${current.name}`}
                                hint={`Kitchen: ${stationName(current.kds_station_id)} · order ${current.sort_order}${current.is_active ? '' : ' · hidden'}`}
                                action={
                                    <div className="flex gap-2">
                                        <button type="button" onClick={() => setCategoryDialog({ open: true, category: current })} className="rounded-xl px-4 py-2.5 text-sm font-bold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50">
                                            Edit category
                                        </button>
                                        <AddButton label="Item" onClick={() => setItemDialog({ open: true, item: null })} />
                                    </div>
                                }
                            />
                            {current.items.length === 0 ? (
                                <p className="py-8 text-center text-sm text-slate-400">No items in this category yet.</p>
                            ) : (
                                <ul className="divide-y divide-slate-100!">
                                    {current.items.map((i) => (
                                        <li key={i.id} className="flex items-center gap-3 py-3">
                                            <span className="w-12 shrink-0 font-mono text-sm font-bold text-slate-700">{i.sku}</span>
                                            <span className="min-w-0 flex-1">
                                                <span className={`flex items-center gap-1.5 font-semibold ${i.is_active ? 'text-slate-800' : 'text-slate-400 line-through'}`}>
                                                    {i.name}
                                                    {i.is_bestseller && <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-label="Bestseller" />}
                                                </span>
                                                <span className="block truncate text-xs text-slate-400">
                                                    {[i.translations.zh?.name, i.translations.ko?.name].filter(Boolean).join(' · ') || 'English only'}
                                                    {i.addons.length ? ` · ${i.addons.length} extras` : ''}
                                                </span>
                                            </span>
                                            <span className="font-mono text-sm font-bold text-slate-800">{peso(i.price)}</span>
                                            <SoldOutButton available={i.is_available} onToggle={() => availability.mutate({ kind: 'item', id: i.id, available: !i.is_available })} />
                                            <ActiveBadge active={i.is_active} on="On" off="Hidden" />
                                            <button type="button" onClick={() => setItemDialog({ open: true, item: i })} className={edit} aria-label={`Edit ${i.name}`}>
                                                <Pencil className="h-4 w-4" />
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </>
                    ) : (
                        <p className="py-8 text-center text-sm text-slate-400">Add a category to start the menu.</p>
                    )}
                </section>
            </div>

            <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
                <SectionHeader title="Extras" hint="Add-ons like fries or a drink. Pick which items offer them in each item." action={<AddButton label="Extra" onClick={() => setAddonDialog({ open: true, addon: null })} />} />
                <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                    {addons.map((a) => (
                        <li key={a.id} className="flex items-center gap-3 rounded-xl px-3 py-2.5 ring-1 ring-slate-100">
                            <span className="min-w-0 flex-1">
                                <span className={`block truncate font-semibold ${a.is_active ? 'text-slate-800' : 'text-slate-400 line-through'}`}>{a.name}</span>
                                <span className="block truncate text-xs text-slate-400">{[a.translations.zh?.name, a.translations.ko?.name].filter(Boolean).join(' · ') || 'English only'}</span>
                            </span>
                            <span className="font-mono text-sm font-bold">{peso(a.price)}</span>
                            <SoldOutButton available={a.is_available} onToggle={() => availability.mutate({ kind: 'addon', id: a.id, available: !a.is_available })} />
                            <button type="button" onClick={() => setAddonDialog({ open: true, addon: a })} className={edit} aria-label={`Edit ${a.name}`}>
                                <Pencil className="h-4 w-4" />
                            </button>
                        </li>
                    ))}
                </ul>
            </section>

            <CategoryDialog open={categoryDialog.open} category={categoryDialog.category} stations={stations} onClose={() => setCategoryDialog({ open: false, category: null })} />
            <ItemDialog
                open={itemDialog.open}
                item={itemDialog.item}
                categoryId={current?.id ?? null}
                categories={categories}
                addons={addons}
                onClose={() => setItemDialog({ open: false, item: null })}
            />
            <AddonDialog open={addonDialog.open} addon={addonDialog.addon} onClose={() => setAddonDialog({ open: false, addon: null })} />
        </div>
    );
};

export default MenuTab;
