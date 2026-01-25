#!/bin/sh
set -e

# 等待数据库启动（循环直到可用）
until pg_isready --dbname=geographic-information-systems --username=student; do
  echo "Waiting for Postgres..."
  sleep 1
done

psql --dbname=geographic-information-systems --username=student --list

# 确保 PostGIS 扩展存在（写几何需要）
psql --dbname=geographic-information-systems --username=student -c "CREATE EXTENSION IF NOT EXISTS postgis;"

echo "---------------------------------------"
echo "1. Importing Geometries"
echo "---------------------------------------"

# 每次都先清空几何表，确保完全重建
psql --dbname=geographic-information-systems --username=student <<EOF
DROP TABLE IF EXISTS kreis_polygons CASCADE;
DROP TABLE IF EXISTS state_polygons CASCADE;
EOF

# 导入 Kreis（ogr2ogr 会自动建表）
/usr/bin/ogr2ogr -f "PostgreSQL" PG:"port=5432 dbname=geographic-information-systems user=student password=${POSTGRES_PASSWORD}" \
    '/app_data/polygon_data/kreis_polygons.geojson' -nln kreis_polygons
psql --dbname=geographic-information-systems --username=student -c "ALTER TABLE kreis_polygons RENAME COLUMN \"RS\" TO id;" || true
psql --dbname=geographic-information-systems --username=student -c "ALTER TABLE kreis_polygons RENAME COLUMN \"ARS\" TO id;" || true
psql --dbname=geographic-information-systems --username=student -c "ALTER TABLE kreis_polygons RENAME COLUMN \"GEN\" TO name;" || true

# 导入 State（ogr2ogr 会自动建表）
/usr/bin/ogr2ogr -f "PostgreSQL" PG:"port=5432 dbname=geographic-information-systems user=student password=${POSTGRES_PASSWORD}" \
    '/app_data/polygon_data/state_polygons.geojson' -nln state_polygons
psql --dbname=geographic-information-systems --username=student -c "ALTER TABLE state_polygons RENAME COLUMN \"ARS\" TO id;" || true
psql --dbname=geographic-information-systems --username=student -c "ALTER TABLE state_polygons RENAME COLUMN \"GEN\" TO name;" || true

echo "---------------------------------------"
echo "2. Importing Crime Stats"
echo "---------------------------------------"

psql --dbname=geographic-information-systems --username=student <<EOF

DROP TABLE IF EXISTS crime_stats_kreis CASCADE;
DROP TABLE IF EXISTS crime_stats_state CASCADE;

-- 创建 Kreis 表 (严格匹配 CSV 13列)
CREATE TABLE crime_stats_kreis (
    year INT,
    kreis_code VARCHAR(10),
    crime_code VARCHAR(20),
    crime_label_de TEXT,
    cases_total FLOAT,
    cases_per_100k FLOAT,
    clearance_rate FLOAT,
    gun_total FLOAT,
    gun_share FLOAT,
    suspects_total FLOAT,
    suspects_male_share FLOAT,
    suspects_non_german FLOAT,
    is_total BOOLEAN,
    PRIMARY KEY (year, kreis_code, crime_code)
);

-- 创建 State 表
CREATE TABLE crime_stats_state (
    year INT,
    state_code VARCHAR(5),
    state_name TEXT,
    crime_code VARCHAR(20),
    crime_label_de TEXT,
    cases_total FLOAT,
    cases_per_100k FLOAT,
    clearance_rate FLOAT,
    gun_total FLOAT,
    gun_share FLOAT,
    suspects_total FLOAT,
    suspects_male_share FLOAT,
    suspects_non_german FLOAT,
    is_total BOOLEAN,
    PRIMARY KEY (year, state_code, crime_code)
);

\copy crime_stats_kreis FROM '/app_data/crime_data/kreis_crime.csv' DELIMITER ',' CSV HEADER;
\copy crime_stats_state FROM '/app_data/crime_data/state_crime.csv' DELIMITER ',' CSV HEADER;

CREATE INDEX idx_kreis_query ON crime_stats_kreis(year, crime_code);
CREATE INDEX idx_state_query ON crime_stats_state(year, crime_code);

EOF

echo "---------------------------------------"
echo "3. Importing Population Data"
echo "---------------------------------------"

psql --dbname=geographic-information-systems --username=student <<EOF

-- Drop existing population tables
DROP TABLE IF EXISTS kreis_population CASCADE;
DROP TABLE IF EXISTS state_population CASCADE;

