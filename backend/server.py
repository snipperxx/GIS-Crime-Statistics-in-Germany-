from fastapi import FastAPI, HTTPException, Query
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker
from typing import List, Optional, Literal
from pydantic import BaseModel

from settings import settings

app = FastAPI()

engine = create_engine(settings.database_url)
SessionLocal = sessionmaker(bind=engine)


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
@app.get("/api/map-data")
def get_map_data(
        level: str = Query(..., description="state or kreis"),
        mode: str = Query("single", description="single or compare"),
        year1: int = Query(..., description="Target year"),
        year2: Optional[int] = Query(None, description="Base year"),
        crime: str = Query("------", description="Crime code"),
        # 🔥 新增 metric 参数
        metric: str = Query("cases_per_100k", description="Target metric column")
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

    # 2. 确定数值列 (SQL 表达式)
    # 注意：suspects_non_german 在数据库里通常是整数(人数)，我们需要实时算出比例
    if metric == "cases_per_100k":
        val_expr = "cases_per_100k"
    elif metric == "clearance_rate":
        val_expr = "clearance_rate"
    elif metric == "suspects_male_share":
        val_expr = "suspects_male_share"
    elif metric == "gun_share":
        val_expr = "gun_share"
    elif metric == "non_german_share":
        # 数据库存的是人数，实时计算百分比: (non_german / total) * 100
        val_expr = "CASE WHEN suspects_total > 0 THEN (CAST(suspects_non_german AS FLOAT) / suspects_total) * 100 ELSE 0 END"
    else:
        val_expr = "cases_per_100k"  # fallback

    # 3. 构建 SQL
    # 我们依然返回 cases_total 和 clearance_rate 供 Tooltip 展示上下文
    if mode == "single":
        sql = text(f"""
            SELECT 
                {id_col} as id, 
                COALESCE({val_expr}, 0) as value,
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

        # 对比模式：计算选定 Metric 的差值
        # 注意：这里我们用 COALESCE 确保不做减法时不出错
        # 这里的 val_expr 会被直接替换进 SQL，如果是复杂表达式(如 CASE WHEN)也适用
        sql = text(f"""
            SELECT 
                t1.{id_col} as id,
                (COALESCE(t1_val.v, 0) - COALESCE(t2_val.v, 0)) as value,
                t1_val.v as value_current,
                t2_val.v as value_prev,
                t1.cases_total as cases_total,
                t1.clearance_rate as clearance_rate
            FROM {table_name} t1
            LEFT JOIN {table_name} t2 
                ON t1.{id_col} = t2.{id_col} 
                AND t2.year = :year2 
                AND t2.crime_code = :crime
            -- 使用 LATERAL 或 子查询 或者直接重复表达式来获取 computed columns
            -- 为了简单兼容 SQLite/Postgres，直接在 SELECT 里写 (或者重复定义)
            -- 但为了代码整洁，我们使用 CROSS JOIN LATERAL (Postgres) 或直接写表达式
            -- 这里为了最强兼容性，我们在 JOIN 前先定义表达式比较麻烦，直接在 SELECT 里重复写一遍表达式
            CROSS JOIN LATERAL (SELECT {val_expr} as v FROM {table_name} x WHERE x.year = t1.year AND x.{id_col} = t1.{id_col} AND x.crime_code = t1.crime_code) t1_val
            CROSS JOIN LATERAL (SELECT {val_expr} as v FROM {table_name} x WHERE x.year = t2.year AND x.{id_col} = t2.{id_col} AND x.crime_code = t2.crime_code) t2_val

            WHERE t1.year = :year1 
              AND t1.crime_code = :crime
        """)

        # 上面的 Cross Join 写法在简单的 WHERE 过滤下可能有点繁琐，
        # 我们用一种更简单粗暴的方式：直接把 val_expr 字符串替换进去 (注意 t1. 和 t2. 前缀)

        # 重新构建 Compare SQL (更稳健的写法)
        # 我们需要把 val_expr 里的字段加上前缀 (t1. 或 t2.)
        # 简单处理：假设 val_expr 里的字段都是纯字段名，我们手动加前缀
        # 针对 non_german_share 这种复杂表达式，简单替换可能出错。
        # 既然是 Postgres，我们可以用 CTE 或者子查询。

        def add_prefix(expr, prefix):
            # 简单的字符串替换，给字段加前缀
            cols = ["cases_per_100k", "clearance_rate", "suspects_male_share", "gun_share", "suspects_total",
                    "suspects_non_german"]
            res = expr
            for c in cols:
                res = res.replace(c, f"{prefix}.{c}")
            return res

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

    with SessionLocal() as session:
        try:
            result = session.execute(sql, params).mappings().all()
            return result
        except Exception as e:
            print(f"Map Data Error: {e}")
            raise HTTPException(status_code=500, detail=str(e))