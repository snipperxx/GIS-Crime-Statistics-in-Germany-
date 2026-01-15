FROM postgis/postgis:16-3.4

ENV POSTGRES_DB=geographic-information-systems
ENV POSTGRES_USER=student

RUN apt-get update && apt-get install -y binutils libproj-dev gdal-bin

COPY seed.sh /docker-entrypoint-initdb.d/seed.sh
RUN chmod +x /docker-entrypoint-initdb.d/seed.sh

# 2. [关键] 复制数据文件到容器内的 /app_data 目录
# 确保你的本地文件夹名字是 polygon_data 和 crime_data
COPY polygon_data/ /app_data/polygon_data/
COPY crime_data/ /app_data/crime_data/
EXPOSE 5432
