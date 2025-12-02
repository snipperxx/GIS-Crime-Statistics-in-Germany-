import { useQuery } from "@tanstack/react-query";

import axios from "axios";
import {
  CircleMarker,
  MapContainer,
  Marker,
  Popup,
  TileLayer,
  GeoJSON
} from "react-leaflet";
import { useState } from "react";
import CarSharingPoint from "./CarSharingPoint.ts";
import { universityOfKonstanzCoordinates } from "./constants.ts";
import "leaflet/dist/leaflet.css";
import { AggregationLevel, KreisCrimeCollection, MetricConfigByLevel, MetricKey, StateCrimeCollection } from "./types.ts";
import ControlPanel from "./ControlPanel.tsx";


const fetchSharingPoints = async () => {
  const { data: sharingPoints } = await axios.get("/api/car-sharing/points");

  return sharingPoints;
};

const CarSharingPointMarker = ({
  carSharingPoint,
}: {
  carSharingPoint: CarSharingPoint;
}) => {
  return (
    <Marker position={[carSharingPoint.latitude, carSharingPoint.longitude]}>
      <Popup>
        <div className="flex flex-col">
          <h6 className="font-bold text-lg leading-none">
            {carSharingPoint.name}
          </h6>
          <span className="mt-0.5 font-light text-slate-400 italic text-xs">
            {carSharingPoint.latitude.toFixed(5)},{" "}
            {carSharingPoint.longitude.toFixed(5)}
          </span>
          <div className="flex flex-col">
            <span className="mt-1 font-bold text-lg">
              🚘 {carSharingPoint.capacity}
            </span>
            <div className="mt-3 flex flex-col">
              <span>
                📍 {carSharingPoint.address.street}{" "}
                {carSharingPoint.address.number}
              </span>
              <span>🏢 {carSharingPoint.provider}</span>
            </div>
          </div>
          {carSharingPoint.picture && (
            <img
              alt={`A car sharing point in Konstanz called ${carSharingPoint.name}`}
              className="mt-3"
              src={carSharingPoint.picture}
            />
          )}
        </div>
      </Popup>
    </Marker>
  );
};
const METRICS: MetricConfigByLevel = {
  state: [
    { key: "cases", label: "Total cases", property: "cases_total" },
    { key: "clearance", label: "Clearance rate (%)", property: "clearance_rate", suffix: "%" },
    { key: "gunThreat",  label: "Gun-related threat", property: "gun_threatened" },
     { key: "hz_per_100k",  label: "Crime rate(per 100k)", property: "hz_per_100k" },
  ],
  kreis: [
    { key: "cases", label: "Total cases", property: "cases_total" },
    { key: "clearance", label: "Clearance rate (%)", property: "clearance_rate", suffix: "%" },
    { key: "gunThreat",  label: "Gun-related threat", property: "gun_threatened" },
    { key: "hz_per_100k",  label: "Crime rate(per 100k)", property: "hz_per_100k" },
    
  ],
};

// Get State geojson
// For Mockup we don't use the backend now!
const fetchStateGeoJson = async () => {
  const { data: stateGeoJson } = await axios.get("/data/state_2024_totals.geojson");
  return stateGeoJson;
};

