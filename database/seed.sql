-- ==========================================
-- StockFlow - Default and Test Data
-- ==========================================

BEGIN;

-- Measurement units used by inventory products.
INSERT INTO units (name, symbol)
VALUES
    ('Kilogram', 'kg'),
    ('Gram', 'g'),
    ('Litre', 'L'),
    ('Millilitre', 'ml'),
    ('Piece', 'pcs'),
    ('Box', 'box'),
    ('Pack', 'pack'),
    ('Bottle', 'bottle'),
    ('Bag', 'bag'),
    ('Crate', 'crate')
ON CONFLICT DO NOTHING;


-- Product categories used to organize our inventory.
INSERT INTO categories (name)
VALUES
    ('Grains'),
    ('Vegetables'),
    ('Fruits'),
    ('Meat'),
    ('Seafood'),
    ('Dairy'),
    ('Beverages'),
    ('Spices'),
    ('Cooking Oils'),
    ('Frozen Food'),
    ('Bakery'),
    ('Canned Food'),
    ('Snacks'),
    ('Sauces'),
    ('Cleaning Supplies'),
    ('Kitchen Equipment'),
    ('Packaging'),
    ('Office Supplies'),
    ('Personal Hygiene'),
    ('Other')
ON CONFLICT DO NOTHING;


-- Creates realistic products and connects them
-- to their categories and measurement units.

INSERT INTO products (
    name,
    category_id,
    unit_id,
    low_stock_threshold
)
SELECT
    data.product_name,
    categories.id,
    units.id,
    data.threshold
FROM (
    VALUES
        ('Rice', 'Grains', 'kg', 10),
        ('Flour', 'Grains', 'kg', 5),

        ('Onions', 'Vegetables', 'kg', 5),
        ('Potatoes', 'Vegetables', 'kg', 10),

        ('Apples', 'Fruits', 'kg', 5),
        ('Bananas', 'Fruits', 'kg', 5),

        ('Chicken Breast', 'Meat', 'kg', 5),
        ('Beef', 'Meat', 'kg', 5),

        ('Salmon', 'Seafood', 'kg', 3),
        ('Shrimp', 'Seafood', 'kg', 3),

        ('Milk', 'Dairy', 'L', 5),
        ('Butter', 'Dairy', 'kg', 2),

        ('Orange Juice', 'Beverages', 'bottle', 10),
        ('Mineral Water', 'Beverages', 'bottle', 20),

        ('Black Pepper', 'Spices', 'g', 100),
        ('Paprika', 'Spices', 'g', 100),

        ('Olive Oil', 'Cooking Oils', 'L', 3),
        ('Sunflower Oil', 'Cooking Oils', 'L', 5),

        ('Frozen Peas', 'Frozen Food', 'kg', 3),
        ('Frozen Fries', 'Frozen Food', 'kg', 5),

        ('Bread', 'Bakery', 'pcs', 5),
        ('Croissants', 'Bakery', 'pcs', 10),

        ('Canned Tomatoes', 'Canned Food', 'pcs', 10),
        ('Canned Beans', 'Canned Food', 'pcs', 10),

        ('Potato Chips', 'Snacks', 'bag', 10),
        ('Crackers', 'Snacks', 'pack', 5),

        ('Tomato Sauce', 'Sauces', 'bottle', 5),
        ('Soy Sauce', 'Sauces', 'bottle', 5),

        ('Dish Soap', 'Cleaning Supplies', 'L', 2),
        ('Floor Cleaner', 'Cleaning Supplies', 'L', 2),

        ('Frying Pan', 'Kitchen Equipment', 'pcs', 2),
        ('Kitchen Knife', 'Kitchen Equipment', 'pcs', 2),

        ('Takeaway Boxes', 'Packaging', 'pack', 5),
        ('Paper Bags', 'Packaging', 'pack', 5),

        ('Printer Paper', 'Office Supplies', 'pack', 3),
        ('Pens', 'Office Supplies', 'box', 2),

        ('Hand Soap', 'Personal Hygiene', 'bottle', 5),
        ('Hand Sanitizer', 'Personal Hygiene', 'bottle', 5),

        ('Batteries', 'Other', 'pack', 3),
        ('Light Bulbs', 'Other', 'pcs', 3)

) AS data (
    product_name,
    category_name,
    unit_symbol,
    threshold
)
JOIN categories
    ON categories.name = data.category_name
JOIN units
    ON units.symbol = data.unit_symbol
WHERE NOT EXISTS (
    SELECT 1
    FROM products p
    WHERE p.name = data.product_name
);

COMMIT;