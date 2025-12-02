import pandas as pd

xls_path = "Bund.xlsx" 

df = pd.read_excel(
    xls_path,
    sheet_name="Tab01",     
    header=3
)

df = df[df["Bundesland"].notna()].copy()

# the first row is the number
df = df[1:]

rename_map = {
    "Schlüssel": "crime_code",
    "Straftat": "crime_label",
    "Bundesland": "state",

    "Anzahl erfasste Fälle": "cases_total",
    "%-Anteil an allen Fällen": "share_all_cases",

    "erfasste Fälle davon:\nVersuche": "attempt_cases",
    "Unnamed: 6": "attempt_share",

    "Tatortverteilung": "cases_le_20k",
    "Unnamed: 8": "cases_20k_100k",
    "Unnamed: 9": "cases_100k_500k",
    "Unnamed: 10": "cases_ge_500k",
    "Unnamed: 11": "cases_unknown_size",

    "mit Schusswaffe": "gun_threatened",
    "Unnamed: 13": "gun_shot",

    "Aufklärung": "cleared_cases",
    "Unnamed: 15": "clearance_rate",

    "Tatverdächtige": "suspects_total",
    "Unnamed: 17": "suspects_male",
    "Unnamed: 18": "suspects_female",

    "Nichtdeutsche Tatverdächtige": "suspects_non_german",
    "Unnamed: 20": "suspects_non_german_share",
}

df = df.rename(columns=rename_map)

# current dataset is 2024
df["year"] = 2024

share_cols = ["share_all_cases", "attempt_share",
              "clearance_rate", "suspects_non_german_share"]
df[share_cols] = df[share_cols].apply(pd.to_numeric, errors="coerce").round(1)
# Align with original dataset
int_cols = [
    "cases_total",
    "attempt_cases",
    "cases_le_20k",
    "cases_20k_100k",
    "cases_100k_500k",
    "cases_ge_500k",
    "cases_unknown_size",
    "gun_threatened",
    "gun_shot",
    "cleared_cases",
    "suspects_total",
    "suspects_male",
    "suspects_female",
    "suspects_non_german",
]

for c in int_cols:
    df[c] = pd.to_numeric(df[c], errors="coerce").astype("int64")

df = df[df["state"] != "Bundesrepublik Deutschland"].copy()

# make good sequence.
cols = [
    "year",
    "state",
    "crime_code",
    "crime_label",
    "cases_total",
    "share_all_cases",
    "attempt_cases",
    "attempt_share",
    "cases_le_20k",
    "cases_20k_100k",
    "cases_100k_500k",
    "cases_ge_500k",
    "cases_unknown_size",
    "gun_threatened",
    "gun_shot",
    "cleared_cases",
    "clearance_rate",
    "suspects_total",
    "suspects_male",
    "suspects_female",
    "suspects_non_german",
    "suspects_non_german_share",
]

df = df[cols]

df.to_csv("pks_state_full_2024.csv", index=False)
print(df.head(), len(df))