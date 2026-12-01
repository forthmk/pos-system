import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { can, canSignInAt, PERMISSIONS } from '@pos-system/shared';

// The roles table (design §2.2) — what each role / screen may do.

describe('permissions (design §2.2)', () => {
    test('cashier: ring up, settle, cancel, sold out, own shift, live report — but not void, export or setup', () => {
        for (const p of ['orders.create', 'orders.settle', 'orders.cancel', 'menu.availability', 'shifts.use', 'reports.view'] as const) {
            assert.equal(can('cashier', p), true, p);
        }
        for (const p of ['orders.void', 'reports.export', 'vouchers.manage', 'menu.edit', 'users.manage', 'terminals.manage'] as const) {
            assert.equal(can('cashier', p), false, p);
        }
    });

    test('manager: everything a cashier does plus void and export — Store Setup (vouchers too) is the admin\'s', () => {
        for (const p of ['orders.settle', 'orders.void', 'reports.export', 'kds.use'] as const) {
            assert.equal(can('manager', p), true, p);
        }
        for (const p of ['vouchers.manage', 'users.manage', 'menu.edit', 'settings.manage'] as const) {
            assert.equal(can('manager', p), false, p);
        }
        assert.equal(can('admin', 'vouchers.manage'), true);
    });

    test('the terminal decides the screen: registers for counter staff, kitchen screens for kitchen staff', () => {
        assert.equal(canSignInAt('cashier', 'pos'), true);
        assert.equal(canSignInAt('cashier', 'kds'), false);
        assert.equal(canSignInAt('chef', 'kds'), true);
        assert.equal(canSignInAt('chef', 'pos'), false);
        for (const role of ['admin', 'manager'] as const) {
            assert.equal(canSignInAt(role, 'pos') && canSignInAt(role, 'kds'), true, role);
        }
    });

    test('chef: the kitchen display only', () => {
        assert.equal(can('chef', 'kds.use'), true);
        assert.equal(can('chef', 'orders.settle'), false);
        assert.equal(can('chef', 'shifts.use'), false);
    });

    test('admin: every permission', () => {
        for (const p of Object.keys(PERMISSIONS) as (keyof typeof PERMISSIONS)[]) assert.equal(can('admin', p), true, p);
    });

    test('kiosk screen: menu, place orders, Orders board — never take payment', () => {
        assert.equal(can('kiosk', 'menu.view'), true);
        assert.equal(can('kiosk', 'orders.create'), true);
        assert.equal(can('kiosk', 'orders.board'), true);
        assert.equal(can('kiosk', 'orders.settle'), false);
        assert.equal(can('kiosk', 'kds.use'), false);
    });

    test('kitchen screen: the KDS and the board only', () => {
        assert.equal(can('kds', 'kds.use'), true);
        assert.equal(can('kds', 'orders.board'), true);
        assert.equal(can('kds', 'orders.create'), false);
    });

    test('nobody signed in can do nothing', () => {
        assert.equal(can(null, 'menu.view'), false);
        assert.equal(can(undefined, 'orders.board'), false);
    });
});