-- Create temporary tables for CSV import (wide format)
CREATE TEMP TABLE temp_kreis_population (
    kreis_code VARCHAR(10),
    kreis_name TEXT,
    y2015 FLOAT, y2016 FLOAT, y2017 FLOAT, y2018 FLOAT, y2019 FLOAT,
    y2020 FLOAT, y2021 FLOAT, y2022 FLOAT, y2023 FLOAT, y2024 FLOAT
);

CREATE TEMP TABLE temp_state_population (
    state_id VARCHAR(5),
    state_name TEXT,
    y2015 FLOAT, y2016 FLOAT, y2017 FLOAT, y2018 FLOAT, y2019 FLOAT,
    y2020 FLOAT, y2021 FLOAT, y2022 FLOAT, y2023 FLOAT, y2024 FLOAT
);

-- Import CSVs
\copy temp_kreis_population FROM '/app_data/crime_data/kreis_population.csv' DELIMITER ',' CSV HEADER;
\copy temp_state_population FROM '/app_data/crime_data/state_population.csv' DELIMITER ',' CSV HEADER;

-- Create normalized tables (code, year, value format)
CREATE TABLE kreis_population (
    kreis_code VARCHAR(10),
    year INT,
    population FLOAT,
    PRIMARY KEY (kreis_code, year)
);

CREATE TABLE state_population (
    state_code VARCHAR(5),
    year INT,
    population FLOAT,
    PRIMARY KEY (state_code, year)
);

-- Unpivot kreis population data
INSERT INTO kreis_population (kreis_code, year, population)
SELECT kreis_code, 2015, y2015 FROM temp_kreis_population WHERE y2015 IS NOT NULL
UNION ALL SELECT kreis_code, 2016, y2016 FROM temp_kreis_population WHERE y2016 IS NOT NULL
UNION ALL SELECT kreis_code, 2017, y2017 FROM temp_kreis_population WHERE y2017 IS NOT NULL
UNION ALL SELECT kreis_code, 2018, y2018 FROM temp_kreis_population WHERE y2018 IS NOT NULL
UNION ALL SELECT kreis_code, 2019, y2019 FROM temp_kreis_population WHERE y2019 IS NOT NULL
UNION ALL SELECT kreis_code, 2020, y2020 FROM temp_kreis_population WHERE y2020 IS NOT NULL
UNION ALL SELECT kreis_code, 2021, y2021 FROM temp_kreis_population WHERE y2021 IS NOT NULL
UNION ALL SELECT kreis_code, 2022, y2022 FROM temp_kreis_population WHERE y2022 IS NOT NULL
UNION ALL SELECT kreis_code, 2023, y2023 FROM temp_kreis_population WHERE y2023 IS NOT NULL
UNION ALL SELECT kreis_code, 2024, y2024 FROM temp_kreis_population WHERE y2024 IS NOT NULL;

-- Unpivot state population data
INSERT INTO state_population (state_code, year, population)
SELECT state_id, 2015, y2015 FROM temp_state_population WHERE y2015 IS NOT NULL
UNION ALL SELECT state_id, 2016, y2016 FROM temp_state_population WHERE y2016 IS NOT NULL
UNION ALL SELECT state_id, 2017, y2017 FROM temp_state_population WHERE y2017 IS NOT NULL
UNION ALL SELECT state_id, 2018, y2018 FROM temp_state_population WHERE y2018 IS NOT NULL
UNION ALL SELECT state_id, 2019, y2019 FROM temp_state_population WHERE y2019 IS NOT NULL
UNION ALL SELECT state_id, 2020, y2020 FROM temp_state_population WHERE y2020 IS NOT NULL
UNION ALL SELECT state_id, 2021, y2021 FROM temp_state_population WHERE y2021 IS NOT NULL
UNION ALL SELECT state_id, 2022, y2022 FROM temp_state_population WHERE y2022 IS NOT NULL
UNION ALL SELECT state_id, 2023, y2023 FROM temp_state_population WHERE y2023 IS NOT NULL
UNION ALL SELECT state_id, 2024, y2024 FROM temp_state_population WHERE y2024 IS NOT NULL;

CREATE INDEX idx_kreis_pop ON kreis_population(kreis_code, year);
CREATE INDEX idx_state_pop ON state_population(state_code, year);

EOF

echo "---------------------------------------"
echo "4. Importing GDP Data"
echo "---------------------------------------"

psql --dbname=geographic-information-systems --username=student <<EOF

-- Drop existing GDP tables
DROP TABLE IF EXISTS kreis_gdp CASCADE;
DROP TABLE IF EXISTS state_gdp CASCADE;

