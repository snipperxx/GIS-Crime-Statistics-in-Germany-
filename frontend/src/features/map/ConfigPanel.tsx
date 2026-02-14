import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { selectShowBoundary, setShowBoundary } from "../config/configSlice";
import Switch from "../comps/Switch";
import { closeModal } from "@/features/ui/uiSlice";

export default function ConfigPanel() {
  const dispatch = useAppDispatch();
  const showBoundary = useAppSelector(selectShowBoundary);
  return (
    <div className="flex flex-col gap-4 p-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-slate-800">More Settings</h3>
          <p className="text-[11px] text-slate-500">Map display preferences</p>
        </div>
        <button
          type="button"
          className="rounded-md px-2 py-1 text-xs text-slate-600 hover:bg-slate-100"
          onClick={() => dispatch(closeModal({ key: "configPanel" }))}
          aria-label="Close settings"
        >
          Close
        </button>
      </div>

      <div className="flex items-center justify-between rounded-md border border-slate-200 px-3 py-2">
        <div className="text-xs font-medium text-slate-700">Show Boundary</div>
        <Switch checked={showBoundary} onCheckedChange={(value) => dispatch(setShowBoundary(value))} />
      </div>
    </div>
  );
}
