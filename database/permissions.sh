#!/bin/sh

set -eu

# Creates a separate database account for our application.
# We use this account so Express does not have admin rights.

psql \
    -v ON_ERROR_STOP=1 \
    --username "$POSTGRES_USER" \
    --dbname "$POSTGRES_DB" \
    --set=app_user="$APP_DB_USER" \
    --set=app_password="$APP_DB_PASSWORD" \
    --set=db_name="$POSTGRES_DB" <<'SQL'

CREATE ROLE :"app_user"
    WITH LOGIN
    PASSWORD :'app_password'
    NOSUPERUSER
    NOCREATEDB
    NOCREATEROLE;

-- Allows the application to connect to our database.

REVOKE CONNECT ON DATABASE :"db_name" FROM PUBLIC;

GRANT CONNECT ON DATABASE :"db_name"
    TO :"app_user";

GRANT USAGE ON SCHEMA public
    TO :"app_user";

-- The application needs to read user accounts for login.

GRANT SELECT ON users
    TO :"app_user";

-- The application needs to read categories and units.

GRANT SELECT ON categories, units
    TO :"app_user";

-- The application needs to manage inventory products.

GRANT SELECT, INSERT, UPDATE ON products
    TO :"app_user";

-- The application can read and register stock movements.
-- It cannot edit or delete historical movements.

GRANT SELECT, INSERT ON stock_movements
    TO :"app_user";

SQL