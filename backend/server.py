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

# === 官方 PKS 犯罪代码英文映射表 (Source: BKA Catalogue 2024) ===
# 针对你 CSV 中的 45 个核心代码进行的精准匹配
CRIME_MAPPING = {
    # === 总计 ===
    "------": "Total Offences (Overall)",  # [cite: 16] (Key 1 in PDF)

    # === 盗窃 (Theft) ===
    "****00": "Theft (Total)",  # [cite: 88] (Total number of thefts)
    "***100": "Theft of Motor Vehicles",  # [cite: 88]
    "***200": "Theft of Mopeds/Motorbikes",  # [cite: 88]
    "***300": "Theft of Bicycles",  # [cite: 91]
    "*26*00": "Shoplifting (Total)",  # [cite: 91]
    "*50*00": "Theft from Motor Vehicles",  # [cite: 91] (Exterior/Interior)
    "*90*00": "Pickpocketing (Total)",  # [cite: 91]
    "3***00": "Simple Theft (Total)",  # [cite: 52] (Without aggravating circumstances)
    "326*00": "Simple Shoplifting",  # [cite: 59]
    "4***00": "Serious Theft (Total)",  # [cite: 63] (Aggravating circumstances)
    "435*00": "Burglary of a Dwelling",  # [cite: 79]
    "436*00": "Daytime Burglary of a Dwelling",  # [cite: 79]

    # === 暴力与人身犯罪 (Violence & Personal) ===
    "000000": "Offences against Life",  # [cite: 16]
    "100000": "Sexual Offences (Total)",  # [cite: 16]
    "111000": "Rape, Sexual Coercion & Assault (Serious)",  # [cite: 16]
    "210000": "Robbery & Extortion",  # [cite: 31]
    "211000": "Robbery of Financial Institutions",  # [cite: 31]
    "212000": "Robbery of Shops/Cash Offices",  # [cite: 31]
    "216000": "Handbag Robbery",  # [cite: 36]
    "217000": "Street Robbery",  # [cite: 36]
    "219000": "Robbery in Residences",  # [cite: 39]
    "222000": "Dangerous & Serious Bodily Harm",  # [cite: 39]
    "224000": "Simple Bodily Harm (Intentional)",  # [cite: 39]
    "892000": "Violent Crime (Aggregate)",  # [cite: 190]
    "892500": "Murder & Manslaughter",  # [cite: 190]

    # === 诈骗与伪造 (Fraud & Forgery) ===
    "510000": "Fraud (Total)",  # [cite: 91]
    "515000": "Fraudulent Obtaining of Services",  # [cite: 95]
    "515001": "Fare Evasion",  # [cite: 95]
    "530000": "Misappropriation",  # [cite: 100]
    "540000": "Document Forgery",  # [cite: 103]

    # === 其他犯罪 (Other) ===
    "621020": "Resistance against Officers",  # [cite: 116] (Matches 621100 range in 2024 PDF)
    "621100": "Resistance/Assault on Officers",  # [cite: 116]
    "621110": "Resistance against Officers",  # [cite: 116]
    "621120": "Assault on Officers",  # [cite: 116]
    "630000": "Accessory/Money Laundering/Receiving Stolen Goods",  # [cite: 116]
    "640000": "Arson & Causing Fire Hazards",  # [cite: 118]
    "674000": "Property Damage (Total)",  # [cite: 132]
    "725000": "Immigration/Asylum Offences",  # [cite: 156]
    "730000": "Narcotic Offences (Total)",  # [cite: 164]
    "890000": "Total Offences (excl. Immigration)",  # [cite: 190]
    "897000": "Cybercrime",  # [cite: 190]
    "899000": "Street Crime",  # [cite: 190]
    "899500": "Graffiti Damage",  # [cite: 190]
    "972500": "Illegal Entry/Residence",  # [cite: 193]
    "980100": "Cybercrime (Strict Definition)"  # (Internal BKA key)
}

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