-- Create temporary tables for CSV import (wide format)
CREATE TEMP TABLE temp_kreis_gdp (
    kreis_code VARCHAR(10),
    kreis_name TEXT,
    y2015 FLOAT, y2016 FLOAT, y2017 FLOAT, y2018 FLOAT, y2019 FLOAT,
    y2020 FLOAT, y2021 FLOAT, y2022 FLOAT, y2023 FLOAT, y2024 FLOAT
);

CREATE TEMP TABLE temp_state_gdp (
    state_id VARCHAR(5),
    state_name TEXT,
    y2015 FLOAT, y2016 FLOAT, y2017 FLOAT, y2018 FLOAT, y2019 FLOAT,
    y2020 FLOAT, y2021 FLOAT, y2022 FLOAT, y2023 FLOAT, y2024 FLOAT
);

-- Import CSVs
\copy temp_kreis_gdp FROM '/app_data/crime_data/kreis_gdp.csv' DELIMITER ',' CSV HEADER;
\copy temp_state_gdp FROM '/app_data/crime_data/state_gdp.csv' DELIMITER ',' CSV HEADER;

-- Create normalized tables (code, year, value format)
CREATE TABLE kreis_gdp (
    kreis_code VARCHAR(10),
    year INT,
    gdp FLOAT,
    PRIMARY KEY (kreis_code, year)
);

CREATE TABLE state_gdp (
    state_code VARCHAR(5),
    year INT,
    gdp FLOAT,
    PRIMARY KEY (state_code, year)
);

-- Unpivot kreis GDP data
INSERT INTO kreis_gdp (kreis_code, year, gdp)
SELECT kreis_code, 2015, y2015 FROM temp_kreis_gdp WHERE y2015 IS NOT NULL
UNION ALL SELECT kreis_code, 2016, y2016 FROM temp_kreis_gdp WHERE y2016 IS NOT NULL
UNION ALL SELECT kreis_code, 2017, y2017 FROM temp_kreis_gdp WHERE y2017 IS NOT NULL
UNION ALL SELECT kreis_code, 2018, y2018 FROM temp_kreis_gdp WHERE y2018 IS NOT NULL
UNION ALL SELECT kreis_code, 2019, y2019 FROM temp_kreis_gdp WHERE y2019 IS NOT NULL
UNION ALL SELECT kreis_code, 2020, y2020 FROM temp_kreis_gdp WHERE y2020 IS NOT NULL
UNION ALL SELECT kreis_code, 2021, y2021 FROM temp_kreis_gdp WHERE y2021 IS NOT NULL
UNION ALL SELECT kreis_code, 2022, y2022 FROM temp_kreis_gdp WHERE y2022 IS NOT NULL
UNION ALL SELECT kreis_code, 2023, y2023 FROM temp_kreis_gdp WHERE y2023 IS NOT NULL
UNION ALL SELECT kreis_code, 2024, y2024 FROM temp_kreis_gdp WHERE y2024 IS NOT NULL;

-- Unpivot state GDP data
INSERT INTO state_gdp (state_code, year, gdp)
SELECT state_id, 2015, y2015 FROM temp_state_gdp WHERE y2015 IS NOT NULL
UNION ALL SELECT state_id, 2016, y2016 FROM temp_state_gdp WHERE y2016 IS NOT NULL
UNION ALL SELECT state_id, 2017, y2017 FROM temp_state_gdp WHERE y2017 IS NOT NULL
UNION ALL SELECT state_id, 2018, y2018 FROM temp_state_gdp WHERE y2018 IS NOT NULL
UNION ALL SELECT state_id, 2019, y2019 FROM temp_state_gdp WHERE y2019 IS NOT NULL
UNION ALL SELECT state_id, 2020, y2020 FROM temp_state_gdp WHERE y2020 IS NOT NULL
UNION ALL SELECT state_id, 2021, y2021 FROM temp_state_gdp WHERE y2021 IS NOT NULL
UNION ALL SELECT state_id, 2022, y2022 FROM temp_state_gdp WHERE y2022 IS NOT NULL
UNION ALL SELECT state_id, 2023, y2023 FROM temp_state_gdp WHERE y2023 IS NOT NULL
UNION ALL SELECT state_id, 2024, y2024 FROM temp_state_gdp WHERE y2024 IS NOT NULL;

CREATE INDEX idx_kreis_gdp ON kreis_gdp(kreis_code, year);
CREATE INDEX idx_state_gdp ON state_gdp(state_code, year);

EOF

echo "---------------------------------------"
echo "Database seeding complete!"
echo "---------------------------------------"