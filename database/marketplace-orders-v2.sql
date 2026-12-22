-- SmartTools BD Marketplace Orders: checkout payer details
-- Run this ONCE in Cloudflare D1 Console for smarttools-bd-db.
-- Existing marketplace_orders and marketplace_order_items tables are preserved.

ALTER TABLE marketplace_orders ADD COLUMN payer_name TEXT;
