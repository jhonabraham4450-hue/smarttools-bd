-- Add payment sender mobile number to marketplace orders.
-- Run once in Cloudflare D1 Console for smarttools-bd-db.
ALTER TABLE marketplace_orders ADD COLUMN payer_phone TEXT;
