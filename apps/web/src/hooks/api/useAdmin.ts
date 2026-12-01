import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminApi, authApi, posApi } from '@shared/api';
import type {
    AddonBody,
    CategoryBody,
    CreateTerminalBody,
    CreateUserBody,
    DiscountTypeBody,
    ItemBody,
    PromotionBody,
    SettingsBody,
    StationBody,
    UpdateTerminalBody,
    UpdateUserBody,
    VoucherBody,
} from '@shared/model';

// Store setup (design §8.1, backend modules/admin). Reads are plain queries;
// each save refreshes its list. Menu / settings saves also reach the kiosk,
// register and kitchen through the live feed (menu.changed, settings.changed).

const useSave = <V, R = unknown>(fn: (v: V) => Promise<R>, keys: string[][]) => {
    const qc = useQueryClient();
    return useMutation<R, unknown, V>({ mutationFn: fn, onSuccess: () => keys.forEach((queryKey) => void qc.invalidateQueries({ queryKey })) });
};
type Edit<B> = { id: number | null; body: B };

/* menu */
export const useAdminMenu = () => useQuery({ queryKey: ['admin-menu'], queryFn: async () => (await adminApi.menu()).data });
const MENU = [['admin-menu'], ['kiosk-menu'], ['pos-menu']];
export const useSaveCategory = () =>
    useSave(({ id, body }: Edit<CategoryBody>) => (id ? adminApi.updateCategory(id, body) : adminApi.createCategory(body)), MENU);
export const useSaveItem = () => useSave(({ id, body }: Edit<ItemBody>) => (id ? adminApi.updateItem(id, body) : adminApi.createItem(body)), MENU);
export const useSaveAddon = () => useSave(({ id, body }: Edit<AddonBody>) => (id ? adminApi.updateAddon(id, body) : adminApi.createAddon(body)), MENU);

/** Sold out today / back in (design decision 19) — the same endpoint the register uses. */
export const useSetAvailability = () =>
    useSave(
        ({ kind, id, available }: { kind: 'item' | 'addon'; id: number; available: boolean }) =>
            kind === 'item' ? posApi.setItemAvailability(id, available) : posApi.setAddonAvailability(id, available),
        MENU,
    );

/* discounts, vouchers */
export const useDiscountTypesAdmin = (enabled = true) => useQuery({ queryKey: ['admin-discount-types'], queryFn: async () => (await adminApi.discountTypes()).data, enabled });
export const useUpdateDiscountType = () =>
    useSave(({ id, body }: { id: number; body: DiscountTypeBody }) => adminApi.updateDiscountType(id, body), [['admin-discount-types'], ['pos-discount-types']]);
/* promotions — a save changes prices / promo meals on the kiosk and register too */
export const usePromotions = () => useQuery({ queryKey: ['admin-promotions'], queryFn: async () => (await adminApi.promotions()).data });
export const useSavePromotion = () =>
    useSave(({ id, body }: Edit<PromotionBody>) => (id ? adminApi.updatePromotion(id, body) : adminApi.createPromotion(body)), [['admin-promotions'], ...MENU]);

export const useVouchers = (enabled = true) => useQuery({ queryKey: ['admin-vouchers'], queryFn: async () => (await adminApi.vouchers()).data, enabled });
export const useSaveVoucher = () => useSave(({ id, body }: Edit<VoucherBody>) => (id ? adminApi.updateVoucher(id, body) : adminApi.createVoucher(body)), [['admin-vouchers']]);

/* staff */
export const useUsers = (enabled = true) => useQuery({ queryKey: ['admin-users'], queryFn: async () => (await adminApi.users()).data, enabled });
export const useCreateUser = () => useSave((body: CreateUserBody) => adminApi.createUser(body), [['admin-users']]);
export const useUpdateUser = () => useSave(({ id, body }: { id: number; body: UpdateUserBody }) => adminApi.updateUser(id, body), [['admin-users']]);

/* screens */
export const useTerminals = (enabled = true) => useQuery({ queryKey: ['admin-terminals'], queryFn: async () => (await adminApi.terminals()).data, enabled });
export const useStations = (enabled = true) => useQuery({ queryKey: ['admin-stations'], queryFn: async () => (await adminApi.stations()).data, enabled });
export const useCreateTerminal = () => useSave((body: CreateTerminalBody) => adminApi.createTerminal(body), [['admin-terminals']]);
export const useUpdateTerminal = () => useSave(({ id, body }: { id: number; body: UpdateTerminalBody }) => adminApi.updateTerminal(id, body), [['admin-terminals']]);
/** A new device code for a kiosk / kitchen screen — shown once (only its hash is stored). */
export const usePairTerminal = () => useSave(async (id: number) => (await authApi.pairTerminal(id)).data, [['admin-terminals']]);
export const useUnpairTerminal = () => useSave((id: number) => adminApi.unpairTerminal(id), [['admin-terminals']]);
export const useSaveStation = () =>
    useSave(({ id, body }: Edit<StationBody>) => (id ? adminApi.updateStation(id, body) : adminApi.createStation(body)), [['admin-stations'], ['admin-menu']]);

/* settings */
export const useStoreSettings = (enabled = true) => useQuery({ queryKey: ['admin-settings'], queryFn: async () => (await adminApi.settings()).data, enabled });
export const useSaveSettings = () => useSave((body: SettingsBody) => adminApi.saveSettings(body), [['admin-settings'], ['kiosk-menu'], ['kds-tickets']]);
