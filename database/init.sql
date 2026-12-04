
-- ==========================================
-- StockFlow Inventory Management System
-- PostgreSQL Database Schema
-- ==========================================


-- ==========================================
-- 1. USERS
-- Stores user accounts and authentication data.
-- Supports admin and regular user roles.
-- ==========================================

CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    username VARCHAR(100) UNIQUE NOT NULL,

    email VARCHAR(255) UNIQUE NOT NULL,

    password_hash VARCHAR(255) NOT NULL,

    role VARCHAR(20) NOT NULL DEFAULT 'user'
        CHECK (role IN ('admin', 'user')),

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL
        DEFAULT CURRENT_TIMESTAMP
);


-- ==========================================
-- 2. CATEGORIES
-- Organizes products into groups.
-- Relationship: One-to-many with products.
-- ==========================================

CREATE TABLE IF NOT EXISTS categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    name VARCHAR(100) UNIQUE NOT NULL
);


-- ==========================================
-- 3. MEASUREMENT UNITS
-- Defines how inventory products are measured.
-- Relationship: One-to-many with products.
-- ==========================================

CREATE TABLE IF NOT EXISTS units (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    name VARCHAR(50) UNIQUE NOT NULL,

    symbol VARCHAR(20) UNIQUE NOT NULL
);


-- ==========================================
-- 4. PRODUCTS
-- Stores product information and stock levels.
-- Each product belongs to one category
-- and uses one measurement unit.
-- ==========================================

CREATE TABLE IF NOT EXISTS products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    category_id UUID NOT NULL
        REFERENCES categories(id) ON DELETE RESTRICT,

    unit_id UUID NOT NULL
        REFERENCES units(id) ON DELETE RESTRICT,

    name VARCHAR(100) NOT NULL,

    description TEXT,

    image_url TEXT,

    quantity NUMERIC(10,2) NOT NULL DEFAULT 0
        CHECK (quantity >= 0),

    low_stock_threshold NUMERIC(10,2) NOT NULL DEFAULT 0
        CHECK (low_stock_threshold >= 0),

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL
        DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMPTZ NOT NULL
        DEFAULT CURRENT_TIMESTAMP
);


-- ==========================================
-- 5. STOCK MOVEMENTS
-- Records incoming and outgoing inventory.
-- Identifies the affected product, responsible
-- user, quantity and time of the movement.
-- ==========================================

CREATE TABLE IF NOT EXISTS stock_movements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    product_id UUID NOT NULL
        REFERENCES products(id) ON DELETE RESTRICT,

    user_id UUID NOT NULL
        REFERENCES users(id) ON DELETE RESTRICT,

    type VARCHAR(10) NOT NULL
        CHECK (type IN ('in', 'out')),

    quantity NUMERIC(10,2) NOT NULL
        CHECK (quantity > 0),

    note TEXT,

    created_at TIMESTAMPTZ NOT NULL
        DEFAULT CURRENT_TIMESTAMP
);


-- ==========================================
-- 6. INDEXES
-- Improve queries involving foreign keys.
-- ==========================================

CREATE INDEX IF NOT EXISTS idx_products_category
    ON products(category_id);

CREATE INDEX IF NOT EXISTS idx_products_unit
    ON products(unit_id);

CREATE INDEX IF NOT EXISTS idx_movements_product
    ON stock_movements(product_id);

CREATE INDEX IF NOT EXISTS idx_movements_user
    ON stock_movements(user_id);
