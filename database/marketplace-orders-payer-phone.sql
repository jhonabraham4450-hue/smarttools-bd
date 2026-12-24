-- SmartTools BD Marketplace: store online payment sender phone.
-- Run this ONCE in Cloudflare D1 Console for smarttools-bd-db.
-- Existing marketplace_orders data is preserved.
ALTER TABLE marketplace_orders ADD COLUMN payer_phone TEXT;
