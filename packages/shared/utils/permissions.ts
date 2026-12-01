// Who may do what — the single source of truth for the API's checkPermission
// preHandler and the web's usePermission hook (design §2.2).
//
// Staff sign in with a PIN and act as their role. Only the self-service kiosk
// signs in with a device token (it has no staff). Roles are fixed (no
// per-user editor): a new rule is a new key here.
//
// The terminal decides the screen: staff signed in at a register (pos) get the
// cashier screens, at a kitchen screen (kds) the kitchen display — never both
// (TERMINAL_ROLES says who may sign in where). Store Setup is the admin's.

export const ROLES = ['admin', 'manager', 'cashier', 'chef'] as const;
export type Role = (typeof ROLES)[number];

export const DEVICE_TYPES = ['kiosk', 'kds'] as const;
export type DeviceType = (typeof DEVICE_TYPES)[number];

/** Anyone who can call the API: a staff role or a signed-in screen. */
export type Actor = Role | DeviceType;

const STAFF: readonly Actor[] = ['admin', 'manager', 'cashier', 'chef'];
const COUNTER: readonly Actor[] = ['admin', 'manager', 'cashier'];
const MANAGERS: readonly Actor[] = ['admin', 'manager'];
const ADMIN: readonly Actor[] = ['admin'];

export const PERMISSIONS = {
    'menu.view': [...STAFF, 'kiosk'],
    'menu.edit': ADMIN,
    'menu.availability': COUNTER, // sold out / back in
    'orders.create': [...COUNTER, 'kiosk'],
    'orders.board': [...STAFF, 'kiosk', 'kds'], // Preparing / Ready numbers
    'orders.settle': COUNTER, // scan a slip, take payment
    'orders.cancel': COUNTER,
    'orders.void': MANAGERS,
    'kds.use': ['admin', 'manager', 'chef', 'kds'],
    'shifts.use': COUNTER,
    'reports.view': COUNTER,
    'reports.export': MANAGERS,
    'vouchers.manage': ADMIN,
    'promotions.manage': ADMIN, // dated offers on menu items (Store Setup)
    'users.manage': ADMIN,
    'terminals.manage': ADMIN,
    'settings.manage': ADMIN,
} as const satisfies Record<string, readonly Actor[]>;

export type Permission = keyof typeof PERMISSIONS;

export const can = (actor: Actor | null | undefined, permission: Permission): boolean =>
    !!actor && (PERMISSIONS[permission] as readonly Actor[]).includes(actor);

export type StaffTerminalType = 'pos' | 'kds';

/** Who may sign in at a register / a kitchen screen (both with their PIN). */
export const TERMINAL_ROLES = {
    pos: ['admin', 'manager', 'cashier'],
    kds: ['admin', 'manager', 'chef'],
} as const satisfies Record<StaffTerminalType, readonly Role[]>;

export const canSignInAt = (role: Role, terminalType: StaffTerminalType): boolean => (TERMINAL_ROLES[terminalType] as readonly Role[]).includes(role);
