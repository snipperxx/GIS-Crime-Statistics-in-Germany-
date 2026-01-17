from fastapi import FastAPI, HTTPException, Query
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker
from typing import List, Optional, Literal
from pydantic import BaseModel

# 引入配置
from settings import settings

app = FastAPI()

# 数据库连接
engine = create_engine(settings.database_url)
SessionLocal = sessionmaker(bind=engine)


@app.get("/health")
def health():
    return {"status": "ok"}


# === 接口 1: 获取多边形 (修复版 GeoJSON) ===
@app.get("/api/geo/{level}")
def get_geometry(level: str):
    if level == "state":
        table_name = "state_polygons"
        id_col = "id"
    elif level == "kreis":
        table_name = "kreis_polygons"
        id_col = "id"
    else:
        raise HTTPException(status_code=400, detail="Invalid level")

    # 修复：不使用 json_build_feature，改用标准 json_build_object
    sql = text(f"""
        SELECT json_build_object(
            'type', 'FeatureCollection',
            'features', COALESCE(json_agg(
                json_build_object(
                    'type', 'Feature',
                    'geometry', ST_AsGeoJSON(wkb_geometry)::json,
                    'properties', json_build_object(
                        'id', {id_col},
                        'name', name
                    )
                )
            ), '[]'::json)
        )
        FROM {table_name};
    """)

    with SessionLocal() as session:
        try:
            result = session.execute(sql).scalar()
            return result
        except Exception as e:
            print(f"Geo Error: {e}")
            raise HTTPException(status_code=500, detail=str(e))


# === 接口 2: 获取犯罪类型 (下拉菜单) ===
@app.get("/api/crimes")
def get_crime_types():
    # 修复：确保列名与 CSV/数据库一致
    sql = text("""
        SELECT DISTINCT crime_code, crime_label_de 
        FROM crime_stats_state 
        ORDER BY crime_code ASC
    """)

    with SessionLocal() as session:
        try:
            rows = session.execute(sql).fetchall()
            results = []
            total_row = None

            for row in rows:
                item = {"crime_code": row.crime_code, "crime_label_de": row.crime_label_de}
                if row.crime_code == '------':
                    total_row = item
                else:
                    results.append(item)

            if total_row:
                results.insert(0, total_row)
            return results
        except Exception as e:
            print(f"Crime Types Error: {e}")
            return []

# 保留Get版本，防止有问题
# === 接口 3: 万能地图数据接口 ===
@app.get("/api/map-data")
def get_map_data(
        level: str = Query(..., description="state or kreis"),
        mode: str = Query("single", description="single or compare"),
        year1: int = Query(..., description="Target year"),
        year2: Optional[int] = Query(None, description="Base year"),
        crime: str = Query("------", description="Crime code")
):
    # 1. 确定表名
    if level == "state":
        table_name = "crime_stats_state"
        id_col = "state_code"  # State CSV 应该有这个
    elif level == "kreis":
        table_name = "crime_stats_kreis"
        id_col = "kreis_code"  # Kreis CSV 应该有这个
    else:
        raise HTTPException(status_code=400, detail="Invalid level")

    # 2. 确定数值列 (修复：使用 cases_per_100k)
    val_col = "cases_per_100k"

    # 3. 构建 SQL
    if mode == "single":
        sql = text(f"""
            SELECT 
                {id_col} as id, 
                COALESCE({val_col}, 0) as value,
                cases_total,
                clearance_rate
            FROM {table_name}
            WHERE year = :year AND crime_code = :crime
        """)
        params = {"year": year1, "crime": crime}

    elif mode == "compare":
        if year2 is None:
            raise HTTPException(status_code=400, detail="year2 required")

        sql = text(f"""
            SELECT 
                t1.{id_col} as id,
                (COALESCE(t1.{val_col}, 0) - COALESCE(t2.{val_col}, 0)) as value,
                t1.{val_col} as value_current,
                t2.{val_col} as value_prev,
                t1.cases_total as cases_total
            FROM {table_name} t1
            LEFT JOIN {table_name} t2 
                ON t1.{id_col} = t2.{id_col} 
                AND t2.year = :year2 
                AND t2.crime_code = :crime
            WHERE t1.year = :year1 
              AND t1.crime_code = :crime
        """)
        params = {"year1": year1, "year2": year2, "crime": crime}
    else:
        raise HTTPException(status_code=400, detail="Invalid mode")

    with SessionLocal() as session:
        try:
            result = session.execute(sql, params).mappings().all()
            return result
        except Exception as e:
            print(f"Map Data Error: {e}")
            raise HTTPException(status_code=500, detail=str(e))
        
class MapDataRequest(BaseModel):
    level: Literal["state", "kreis"]
    mode: Literal["single", "compare"] = "single"
    year1: int
    year2: Optional[int] = None
    crime: str = "------"      
@app.post("/api/map-data")
def get_map_data(body: MapDataRequest):
    level = body.level
    mode = body.mode
    year1 = body.year1
    year2 = body.year2
    crime = body.crime

    # 1. 确定表名
    if level == "state":
        table_name = "crime_stats_state"
        id_col = "state_code"
    elif level == "kreis":
        table_name = "crime_stats_kreis"
        id_col = "kreis_code"
    else:
        raise HTTPException(status_code=400, detail="Invalid level")

    # 2. 数值列
    val_col = "cases_per_100k"

    # 3. 构建 SQL
    if mode == "single":
        sql = text(f"""
            SELECT 
                {id_col} as id, 
                COALESCE({val_col}, 0) as value,
                cases_total,
                clearance_rate
            FROM {table_name}
            WHERE year = :year1 AND crime_code = :crime
        """)
        params = {"year1": year1, "crime": crime}

    elif mode == "compare":
        if year2 is None:
            raise HTTPException(status_code=400, detail="year2 required")

        sql = text(f"""
            SELECT 
                t1.{id_col} as id,
                (COALESCE(t1.{val_col}, 0) - COALESCE(t2.{val_col}, 0)) as value,
                t1.{val_col} as value_current,
                t2.{val_col} as value_prev,
                t1.cases_total as cases_total
            FROM {table_name} t1
            LEFT JOIN {table_name} t2 
                ON t1.{id_col} = t2.{id_col} 
                AND t2.year = :year2 
                AND t2.crime_code = :crime
            WHERE t1.year = :year1 
              AND t1.crime_code = :crime
        """)
        params = {"year1": year1, "year2": year2, "crime": crime}
    else:
        raise HTTPException(status_code=400, detail="Invalid mode")

    with SessionLocal() as session:
        try:
            result = session.execute(sql, params).mappings().all()
            return result
        except Exception as e:
            print(f"Map Data Error: {e}")
            raise HTTPException(status_code=500, detail=str(e))