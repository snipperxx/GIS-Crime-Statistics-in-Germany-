FROM imresamu/postgis

ENV POSTGRES_DB=geographic-information-systems
ENV POSTGRES_USER=student

RUN apt-get update && apt-get install -y binutils libproj-dev gdal-bin

RUN rm -f /docker-entrypoint-initdb.d/10_postgis.sh

COPY seed.sh /app_data/seed.sh
COPY polygon_data/ /app_data/polygon_data/
COPY crime_data/ /app_data/crime_data/

# 每次启动都先跑 seed 再保持 Postgres 运行
CMD ["sh", "/app_data/seed.sh"]
EXPOSE 5432