const fetschKreisGeoJson = async () => {
  const { data: kreisGeoJson } = await axios.get("/data/kreis_2024_totals.geojson");
  return kreisGeoJson;
};
// console.warn("GeoJson Data(by State):", await fetchStateGeoJson())
// console.warn("GeoJson Data(by Kreis):", await fetschKreisGeoJson())
// Center of Germany
const mapCenter: [number, number] = [51.1657, 10.4515];
// More crime cases, more deepen colors.
function getColor(
  rawValue: number | undefined | null,
  level: AggregationLevel,
  metricKey: MetricKey,
) {
  if (rawValue == null || Number.isNaN(rawValue)) {
    return LIGHT;
  }
  const d = rawValue;

  const fn = COLOR_SCALES[level]?.[metricKey];
  if (fn) {
    return fn(d);
  }

  // 如果没配到，就用默认的区间逻辑兜底
  return DEFAULT_SCALE(d);
}
const Map = () => {
  const [level, setLevel] = useState<AggregationLevel>("state");
  const [metricKey, setMetricKey] = useState<MetricKey>("cases");

  // State GeoJson
  const {
    data: stateData,
    error: stateError,
    isError: isserror,
    isPending: isStateLoading,
  } = useQuery<StateCrimeCollection>({
    // For cache
    queryKey: ["crime", "state", 2024],
    queryFn: fetchStateGeoJson
  });
  // Kreis GeoJson
  const {
    data: kreisData,
    error: kreisError,
    isError: iskerror,
    isPending: isKreisLoading  
  } = useQuery<KreisCrimeCollection>({
     queryKey: ["crime", "kreis", 2024],
    queryFn: fetschKreisGeoJson,
  });
  // console.log(kreisData.features.filter(v => v.properties.kreis_name == "Hamburg"))
  const loading = isStateLoading || isKreisLoading;
  // Current level for current geojson
  const currentMetric = METRICS[level];
  // If not exist,than use default
  const activeMetric = currentMetric.find(m => m.key == metricKey) ?? currentMetric[0];
  if (!currentMetric.some((m) => m.key === metricKey)) {
    setMetricKey(currentMetric[0].key);
  }
  // polygon styles.
  const styleFn = (feature: any) => {
    const props = feature.properties || {};
    const value = Number(props[activeMetric.property]);

    return {
      weight: 0.7,
      opacity: 1,
      color: "#555",
      fillOpacity: 0.7,
      fillColor: getColor(value, level, activeMetric.key),
    }
  };
  const onEachFeature = (feature: any, layer: L.Layer) => {
    const p = feature.properties || {};
    const name = level == "state" ? p.state: p.kreis_name || p.kreis_geom_name || "Unknown";
    const lines: string[] = [];
    lines.push(`<b>${name}</b>`);

    if (p.cases_total != null) {
      lines.push(
        `Total cases: ${p.cases_total.toLocaleString?.() ?? p.cases_total}`,
      );
    }

    if (p.hz_per_100k != null) {
      lines.push(`Cases per 100k: ${p.hz_per_100k}`);
    }
    if (p.clearance_rate != null) {
      lines.push(`Clearance rate: ${p.clearance_rate}%`);
    }
    // if (p.suspects_non_german_share != null) {
    //   lines.push(
    //     `Non-German suspects: ${p.suspects_non_german_share}%`,
    //   );
    // }
    if (p.gun_threatened != null) {
      lines.push(`Gun-related offences (threat): ${p.gun_threatened}`);
    }
    (layer as any).bindPopup(lines.join("<br/>"));
  };
    return (
      <div className="flex w-screen h-screen">
        <MapContainer
          center={mapCenter}
          className="w-screen h-screen"
          zoom={6}
          
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {level === "state" && stateData && (
              <GeoJSON
                key="state-layer"
                data={stateData as any}
                style={styleFn as any}
                onEachFeature={onEachFeature}
              />
            )}

            {/* Kreis 图层 */}
            {level === "kreis" && kreisData && (
              <GeoJSON
                key="kreis-layer"
                data={kreisData as any}
                style={styleFn as any}
                onEachFeature={onEachFeature}
              />
            )}
          {/* <CircleMarker
            center={universityOfKonstanzCoordinates}
            pathOptions={{ fillColor: "red", fillOpacity: 1, stroke: false }}
            radius={5}
          />
          {!isPending &&
            carSharingPoints &&
            carSharingPoints.map((carSharingPoint, index) => (
              <CarSharingPointMarker
                carSharingPoint={carSharingPoint}
                key={index}
              />
            ))} */}
            <ControlPanel
              level={level}
              metricKey={metricKey}
              metrics={currentMetric}
              onLevelChange={setLevel}
              onMetricChange={setMetricKey}
              loading={loading}       // 你可以用 isStateLoading || isKreisLoading
              hasError={!!(stateError || kreisError)}
            />
        </MapContainer>
      </div>
    
  );
};


// const Map = () => {
//   const {
//     data: carSharingPoints,
//     error,
//     isError,
//     isPending,
//   } = useQuery<CarSharingPoint[]>({
//     queryKey: ["sharing-points"],
//     queryFn: fetchSharingPoints,
//   });

