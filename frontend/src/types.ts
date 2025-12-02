// GeoJSON Feature
// We have two different accuracy - by state / by county
export interface CrimeFeature<P>{
    type: "Feature";
    geometry: {
        type: "Polygon" | "MultiPolygon";
        corrdinates: any;
    };
    properties: P;
}

export interface CrimeFeatureCollection<P>{
    type: "FeatureCollection";
    features: CrimeFeature<P>[];
}

// By state
export interface StateCrimeProps {
    year: number;
    state: string;
    crime_code: string;
    crime_label: string;
    cases_total: number;
    share_all_cases: number;
    attempt_cases: number;
    attempt_share: number;

    cases_le_20k: number;
    cases_20k_100k: number;
    cases_100k_500k: number;
    cases_ge_500k: number;
    cases_unknown_size: number;

    gun_threatened: number;
    gun_shot: number;

    cleared_cases: number;
    clearance_rate: number; // %

    suspects_total: number;
    suspects_male: number;
    suspects_female: number;

    suspects_non_german: number;
    suspects_non_german_share: number; // %

}

// By Kreis / County
export interface KreisCrimeProps {
  year: number;
  crime_code: string;
  crime_label: string;

  kreis_code: string;
  kreis_name: string;
  kreis_type: string;

  hz_per_100k: number;
  cases_total: number;
  attempt_cases: number;
  attempt_share: number; // %

  gun_threatened: number;
  gun_shot: number;

  cleared_cases: number;
  clearance_rate: number; // %

  suspects_total: number;
  suspects_male: number;
  suspects_female: number;

  suspects_non_german: number;
  suspects_non_german_share: number; // %

}

export type StateCrimeFeature = CrimeFeature<StateCrimeProps>;
export type StateCrimeCollection = CrimeFeatureCollection<StateCrimeProps>;
export type KreisCrimeFeature = CrimeFeature<KreisCrimeProps>;
export type KreisCrimeCollection = CrimeFeatureCollection<KreisCrimeProps>;
// Now we only have two types of data
export type AggregationLevel = "state" | "kreis";


// For our panel filter

// Now we only cares about these three parameters
export type MetricKey = "cases" | "clearance" | "gunThreat" | "hz_per_100k";

export type MetricConfig = {
  key: MetricKey;
  label: string;
  property: string;
  suffix?: string;
};

export type MetricConfigByLevel = Record<AggregationLevel, MetricConfig[]>;