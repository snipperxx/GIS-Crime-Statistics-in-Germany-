from fastapi import FastAPI, HTTPException
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker

# 移除 settings 引用，防止环境变量干扰
# from settings import settings
from settings import settings
DATABASE_URL = settings.database_url

app = FastAPI()

engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(bind=engine)


@app.get("/health")
def health():
    return {"status": "ok"}


# === 接口 A: 获取多边形 (GeoJSON) ===
@app.get("/api/geo/{level}")
def get_geometry(level: str):
    """
    直接让 PostGIS 返回 GeoJSON。
    修正点：这里的列名必须匹配数据库 state_polygons/kreis_polygons 表里的实际列名。
    根据之前的 Python 脚本，列名应该是 'id' 和 'name'。
    """
    table_name = "state_polygons" if level == "state" else "kreis_polygons"

    # ❌ 错误写法 (旧的):
    # id_column = "state" if level == "state" else "kreis_code"
    # name_column = "state" if level == "state" else "kreis_name"

    # ✅ 正确写法 (新的):
    # 既然 ogr2ogr 是根据 split 脚本导入的，列名统一是 id 和 name
    id_column = "id"
    name_column = "name"

    # SQL 查询
    sql = text(f"""
        SELECT json_build_object(
            'type', 'FeatureCollection',
            'features', json_agg(
                json_build_object(
                    'type', 'Feature',
                    'geometry', ST_AsGeoJSON(wkb_geometry)::json,
                    'properties', json_build_object(
                        'id', {id_column}, 
                        'name', {name_column}
                    )
                )
            )
        )
        FROM {table_name};
    """)

    with SessionLocal() as session:
        try:
            result = session.execute(sql).scalar()
            if result is None:
                return {"type": "FeatureCollection", "features": []}
            return result
        except Exception as e:
            print(f"Database Error: {e}")
            raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")


# === 接口 B: 获取统计数据 (CSV 表) ===
@app.get("/api/stats/{level}")
def get_crime_stats(level: str):
    # 这里不需要改，因为统计表(crime_stats_...)的列名是对的
    if level == "state":
        table_name = "crime_stats_state"
        id_column = "state"
    elif level == "kreis":
        table_name = "crime_stats_kreis"
        id_column = "kreis_code"
    else:
        raise HTTPException(status_code=400, detail="Invalid level")

    sql = text(f"SELECT * FROM {table_name}")

    with SessionLocal() as session:
        try:
            results = session.execute(sql).mappings().all()
            response_data = {}
            for row in results:
                row_dict = dict(row)
                key = row_dict[id_column]
                response_data[key] = row_dict
            return response_data
        except Exception as e:
            print(f"Stats Error: {e}")
            return {}