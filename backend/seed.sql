INSERT OR IGNORE INTO users (id, username, email, password, role) VALUES
(2, 'juan', 'juan@example.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'user');

WITH example_products(name, category, unit) AS (
  VALUES
    ('Rice (1 kg)', 'Rice & Grains', '1 kg'),
    ('Cooking Oil (1 L)', 'Cooking Essentials', '1 L'),
    ('White Sugar (1 kg)', 'Cooking Essentials', '1 kg'),
    ('Canned Sardines', 'Canned Goods', '155 g'),
    ('Instant Noodles', 'Snacks & Noodles', '1 pack'),
    ('Brown Rice (1 kg)', 'Rice & Grains', '1 kg'),
    ('Soy Sauce (350 ml)', 'Cooking Essentials', '350 ml'),
    ('White Vinegar (350 ml)', 'Cooking Essentials', '350 ml'),
    ('Canned Tuna (155 g)', 'Canned Goods', '155 g'),
    ('3-in-1 Coffee (10 sachets)', 'Beverages', '10 sachets'),
    ('Shampoo Sachet Pack', 'Personal Care', '1 pack'),
    ('Bath Soap (90 g)', 'Personal Care', '90 g')
)
INSERT INTO products (name, category, unit)
SELECT example.name, example.category, example.unit
FROM example_products example
WHERE NOT EXISTS (
  SELECT 1 FROM products existing WHERE existing.name = example.name COLLATE NOCASE
);

UPDATE prices
SET location = 'Estancia, Kalibo, Aklan'
WHERE user_id IS NULL
  AND location = 'Kalibo, Aklan'
  AND status = 'approved'
  AND store_name IN ('Lyn Store', 'Blue Store', 'Mery Ann Store')
  AND EXISTS (
    SELECT 1
    FROM products product
    WHERE product.id = prices.product_id
      AND product.name IN (
        'Rice (1 kg)', 'Cooking Oil (1 L)', 'White Sugar (1 kg)',
        'Canned Sardines', 'Instant Noodles', 'Brown Rice (1 kg)',
        'Soy Sauce (350 ml)', 'White Vinegar (350 ml)',
        'Canned Tuna (155 g)', '3-in-1 Coffee (10 sachets)',
        'Shampoo Sachet Pack', 'Bath Soap (90 g)'
      )
  );

WITH example_prices(product_name, store_name, price) AS (
  VALUES
    ('Rice (1 kg)', 'Lyn Store', 58.00),
    ('Rice (1 kg)', 'Blue Store', 61.00),
    ('Rice (1 kg)', 'Mery Ann Store', 56.00),
    ('Cooking Oil (1 L)', 'Blue Store', 92.00),
    ('Cooking Oil (1 L)', 'Lyn Store', 95.00),
    ('Cooking Oil (1 L)', 'Mery Ann Store', 89.00),
    ('White Sugar (1 kg)', 'Lyn Store', 76.00),
    ('White Sugar (1 kg)', 'Blue Store', 79.00),
    ('White Sugar (1 kg)', 'Mery Ann Store', 74.00),
    ('Canned Sardines', 'Mery Ann Store', 25.00),
    ('Canned Sardines', 'Blue Store', 27.00),
    ('Canned Sardines', 'Lyn Store', 26.00),
    ('Instant Noodles', 'Blue Store', 15.00),
    ('Instant Noodles', 'Lyn Store', 16.00),
    ('Instant Noodles', 'Mery Ann Store', 14.00),
    ('Brown Rice (1 kg)', 'Lyn Store', 72.00),
    ('Brown Rice (1 kg)', 'Blue Store', 75.00),
    ('Brown Rice (1 kg)', 'Mery Ann Store', 70.00),
    ('Soy Sauce (350 ml)', 'Mery Ann Store', 28.00),
    ('Soy Sauce (350 ml)', 'Blue Store', 30.00),
    ('Soy Sauce (350 ml)', 'Lyn Store', 26.00),
    ('White Vinegar (350 ml)', 'Blue Store', 22.00),
    ('White Vinegar (350 ml)', 'Lyn Store', 24.00),
    ('White Vinegar (350 ml)', 'Mery Ann Store', 21.00),
    ('Canned Tuna (155 g)', 'Lyn Store', 38.00),
    ('Canned Tuna (155 g)', 'Blue Store', 40.00),
    ('Canned Tuna (155 g)', 'Mery Ann Store', 36.00),
    ('3-in-1 Coffee (10 sachets)', 'Blue Store', 75.00),
    ('3-in-1 Coffee (10 sachets)', 'Lyn Store', 78.00),
    ('3-in-1 Coffee (10 sachets)', 'Mery Ann Store', 73.00),
    ('Shampoo Sachet Pack', 'Mery Ann Store', 55.00),
    ('Shampoo Sachet Pack', 'Blue Store', 58.00),
    ('Shampoo Sachet Pack', 'Lyn Store', 52.00),
    ('Bath Soap (90 g)', 'Lyn Store', 28.00),
    ('Bath Soap (90 g)', 'Blue Store', 30.00),
    ('Bath Soap (90 g)', 'Mery Ann Store', 27.00)
)
INSERT INTO prices (product_id, user_id, store_name, location, price, status)
SELECT product.id, NULL, example.store_name, 'Estancia, Kalibo, Aklan', example.price, 'approved'
FROM example_prices example
JOIN products product ON product.name = example.product_name COLLATE NOCASE
WHERE NOT EXISTS (
  SELECT 1
  FROM prices existing
  WHERE existing.product_id = product.id
    AND existing.store_name = example.store_name
    AND existing.location = 'Estancia, Kalibo, Aklan'
    AND existing.price = example.price
    AND existing.status = 'approved'
);