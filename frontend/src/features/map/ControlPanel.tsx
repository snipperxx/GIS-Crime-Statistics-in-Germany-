import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { AggregationLevel, ViewMode, Option, ControlPanelProps, evalVisible, PanelFilterConfig, PanelFilterComponent, PanelSwitchsConfig, PanelButtonConfig, PanelSelectConfig } from "../../types";
import { setFilterValues } from "./mapSlice";
import clsx from "clsx";
import Select from "../comps/Select";
import { defaultMetrics } from "../utils/constants";
import { selectPaletteRange } from "../utils/utilsSlice";
import SideBySideControl from "./SideBySideControl";
// interface ControlPanelProps {
//   // 状态值
//   level: AggregationLevel;
//   mode: ViewMode;
//   year1: number;
//   year2: number;
//   selectedCrime: string;

//   // 数据源
//   crimeOptions: Option[];
//   isLoading: boolean;

//   // Setter 函数
//   setLevel: (val: AggregationLevel) => void;
//   setMode: (val: ViewMode) => void;
//   setYear1: (val: number) => void;
//   setYear2: (val: number) => void;
//   setSelectedCrime: (val: string) => void;
// }

const ControlPanel = ({ config, onValueChange, values, isLoading }: ControlPanelProps & { isLoading: boolean }) => {
  // Find visible components
  // const available_components = (config?.components ?? []).filter((c: PanelFilterComponent) => evalVisible(c.visibleWhen, values))
  // console.log(config, "config");
  // console.log("isLoading", isLoading);
  // console.log("values", values);
  const paletteRange = useAppSelector(selectPaletteRange);
  const getMetricName = (id: string) => {
    let _m = defaultMetrics.filter(it => it.value == id);

    return _m.length > 0 ? _m[0].label : ''
  }
  const dispatch = useAppDispatch();
  const getButton = (b: PanelButtonConfig, s: PanelSwitchsConfig) => {
    if (s) {
      // console.log("selected", values[s.key] == b.key, b.name);
      // console.log("key", b.id)
      return (
        <button key={b.id} className={clsx("flex justify-center content-center pt-1 pb-1 pl-3 pr-3 text-base w-[90px] min-w-[90px] rounded-sm transition-all duration-100",
          (values && values[s.key] && values[s.key] == b.key) ? 'bg-white/80 cursor-default shadow' : "cursor-pointer"

        )} disabled={(values && values[s.key]) ? values[s.key] == b.key : false} onClick={() => dispatch(setFilterValues({ [s.key]: b.key }))}> {b.name}</button >
      );
    }
    return <></>
  }
  // Swtich 组件
  const getSwitch = (c: PanelSwitchsConfig) => {
    return (<div className="flex flex-col justify-between content-start gap-1" key={c.id}>
      <div className="text-sm font-semibold">{c.name}</div>
      <div className="flex gap-0 justify-stretch content-center p-1 bg-gray-300/60 rounded-md flex-1">
        {/* Switch中的按钮组 */}
        {c.buttons.map(button => {
          return getButton(button, c);
        })}

      </div>
    </div>
    )
  }
  const getSelect = (c: PanelSelectConfig) => {
    return (
      <div className="flex flex-col justify-between content-start gap-1" key={c.id}>
        <div className="text-sm font-semibold">{c.name}</div>
        <Select defaultValue={values && values[c.key] ? String(values[c.key]) : ''} option={c.options} key={c.id} onSelect={(val: any) => dispatch(setFilterValues({ [c.key]: val }))}></Select>
      </div>
    )
  }
  const isNotVisible = (c: PanelFilterComponent) => {
    return c.visibleWhen && !evalVisible(c.visibleWhen, values);
  }
  return (
    <div className="flex flex-col min-w-[300px] max-w-[450px] gap-4 bg-transparent group">
      <div className="panel bg-white/10 px-5 py-4 shadow-sm flex-1 group-hover:bg-white/90 [&:has([aria-expanded='true'])]:bg-white/90 transition-all duration-200 backdrop-blur-sm border-white/30 border">
        {/* Title */}
        <div className="mb-4">
          <h2 className="text-xs font-bold text-slate-800">Germany Crime Analysis</h2>
          <p className="text-[10px] text-slate-500 font-medium">Source: PKS (BKA)</p>
        </div>
        {/* Components */}
        <div className="flex flex-col gap-1.5 justify-between content-start flex-1">
          {(config?.components ?? []).length == 0 && <div></div>}
          {(config?.components ?? []).map(c => {
            // console.log(c.visibleWhen, evalVisible(c.visibleWhen, values), values)
            if (isNotVisible(c)) return <></>;
            return (
              // 每个组件都有一个标题捏
              <div className="flex flex-col content-start justify-between" key={c.id}>
                {/* Show title only if it is not group. */}
                {/* {!c.isGroup && <div className="text-sm">{c.name}</div>} */}
                {c.type == "group" && (
                  // Group
                  <div className="flex gap-3 justify-between content-center">
                    {
                      c.children.map(child => {
                        if (isNotVisible(child)) return null;
                        if (child.type == "switch") {
                          return getSwitch(child);
                        } else if (child.type == "select") {
                          return getSelect(child);
                        } else {
                          return null;
                        }
                      })
                    }

                  </div>
                )}
                {c.type == "switch" && getSwitch(c)}
                {c.type == "select" && getSelect(c)}

              </div>)

          })}

        </div>
        {/* Side by Side Control */}
        <SideBySideControl />
      </div>
      {values.metric && (
        <div className="rounded-xs bg-white/10 group-hover:bg-white/90 transition-all duration-200 px-5 py-3 shadow-sm text-xs border-white/30 border  backdrop-blur-sm [.panel:has([aria-expanded='true'])+&]:bg-white/90">
          <div className="mb-1 font-bold">{getMetricName(values['metric'] as string) ?? ''}</div>
          <div className={clsx("h-2 w-full rounded-full ")} style={{ backgroundImage: `linear-gradient(to right, ${paletteRange.min}, ${paletteRange.via != '' ? `${paletteRange.via},` : ''}${paletteRange.max})` }}></div>
          <div className="flex justify-between text-[10px] text-gray-500"><span>Low</span><span>High</span>
          </div>

        </div>)
      }
    </div >
  )
  // return (
  // <div className="min-w-[300px] max-w-[350px] rounded-xl border border-slate-200 bg-white/95 px-5 py-5 shadow-lg backdrop-blur">
  //   <div className="mb-4">
  //     <h2 className="text-sm font-bold text-slate-800">Germany Crime Analysis</h2>
  //     <p className="text-[10px] text-slate-500 font-medium">Source: PKS (BKA)</p>
  //   </div>

  //   {/* 1. Map Level & View Mode (保持不变，省略部分代码...) */}
  //   <div className="flex gap-2 mb-4">
  //     <div className="flex-1">
  //       <label className="mb-1 block text-xs font-semibold text-slate-600">Level</label>
  //       <div className="flex rounded-lg bg-slate-100 p-1">
  //         <button onClick={() => setLevel("state")} className={`flex-1 rounded-md py-1 text-xs ${level === "state" ? "bg-white shadow" : "text-slate-500"}`}>States</button>
  //         <button onClick={() => setLevel("kreis")} className={`flex-1 rounded-md py-1 text-xs ${level === "kreis" ? "bg-white shadow" : "text-slate-500"}`}>Kreis</button>
  //       </div>
  //     </div>
  //     <div className="flex-1">
  //       <label className="mb-1 block text-xs font-semibold text-slate-600">Mode</label>
  //       <div className="flex rounded-lg bg-slate-100 p-1">
  //         <button onClick={() => setMode("single")} className={`flex-1 rounded-md py-1 text-xs ${mode === "single" ? "bg-white shadow" : "text-slate-500"}`}>Single</button>
  //         <button onClick={() => setMode("compare")} className={`flex-1 rounded-md py-1 text-xs ${mode === "compare" ? "bg-white shadow" : "text-slate-500"}`}>Compare</button>
  //       </div>
  //     </div>
  //   </div>

  //   {/* 2. Color By (Metric) 🔥 新增部分 */}
  //   <div className="mb-4">
  //     <label className="mb-1 block text-xs font-semibold text-slate-600">Color By (Metric)</label>
  //     <select
  //       value={metric}
  //       onChange={(e) => setMetric(e.target.value)}
  //       className="w-full rounded-md border border-slate-200 bg-white py-1.5 px-2 text-sm focus:border-blue-500 focus:outline-none"
  //     >
  //       {metrics.map((m) => (
  //         <option key={m.value} value={m.value}>{m.label}</option>
  //       ))}
  //     </select>
  //   </div >

  //   {/* 3. Year Selection */}
  //   < div className="grid grid-cols-2 gap-3 mb-4" >
  //     <div>
  //       <label className="mb-1 block text-xs font-semibold text-slate-600">Target Year</label>
  //       <select value={year1} onChange={(e) => setYear1(Number(e.target.value))} className="w-full rounded border bg-white py-1 text-sm">
  //         {years.map((y) => <option key={y} value={y}>{y}</option>)}
  //       </select>
  //     </div>
  //     {mode === "compare" && (
  //       <div>
  //         <label className="mb-1 block text-xs font-semibold text-slate-600">Base Year</label>
  //         <select value={year2} onChange={(e) => setYear2(Number(e.target.value))} className="w-full rounded border bg-white py-1 text-sm">
  //           {years.map((y) => <option key={y} value={y}>{y}</option>)}
  //         </select>
  //       </div>
  //     )}
  //   </div>

  //   {/* 4. Crime Type */}
  //   < div className="mb-4" >
  //     <label className="mb-1 block text-xs font-semibold text-slate-600">Crime Type</label>
  //     <select
  //       value={selectedCrime}
  //       onChange={(e) => setSelectedCrime(e.target.value)}
  //       className="w-full rounded-md border border-slate-200 bg-white py-1.5 px-2 text-sm text-ellipsis overflow-hidden"
  //     >
  //       {crimeOptions.map((opt) => (
  //         <option key={opt.code} value={opt.code}>
  //           {opt.code === "------" ? "Total Offenses" : `${opt.code} - ${opt.label.substring(0, 30)}...`}
  //         </option>
  //       ))}
  //     </select>
  //   </div>

  //   {isLoading && <div className="text-xs text-blue-600 text-center">Updating...</div>}
  // </div >
  // );
};

export default ControlPanel;