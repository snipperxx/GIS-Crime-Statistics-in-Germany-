#!/bin/sh

pg_isready --dbname=geographic-information-systems --username=student && psql --dbname=geographic-information-systems --username=student --list
echo "---------------------------------------"
# 1. import kreis_polygons.geojson into PostGIS
#    - path: /app_data/polygon_data/kreis_polygons.geojson
#    - table name: kreis_polygons
echo "Importing kreis polygons ..."
/usr/bin/ogr2ogr -f "PostgreSQL" PG:"port=5432 dbname=geographic-information-systems user=student password=${POSTGRES_PASSWORD}" \
    '/app_data/polygon_data/kreis_polygons.geojson' \
    -nln kreis_polygons \
    -overwrite
echo "Kreis polygons imported."

# 2. import state_polygons.geojson into PostGIS
echo "Importing state polygons ..."
/usr/bin/ogr2ogr -f "PostgreSQL" PG:"port=5432 dbname=geographic-information-systems user=student password=${POSTGRES_PASSWORD}" \
    '/app_data/polygon_data/state_polygons.geojson' \
    -nln state_polygons \
    -overwrite
echo "State polygons imported."

echo "---------------------------------------"
echo "Starting Import of Crime Statistics CSV"
echo "---------------------------------------"

psql --dbname=geographic-information-systems --username=student <<EOF

-- 1. 创建并导入 州级 (State) 统计数据
DROP TABLE IF EXISTS crime_stats_state;
CREATE TABLE crime_stats_state (
    state VARCHAR PRIMARY KEY,
    year INT,
    crime_code VARCHAR,
    crime_label VARCHAR,
    cases_total INT,
    share_all_cases FLOAT,
    attempt_cases INT,
    attempt_share FLOAT,
    gun_threatened INT,
    gun_shot INT,
    cleared_cases INT,
    clearance_rate FLOAT,
    suspects_total INT,
    suspects_non_german INT,
    suspects_non_german_share FLOAT
);

-- 注意：Docker 内部路径要对，假设你把 csv 映射到了 /app_data/crime_data/
\copy crime_stats_state FROM '/app_data/crime_data/state_crime_stats.csv' DELIMITER ',' CSV HEADER;


-- 2. 创建并导入 区县级 (Kreis) 统计数据
DROP TABLE IF EXISTS crime_stats_kreis;
CREATE TABLE crime_stats_kreis (
    kreis_code VARCHAR PRIMARY KEY,
    year INT,
    state VARCHAR,
    kreis_geom_name VARCHAR,
    kreis_name VARCHAR,
    kreis_type VARCHAR,
    hz_per_100k FLOAT,
    cases_total INT,
    attempt_cases INT,
    attempt_share FLOAT,
    gun_threatened INT,
    gun_shot INT,
    cleared_cases INT,
    clearance_rate FLOAT,
    suspects_total INT,
    suspects_non_german INT,
    suspects_non_german_share FLOAT
);

\copy crime_stats_kreis FROM '/app_data/crime_data/kreis_crime_stats.csv' DELIMITER ',' CSV HEADER;

EOF

echo "✅ All CSV data imported successfully!"