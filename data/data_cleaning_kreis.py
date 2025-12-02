import pandas as pd

xls_path = "Kreis.xlsx"

# ignore first 4 rows - only.explanations
df = pd.read_excel(xls_path, sheet_name="T01_Kreise", header=4, dtype={"Gemeinde-schlüssel": "str"})

df = df[df["Gemeinde-schlüssel"].notna()].copy()

# the second row is the column number
df = df[1:]

rename_map = {
    "Schlüssel": "crime_code",
    "Straftat": "crime_label",
    "Gemeinde-schlüssel": "kreis_code",
    "Stadt-/Landkreis": "kreis_name",
    "Kreisart": "kreis_type",
    "Anzahl erfasste Fälle": "cases_total",
    "HZ nach Zensus 2022": "hz_per_100k",
    "erfasste Fälle davon: Versuche": "attempt_cases",
    "Unnamed: 8": "attempt_share",
    "mit Schusswaffe": "gun_threatened",
    "Unnamed: 10": "gun_shot",
    "Aufklärung": "cleared_cases",
    "Unnamed: 12": "clearance_rate",
    "Tatverdächtige": "suspects_total",
    "Unnamed: 14": "suspects_male",
    "Unnamed: 15": "suspects_female",
    "Nichtdeutsche Tatverdächtige": "suspects_non_german",
    "Unnamed: 17": "suspects_non_german_share",
}
# df["Gemeinde-schlüssel"] = df["Gemeinde-schlüssel"].astype("str")
df = df.rename(columns=rename_map)

# Current dataset is 2024
df["year"] = 2024


# columns
numeric_cols = ["suspects_non_german_share", "attempt_share","clearance_rate"]
df[numeric_cols] = df[numeric_cols].apply(pd.to_numeric, errors="coerce").round(1)
# Convert to numeric to avoid original column data maybe interpreted as string.
int_cols = [
    "hz_per_100k",
    "cases_total",
    "attempt_cases",
    "gun_threatened",
    "gun_shot",
    "cleared_cases",
    "suspects_total",
    "suspects_male",
    "suspects_female",
    "suspects_non_german",
]

for c in int_cols:
    df[c] = (
        pd.to_numeric(df[c], errors="coerce")                        
          .astype("int64")                    
    )
cols = [
    "year", "crime_code", "crime_label", "kreis_code", "kreis_name", "kreis_type",
    "hz_per_100k", "cases_total", "attempt_cases", "attempt_share",
    "gun_threatened", "gun_shot", "cleared_cases", "clearance_rate",
    "suspects_total", "suspects_male", "suspects_female", "suspects_non_german", "suspects_non_german_share"
]
df = df[cols]
df.to_csv("pks_kreis_full_2024.csv", index=False)
print(df.head(), len(df))