#!/bin/sh

# 等待数据库启动
pg_isready --dbname=geographic-information-systems --username=student && psql --dbname=geographic-information-systems --username=student --list

echo "---------------------------------------"
echo "1. Importing Geometries"
echo "---------------------------------------"

# 导入 Kreis
/usr/bin/ogr2ogr -f "PostgreSQL" PG:"port=5432 dbname=geographic-information-systems user=student password=${POSTGRES_PASSWORD}" \
    '/app_data/polygon_data/kreis_polygons.geojson' -nln kreis_polygons -overwrite
psql --dbname=geographic-information-systems --username=student -c "ALTER TABLE kreis_polygons RENAME COLUMN \"RS\" TO id;" || true
psql --dbname=geographic-information-systems --username=student -c "ALTER TABLE kreis_polygons RENAME COLUMN \"ARS\" TO id;" || true
psql --dbname=geographic-information-systems --username=student -c "ALTER TABLE kreis_polygons RENAME COLUMN \"GEN\" TO name;" || true

# 导入 State
/usr/bin/ogr2ogr -f "PostgreSQL" PG:"port=5432 dbname=geographic-information-systems user=student password=${POSTGRES_PASSWORD}" \
    '/app_data/polygon_data/state_polygons.geojson' -nln state_polygons -overwrite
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