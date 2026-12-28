-- SmartTools BD Preview Marketplace category seed
-- Apply ONLY to D1 database: smarttools-bd-cms-preview
-- Safe to run more than once. Category Management remains separate from Ads Publishing.

INSERT INTO marketplace_categories (category_name,parent_id,level,image_url,is_active,sort_order)
SELECT seed.category_name,NULL,1,'',1,seed.sort_order
FROM (
  SELECT 'Fashion' AS category_name,1 AS sort_order UNION ALL
  SELECT 'Electronics',2 UNION ALL
  SELECT 'Home & Living',3 UNION ALL
  SELECT 'Beauty & Personal Care',4 UNION ALL
  SELECT 'Baby & Kids',5 UNION ALL
  SELECT 'Groceries & Daily Needs',6 UNION ALL
  SELECT 'Automotive & Motorcycle',7 UNION ALL
  SELECT 'Sports & Outdoor',8 UNION ALL
  SELECT 'Books & Stationery',9 UNION ALL
  SELECT 'Toys & Games',10 UNION ALL
  SELECT 'Property',11 UNION ALL
  SELECT 'Services',12 UNION ALL
  SELECT 'Jobs & Recruitment',13
) seed
WHERE NOT EXISTS (
  SELECT 1 FROM marketplace_categories existing
  WHERE existing.parent_id IS NULL AND lower(existing.category_name)=lower(seed.category_name)
);

-- Fashion second level
INSERT INTO marketplace_categories (category_name,parent_id,level,image_url,is_active,sort_order)
SELECT seed.category_name, parent.id, 2, '', 1, seed.sort_order
FROM (SELECT 'Man' AS category_name,1 AS sort_order UNION ALL
      SELECT 'Women',2 UNION ALL
      SELECT 'Baby',3 UNION ALL
      SELECT 'Unisex Fashion',4 UNION ALL
      SELECT 'Traditional Wear',5 UNION ALL
      SELECT 'Winter Wear',6 UNION ALL
      SELECT 'Fashion Accessories',7 UNION ALL
      SELECT 'Luggage & Travel Bags',8) seed
JOIN marketplace_categories parent ON parent.parent_id IS NULL AND lower(parent.category_name)='fashion'
WHERE NOT EXISTS (
  SELECT 1 FROM marketplace_categories existing
  WHERE existing.parent_id=parent.id AND lower(existing.category_name)=lower(seed.category_name)
);

-- Man third level
INSERT INTO marketplace_categories (category_name,parent_id,level,image_url,is_active,sort_order)
SELECT seed.category_name,parent.id,3,'',1,seed.sort_order
FROM (SELECT 'Clothing' AS category_name,1 AS sort_order UNION ALL
      SELECT 'T-Shirts & Polos',2 UNION ALL
      SELECT 'Shirts',3 UNION ALL
      SELECT 'Pants & Jeans',4 UNION ALL
      SELECT 'Panjabi & Fotua',5 UNION ALL
      SELECT 'Shoes & Sandals',6 UNION ALL
      SELECT 'Watches',7 UNION ALL
      SELECT 'Bags & Wallets',8 UNION ALL
      SELECT 'Accessories',9) seed
JOIN marketplace_categories parent ON parent.parent_id=(SELECT id FROM marketplace_categories WHERE parent_id IS NULL AND lower(category_name)='fashion' LIMIT 1)
  AND lower(parent.category_name)='man'
WHERE NOT EXISTS (SELECT 1 FROM marketplace_categories x WHERE x.parent_id=parent.id AND lower(x.category_name)=lower(seed.category_name));

-- Women third level
INSERT INTO marketplace_categories (category_name,parent_id,level,image_url,is_active,sort_order)
SELECT seed.category_name,parent.id,3,'',1,seed.sort_order
FROM (SELECT 'Jewellery' AS category_name,1 AS sort_order UNION ALL
      SELECT 'Dress & Clothing',2 UNION ALL
      SELECT 'Saree',3 UNION ALL
      SELECT 'Salwar Kameez',4 UNION ALL
      SELECT 'Three Piece',5 UNION ALL
      SELECT 'Tops & T-Shirts',6 UNION ALL
      SELECT 'Undergarments',7 UNION ALL
      SELECT 'Beauty & Makeup',8 UNION ALL
      SELECT 'Shoes & Sandals',9 UNION ALL
      SELECT 'Bags',10 UNION ALL
      SELECT 'Watches & Accessories',11) seed
JOIN marketplace_categories parent ON parent.parent_id=(SELECT id FROM marketplace_categories WHERE parent_id IS NULL AND lower(category_name)='fashion' LIMIT 1)
  AND lower(parent.category_name)='women'
WHERE NOT EXISTS (SELECT 1 FROM marketplace_categories x WHERE x.parent_id=parent.id AND lower(x.category_name)=lower(seed.category_name));

-- Baby third level
INSERT INTO marketplace_categories (category_name,parent_id,level,image_url,is_active,sort_order)
SELECT seed.category_name,parent.id,3,'',1,seed.sort_order
FROM (SELECT 'Baby Clothing' AS category_name,1 AS sort_order UNION ALL
      SELECT 'Kids Clothing',2 UNION ALL
      SELECT 'Baby Shoes',3 UNION ALL
      SELECT 'Baby Care',4 UNION ALL
      SELECT 'Diapers',5 UNION ALL
      SELECT 'Baby Accessories',6) seed
JOIN marketplace_categories parent ON parent.parent_id=(SELECT id FROM marketplace_categories WHERE parent_id IS NULL AND lower(category_name)='fashion' LIMIT 1)
  AND lower(parent.category_name)='baby'
WHERE NOT EXISTS (SELECT 1 FROM marketplace_categories x WHERE x.parent_id=parent.id AND lower(x.category_name)=lower(seed.category_name));
