from fastapi import FastAPI, HTTPException, Query
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker
from typing import List, Optional, Literal
from pydantic import BaseModel

from settings import settings

app = FastAPI()

engine = create_engine(settings.database_url)
SessionLocal = sessionmaker(bind=engine)
print(settings)


@app.get("/health")
def health():
    return {"status": "ok"}


# === 接口 1: 获取多边形 ===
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


# === 接口 2: 获取犯罪类型 ===
@app.get("/api/crimes")
def get_crime_types():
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


# === 接口 3: 万能地图数据接口 (已升级) ===
# 啥都没升级啊...

# === Helpers: metric -> SQL expression ===
# Keep GET/POST behavior consistent.
METRIC_COLS = [
    "cases_per_100k",
    "clearance_rate",
    "suspects_male_share",
    "gun_share",
    "suspects_total",
    "suspects_non_german",
]


def metric_to_val_expr(metric: str) -> str:
    """Return a SQL expression (string) for the requested metric."""
    if metric == "cases_per_100k":
        return "cases_per_100k"
    if metric == "clearance_rate":
        return "clearance_rate"
    if metric == "suspects_male_share":
        return "suspects_male_share"
    if metric == "gun_share":
        return "gun_share"
    if metric == "non_german_share":
        return (
            "CASE WHEN suspects_total > 0 "
            "THEN (CAST(suspects_non_german AS FLOAT) / suspects_total) * 100 "
            "ELSE 0 END"
        )
    return "cases_per_100k"  # fallback


def add_prefix(expr: str, prefix: str) -> str:
    """Add table prefix to known column tokens used inside expr."""
    res = expr
    for c in METRIC_COLS:
        res = res.replace(c, f"{prefix}.{c}")
    return res

@app.get("/api/map-data")
def get_map_data(
        level: str = Query(..., description="state or kreis"),
        mode: str = Query("single", description="single or compare"),
        year1: int = Query(..., description="Target year"),
        year2: Optional[int] = Query(None, description="Base year"),
        crime: str = Query("------", description="Crime code"),
        metric: str = Query("cases_per_100k", description="Target metric column"),
):
    # 1. 确定表名
    if level == "state":
        table_name = "crime_stats_state"
        id_col = "state_code"
    elif level == "kreis":
        table_name = "crime_stats_kreis"
        id_col = "kreis_code"
    else:
        raise HTTPException(status_code=400, detail="Invalid level")

    # 2. metric -> SQL expression
    val_expr = metric_to_val_expr(metric)

    # 3. 构建 SQL
    if mode == "single":
        sql = text(f"""
            SELECT
                {id_col} as id,
                COALESCE({val_expr}, 0) as value,
                cases_total,
                clearance_rate
            FROM {table_name}
            WHERE year = :year1 AND crime_code = :crime
        """)
        params = {"year1": year1, "crime": crime}

    elif mode == "compare":
        if year2 is None:
            raise HTTPException(status_code=400, detail="year2 required")

        v1 = add_prefix(val_expr, "t1")
        v2 = add_prefix(val_expr, "t2")

        sql = text(f"""
            SELECT
                t1.{id_col} as id,
                (COALESCE({v1}, 0) - COALESCE({v2}, 0)) as value,
                {v1} as value_current,
                {v2} as value_prev,
                t1.cases_total,
                t1.clearance_rate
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
    metric: str = "cases_per_100k"


@app.post("/api/map-data")
def post_map_data(body: MapDataRequest):
    level = body.level
    mode = body.mode
    year1 = body.year1
    year2 = body.year2
    crime = body.crime
    metric = body.metric

    # 1. 确定表名
    if level == "state":
        table_name = "crime_stats_state"
        id_col = "state_code"
    elif level == "kreis":
        table_name = "crime_stats_kreis"
        id_col = "kreis_code"
    else:
        raise HTTPException(status_code=400, detail="Invalid level")

    # 2. metric -> SQL expression
    val_expr = metric_to_val_expr(metric)
    print("FUCKED")
    print(val_expr)
    print(table_name)
    print(id_col)
    # 3. 构建 SQL
    if mode == "single":
        sql = text(f"""
            SELECT
                {id_col} as id,
                COALESCE({val_expr}, 0) as value,
                cases_total,
                clearance_rate
            FROM {table_name}
            WHERE year = :year1 AND crime_code = :crime
        """)
        params = {"year1": year1, "crime": crime}

    elif mode == "compare":
        if year2 is None:
            raise HTTPException(status_code=400, detail="year2 required")

        v1 = add_prefix(val_expr, "t1")
        v2 = add_prefix(val_expr, "t2")

        sql = text(f"""
            SELECT
                t1.{id_col} as id,
                (COALESCE({v1}, 0) - COALESCE({v2}, 0)) as value,
                {v1} as value_current,
                {v2} as value_prev,
                t1.cases_total,
                t1.clearance_rate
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