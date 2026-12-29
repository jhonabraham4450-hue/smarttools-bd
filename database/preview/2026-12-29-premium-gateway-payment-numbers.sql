-- Preview-only additive field for bKash, Nagad and Rocket merchant/payment numbers.
ALTER TABLE premium_gateway_settings ADD COLUMN payment_number TEXT;
