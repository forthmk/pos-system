import { Kysely, sql } from 'kysely';

// Promotions (Store Setup, admin only): a dated offer on chosen menu items —
// e.g. "Valentine's Meal ₱299, Feb 13 00:00 → Feb 15 00:00".
//
// - kind decides the price while it runs: percent (value % off), fixed_off
//   (₱ value off, never below 0) or promo_price (the item sells at ₱ value).
// - starts_at / ends_at: it applies only while starts_at <= now < ends_at,
//   checked when the menu is read and when an order is priced — so it starts
//   and expires by itself; nobody has to switch it off.
// - items_only_during = 1: its items are on the menu only while it runs (a
//   seasonal meal); outside its dates they are hidden from kiosk and register.
// - promotion_items is pure link data: it cascades on both sides (menu items
//   are switched off, never deleted, so the menu side only matters for a
//   wiped store). Orders keep the price they were sold at (order_items).
export async function up(db: Kysely<any>) {
    await sql`
    CREATE TABLE IF NOT EXISTS \`promotions\` (
      \`id\` bigint NOT NULL AUTO_INCREMENT,
      \`store_id\` bigint NOT NULL,
      \`name\` varchar(120) NOT NULL,
      \`kind\` enum('percent','fixed_off','promo_price') NOT NULL,
      \`value\` decimal(10,2) NOT NULL,
      \`starts_at\` datetime NOT NULL,
      \`ends_at\` datetime NOT NULL,
      \`items_only_during\` tinyint(1) NOT NULL DEFAULT 0,
      \`is_active\` tinyint(1) NOT NULL DEFAULT 1,
      \`created_at\` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
      \`updated_at\` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (\`id\`),
      KEY \`idx_promotions_store_dates\` (\`store_id\`, \`ends_at\`, \`starts_at\`),
      CONSTRAINT \`fk_promotions_store\` FOREIGN KEY (\`store_id\`) REFERENCES \`stores\` (\`id\`) ON DELETE RESTRICT ON UPDATE CASCADE,
      CONSTRAINT \`chk_promotions_value\` CHECK (\`value\` > 0),
      CONSTRAINT \`chk_promotions_dates\` CHECK (\`ends_at\` > \`starts_at\`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
  `.execute(db);

    await sql`
    CREATE TABLE IF NOT EXISTS \`promotion_items\` (
      \`promotion_id\` bigint NOT NULL,
      \`menu_item_id\` bigint NOT NULL,
      PRIMARY KEY (\`promotion_id\`, \`menu_item_id\`),
      KEY \`idx_promotion_items_item\` (\`menu_item_id\`),
      CONSTRAINT \`fk_promotion_items_promotion\` FOREIGN KEY (\`promotion_id\`) REFERENCES \`promotions\` (\`id\`) ON DELETE CASCADE ON UPDATE CASCADE,
      CONSTRAINT \`fk_promotion_items_item\` FOREIGN KEY (\`menu_item_id\`) REFERENCES \`menu_items\` (\`id\`) ON DELETE CASCADE ON UPDATE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
  `.execute(db);
}

export async function down(db: Kysely<any>) {
    await sql`DROP TABLE IF EXISTS \`promotion_items\``.execute(db);
    await sql`DROP TABLE IF EXISTS \`promotions\``.execute(db);
}