# === 接口 2: 获取犯罪类型 (Code + 英文 Name) ===
@app.get("/api/crimes")
def get_crime_types():
    # 1. 查出数据库里实际存在的 Distinct Codes
    sql = text("""
        SELECT DISTINCT crime_code 
        FROM crime_stats_state
        UNION
        SELECT DISTINCT crime_code 
        FROM crime_stats_kreis
        ORDER BY crime_code ASC
    """)

    with SessionLocal() as session:
        try:
            rows = session.execute(sql).fetchall()
            unique_codes = [row.crime_code for row in rows]

            results = []
            total_row = None

            for code in unique_codes:
                # 2. 从字典里查英文名，查不到就用 code 本身兜底
                label_en = CRIME_MAPPING.get(code, code)

                # 组合成前端需要的格式
                item = {
                    "crime_code": code,
                    "crime_label": label_en  # 虽然字段名是 _de, 但为了前端不用改, 我们塞入英文
                }

                # 3. 把 Total (------) 置顶
                if code == '------':
                    total_row = item
                else:
                    results.append(item)

            if total_row:
                results.insert(0, total_row)

            print(f"Mapped {len(results)} crime codes to English.")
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
        # Handle cases where column might be a Ratio (<10) instead of Percentage (>10)
        # 1.78 Ratio -> 64% Male. 72.88 Percentage -> 72.88% Male.
        return (
            "CASE "
            "  WHEN suspects_male_share IS NOT NULL AND suspects_male_share > 0 AND suspects_male_share < 5 "
            "    THEN (suspects_male_share / (suspects_male_share + 1.0)) * 100 "
            "  ELSE suspects_male_share "
            "END"
        )
    if metric == "gun_share":
        return "gun_share"
    if metric == "non_german_share":
        # Try suspects_non_german (Count) first, then is_total (Count fallback)
        # Note: CAST(is_total AS INT) might fail if boolean, but we need a fallback.
        # Assuming suspects_non_german is correct 1st choice.
        return (
            "CASE WHEN suspects_total > 0 "
            "THEN (CAST(COALESCE(suspects_non_german, 0) AS FLOAT) / CAST(suspects_total AS FLOAT)) * 100 "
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
    name_select = "state_name as name," if level == "state" else ""

    if mode == "single":
        sql = text(f"""
            SELECT
                {id_col} as id,
                {name_select}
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
        
        name_select_t1 = "t1.state_name as name," if level == "state" else ""

        sql = text(f"""
            SELECT
                t1.{id_col} as id,
                {name_select_t1}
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

def metric_scale_factor(metric: str) -> int:
    """Return the scale factor used to normalize values for the frontend color scale.

    - cases_per_100k: divide by 100000 (per-100k -> per-person fraction)
    - other percentage metrics: divide by 100 (0-100 -> 0-1)
    """
    return 100000 if metric == "cases_per_100k" else 100



@app.post("/api/map-data")
def post_map_data(body: MapDataRequest):
    level = body.level
    mode = body.mode
    year1 = body.year1
    year2 = body.year2
    crime = body.crime
    metric = body.metric
    
    # Debug print
    print(f"POST /api/map-data: level={level}, mode={mode}, year1={year1}, metric={metric}")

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
    # 数值标准化
    scale = metric_scale_factor(metric)
    # 3. 构建 SQL
    # 3. 构建 SQL
    name_select = "state_name as name," if level == "state" else ""
    
    if mode == "single":
        sql = text(f"""
            SELECT
                {id_col} as id,
                {name_select}
                COALESCE({val_expr}, 0) as value,
                (CAST(COALESCE({val_expr}, 0) AS FLOAT) / {scale}) as value_n,
                cases_total,
                cases_per_100k,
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
        
        name_select_t1 = "t1.state_name as name," if level == "state" else ""

        sql = text(f"""
            SELECT
                t1.{id_col} as id,
                {name_select_t1}
                (COALESCE({v1}, 0) - COALESCE({v2}, 0)) as value,
                {v1} as value_current,
                {v2} as value_prev,
                ((CAST(COALESCE({v1}, 0) AS FLOAT) - CAST(COALESCE({v2}, 0) AS FLOAT)) / {scale}) as value_n,
                (CAST(COALESCE({v1}, 0) AS FLOAT) / {scale}) as value_current_n,
                (CAST(COALESCE({v2}, 0) AS FLOAT) / {scale}) as value_prev_n,
                t1.cases_total,
                t1.cases_per_100k,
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


# === API: Get Population Data ===
@app.get("/api/population/{level}")
def get_population(
    level: str,
    year: Optional[int] = Query(None, description="Filter by year (optional)")
):
    """Get population data for states or kreise."""
    if level == "state":
        table_name = "state_population"
        id_col = "state_code"
    elif level == "kreis":
        table_name = "kreis_population"
        id_col = "kreis_code"
    else:
        raise HTTPException(status_code=400, detail="Invalid level. Use 'state' or 'kreis'.")

    if year:
        sql = text(f"""
            SELECT {id_col} as id, year, population
            FROM {table_name}
            WHERE year = :year
            ORDER BY {id_col}
        """)
        params = {"year": year}
    else:
        sql = text(f"""
            SELECT {id_col} as id, year, population
            FROM {table_name}
            ORDER BY {id_col}, year
        """)
        params = {}

    with SessionLocal() as session:
        try:
            result = session.execute(sql, params).mappings().all()
            return result
        except Exception as e:
            print(f"Population Data Error: {e}")
            raise HTTPException(status_code=500, detail=str(e))


# === API: Get GDP Data ===
@app.get("/api/gdp/{level}")
def get_gdp(
    level: str,
    year: Optional[int] = Query(None, description="Filter by year (optional)")
):
    """Get GDP data for states or kreise. Values are in millions of euros."""
    if level == "state":
        table_name = "state_gdp"
        id_col = "state_code"
    elif level == "kreis":
        table_name = "kreis_gdp"
        id_col = "kreis_code"
    else:
        raise HTTPException(status_code=400, detail="Invalid level. Use 'state' or 'kreis'.")

    if year:
        sql = text(f"""
            SELECT {id_col} as id, year, gdp
            FROM {table_name}
            WHERE year = :year
            ORDER BY {id_col}
        """)
        params = {"year": year}
    else:
        sql = text(f"""
            SELECT {id_col} as id, year, gdp
            FROM {table_name}
            ORDER BY {id_col}, year
        """)
        params = {}

    with SessionLocal() as session:
        try:
            result = session.execute(sql, params).mappings().all()
            return result
        except Exception as e:
            print(f"GDP Data Error: {e}")
            raise HTTPException(status_code=500, detail=str(e))


# === API: Get Combined Statistics (Population + GDP + Crime) ===
@app.get("/api/statistics/{level}")
def get_statistics(
    level: str,
    year: int = Query(..., description="Year for statistics"),
    crime: str = Query("------", description="Crime code")
):
    """Get combined statistics including population, GDP, and crime data for a specific year."""
    if level == "state":
        crime_table = "crime_stats_state"
        pop_table = "state_population"
        gdp_table = "state_gdp"
        id_col = "state_code"
    elif level == "kreis":
        crime_table = "crime_stats_kreis"
        pop_table = "kreis_population"
        gdp_table = "kreis_gdp"
        id_col = "kreis_code"
    else:
        raise HTTPException(status_code=400, detail="Invalid level. Use 'state' or 'kreis'.")

    sql = text(f"""
        SELECT 
            c.{id_col} as id,
            COALESCE(p.population, 0) as population,
            COALESCE(g.gdp, 0) as gdp,
            COALESCE(c.cases_total, 0) as cases_total,
            COALESCE(c.cases_per_100k, 0) as cases_per_100k,
            COALESCE(c.clearance_rate, 0) as clearance_rate,
            CASE WHEN p.population > 0 AND g.gdp > 0 
                 THEN (g.gdp * 1000000.0 / p.population) 
                 ELSE 0 END as gdp_per_capita
        FROM {crime_table} c
        LEFT JOIN {pop_table} p ON c.{id_col} = p.{id_col.replace('state_code', 'state_code').replace('kreis_code', 'kreis_code')} AND p.year = :year
        LEFT JOIN {gdp_table} g ON c.{id_col} = g.{id_col.replace('state_code', 'state_code').replace('kreis_code', 'kreis_code')} AND g.year = :year
        WHERE c.year = :year AND c.crime_code = :crime
        ORDER BY c.{id_col}
    """)
    params = {"year": year, "crime": crime}

    with SessionLocal() as session:
        try:
            result = session.execute(sql, params).mappings().all()
            return result
        except Exception as e:
            print(f"Statistics Error: {e}")
            raise HTTPException(status_code=500, detail=str(e))