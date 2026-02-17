import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { AggregationLevel, ViewMode, Option, ControlPanelProps, evalVisible, PanelFilterConfig, PanelFilterComponent, PanelSwitchsConfig, PanelButtonConfig, PanelSelectConfig } from "../../types";
import { setFilterValues } from "./mapSlice";
import clsx from "clsx";
import Select from "../comps/Select";
import Switch from "../comps/Switch";
import { defaultMetricsValues } from "../utils/constants";
import { selectPaletteRange } from "../utils/utilsSlice";
import SideBySideControl from "./SideBySideControl";
import Button from "../comps/PanelButton";
import PanelButton from "../comps/PanelButton";
import { useRef, useState } from "react";
import * as Dropdown from "@/features/comps/dropdown";
import { selectShowBoundary, setShowBoundary } from "../config/configSlice";
import { openModal } from "@/features/ui/uiSlice";
import { crimeTree } from "@/crimeTree";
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
  const getMetricName = (id: string) => defaultMetricsValues[id];
  const dispatch = useAppDispatch();
  const mapSelector = useAppSelector(selectShowBoundary)
  const [showLayerLabels, setShowLayerLabels] = useState(false);
  // 设置菜单
  const anchorRef = useRef<HTMLButtonElement>(null);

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
    // Check if this is the crime type select and use tree mode
    const isCrimeType = c.key === "crime";
    return (
      <div className="flex flex-col justify-between content-start gap-1" key={c.id}>
        <div className="text-sm font-semibold">{c.name}</div>
        <Select 
          defaultValue={values && values[c.key] ? String(values[c.key]) : (isCrimeType ? '------' : '')} 
          option={c.options} 
          key={c.id} 
          tree={isCrimeType}
          treeData={isCrimeType ? crimeTree : undefined}
          canInput={isCrimeType}
          onSelect={(val: any) => dispatch(setFilterValues({ [c.key]: val }))}
        />
      </div>
    )
  }
  const isNotVisible = (c: PanelFilterComponent) => {
    return c.visibleWhen && !evalVisible(c.visibleWhen, values);
  }
  return (
    <div className="flex flex-col min-w-[300px] max-w-[450px] gap-4 bg-transparent group">
      <div className={clsx("panel flex-1 border-white/30 border")} >
        {/* Title */}
        <div className="flex justify-between content-center">
          <div className="mb-4">
            <h2 className="text-xs font-bold text-slate-800">Germany Crime Analysis</h2>
            <p className="text-[10px] text-slate-500 font-medium">Source: PKS (BKA)</p>
          </div>
          {/* Settings button */}
          <Dropdown.Root>
            <PanelButton
              type="menu"
              svg={
                <svg xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 -960 960 960" width="24px" fill="#636363">
                  <path d="m370-80-16-128q-13-5-24.5-12T307-235l-119 50L78-375l103-78q-1-7-1-13.5v-27q0-6.5 1-13.5L78-585l110-190 119 50q11-8 23-15t24-12l16-128h220l16 128q13 5 24.5 12t22.5 15l119-50 110 190-103 78q1 7 1 13.5v27q0 6.5-2 13.5l103 78-110 190-118-50q-11 8-23 15t-24 12L590-80H370Zm70-80h79l14-106q31-8 57.5-23.5T639-327l99 41 39-68-86-65q5-14 7-29.5t2-31.5q0-16-2-31.5t-7-29.5l86-65-39-68-99 42q-22-23-48.5-38.5T533-694l-13-106h-79l-14 106q-31 8-57.5 23.5T321-633l-99-41-39 68 86 64q-5 15-7 30t-2 32q0 16 2 31t7 30l-86 65 39 68 99-42q22 23 48.5 38.5T427-266l13 106Zm42-180q58 0 99-41t41-99q0-58-41-99t-99-41q-59 0-99.5 41T342-480q0 58 40.5 99t99.5 41Zm-2-140Z" />
                </svg>
              }
              onClick={() => {
                console.log("menu clicked");
              }}
              ariaLabel="Open settings menu"
            />
            <Dropdown.Popover align="start" side="right" offset={6}>
              <Dropdown.Menu>
                <Dropdown.Item closeOnSelect={false} className="justify-between gap-8" role="menuitemcheckbox" aria-checked={mapSelector}>
                  <span>Show Boundary</span>
                  <Switch checked={mapSelector} onCheckedChange={v => dispatch(setShowBoundary(v))} />
                </Dropdown.Item>
                {/* <Dropdown.Item onSelect={() => console.log("B")}>Action B</Dropdown.Item>
                <Dropdown.Separator />
                <Dropdown.Item disabled>Disabled</Dropdown.Item> */}
                <Dropdown.Separator />
                <Dropdown.Item onSelect={() => dispatch(openModal({ key: "configPanel" }))}>More Settings</Dropdown.Item>
              </Dropdown.Menu>
            </Dropdown.Popover>
          </Dropdown.Root>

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
      {
        values.metric && (
          <div className="rounded-xs panel transition-all duration-200 px-5 py-3 shadow-sm text-xs border  backdrop-blur-sm ">
            <div className="mb-1 font-bold">{getMetricName(values['metric'] as string) ?? ''}</div>
            <div className={clsx("h-2 w-full rounded-full ")} style={{ backgroundImage: `linear-gradient(to right, ${paletteRange.min}, ${paletteRange.via != '' ? `${paletteRange.via},` : ''}${paletteRange.max})` }}></div>
            <div className="flex justify-between text-[10px] text-gray-500"><span>Low</span><span>High</span>
            </div>

          </div>)
      }
    </div >
  )
};

export default ControlPanel;