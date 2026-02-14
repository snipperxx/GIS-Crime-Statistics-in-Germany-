import React, { useEffect } from "react";
import { createPortal } from "react-dom";
import ConfigPanel from "./ConfigPanel";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { closeModal, selectModalOpen } from "@/features/ui/uiSlice";

const ConfigPanelModal = () => {
  const dispatch = useAppDispatch();
  const open = useAppSelector(selectModalOpen("configPanel"));
  const canUseDom = typeof window !== "undefined" && typeof document !== "undefined";
  // 按esc退出弹窗，在弹窗销毁时清理事件
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") dispatch(closeModal({ key: "configPanel" }));
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, dispatch]);

  if (!open || !canUseDom) return null;
  // modal主体
  return createPortal(
    <div
      className="fixed inset-0 z-[1400] flex items-start justify-center bg-black/30 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) dispatch(closeModal({ key: "configPanel" }));
      }}
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md rounded-md border border-slate-200 bg-white shadow-lg">
        <ConfigPanel />
      </div>
    </div>,
    document.body
  );
};

export default ConfigPanelModal;