//   if (isError) {
//     console.log(
//       `An error occurred, while fetch the car sharing points: ${error}`,
//     );
//   }

  // return (
  //   <MapContainer
  //     center={universityOfKonstanzCoordinates}
  //     className="w-screen h-screen"
  //     zoom={13}
  //   >
  //     <TileLayer
  //       attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  //       url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
  //     />
  //     <CircleMarker
  //       center={universityOfKonstanzCoordinates}
  //       pathOptions={{ fillColor: "red", fillOpacity: 1, stroke: false }}
  //       radius={5}
  //     />
  //     {!isPending &&
  //       carSharingPoints &&
  //       carSharingPoints.map((carSharingPoint, index) => (
  //         <CarSharingPointMarker
  //           carSharingPoint={carSharingPoint}
  //           key={index}
  //         />
  //       ))}
  //   </MapContainer>
  // );
// };

type ColorScaleFn = (d: number) => string;

type ColorScaleMap = Record<
  AggregationLevel,
  Partial<Record<MetricKey, ColorScaleFn>>
>;

// General color
const LIGHT = "#FFEDA0";

const DEFAULT_SCALE: ColorScaleFn = (d) => {
  if (d <= 0) return LIGHT;
  if (d <= 3000) return "#FED976";
  if (d <= 6000) return "#FEB24C";
  if (d <= 9000) return "#FD8D3C";
  if (d <= 12000) return "#FC4E2A";
  if (d <= 15000) return "#E31A1C";
  return "#800026";
};

const COLOR_SCALES: ColorScaleMap = {
  state: {
    // Bundesland: total cases 
    cases: (d) => {
      if (d <= 0) return LIGHT;
      if (d <= 100_000) return "#FED976";
      if (d <= 200_000) return "#FEB24C";
      if (d <= 300_000) return "#FD8D3C";
      if (d <= 400_000) return "#FC4E2A";
      if (d <= 600_000) return "#E31A1C";
      if (d <= 800_000) return "#BD0026";
      return "#800026";
    },

    // 
    clearance: (d) => {
      if (d <= 30) return "#D0543E";
      if (d <= 45) return "#B96443";
      if (d <= 50) return "#A17347";
      if (d <= 60) return "#8A834C";
      if (d <= 70) return "#729250";
      if (d <= 80) return "#5BA255";
      if (d <= 90) return "#43B159";
      return "#800026";
    },
    


    gunThreat: (d) => {
      if (d <= 0) return LIGHT;
      if (d <= 200) return "#FED976";
      if (d <= 500) return "#FEB24C";
      if (d <= 1_000) return "#FD8D3C";
      if (d <= 1_500) return "#FC4E2A";
      if (d <= 2_000) return "#E31A1C";
      if (d <= 3_000) return "#BD0026";
      return "#800026";
    },
  },

  kreis: {
    // Kreis: total cases, usually thousands
    cases: (d) => {
      if (d <= 0) return LIGHT;
      if (d <= 2_000) return "#FED976";
      if (d <= 5_000) return "#FEB24C";
      if (d <= 10_000) return "#FD8D3C";
      if (d <= 15_000) return "#FC4E2A";
      if (d <= 20_000) return "#E31A1C";
      if (d <= 30_000) return "#BD0026";
      return "#800026";
    },


    clearance: (d) => {
      if (d <= 30) return "#D0543E";
      if (d <= 45) return "#B96443";
      if (d <= 50) return "#A17347";
      if (d <= 60) return "#8A834C";
      if (d <= 70) return "#729250";
      if (d <= 80) return "#5BA255";
      if (d <= 90) return "#43B159";
      return "#800026";
    },

    gunThreat: (d) => {
      // console.log("d", d);
      if (d <= 0) return LIGHT;
      if (d <= 2) return "#FED976";
      if (d <= 5) return "#FEB24C";
      if (d <= 8) return "#FD8D3C";
      if (d <= 10) return "#FC4E2A";
      if (d <= 15) return "#E31A1C";
      if (d <= 20) return "#BD0026";
      return "#800026";
      
    },
  },
};


export default Map;
