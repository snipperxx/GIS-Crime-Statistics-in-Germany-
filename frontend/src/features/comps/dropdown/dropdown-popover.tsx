import React, { useEffect, useLayoutEffect, useMemo, useRef, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import clsx from "clsx";
import { useDropdown } from "./dropdown-context";

export type DropdownPopoverProps = {
    children: React.ReactNode;
    className?: string;
    side?: "bottom" | "top" | "right" | "left";
    align?: "start" | "center" | "end";
    offset?: number;
    matchTriggerWidth?: boolean;
    usePortal?: boolean;
};

const DropdownPopover = ({
    children,
    className,
    side = "bottom",
    align = "start",
    offset = 6,
    matchTriggerWidth = true,
    usePortal = true,
}: DropdownPopoverProps) => {
    const { open, setOpen, triggerRect, setTriggerRect, triggerRef } = useDropdown();
    const popoverRef = useRef<HTMLDivElement | null>(null);
    const canUseDom = typeof window !== "undefined" && typeof document !== "undefined";

    useLayoutEffect(() => {
        if (!open) return;
        const updateRect = () => {
            const el = triggerRef.current;
            if (!el) return;
            const rect = el.getBoundingClientRect();
            setTriggerRect({ left: rect.left, top: rect.top, width: rect.width, height: rect.height });
        };

        updateRect();
        window.addEventListener("resize", updateRect);
        window.addEventListener("scroll", updateRect, true);
        return () => {
            window.removeEventListener("resize", updateRect);
            window.removeEventListener("scroll", updateRect, true);
        };
    }, [open, triggerRef, setTriggerRect]);

    useEffect(() => {
        if (!open) return;
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") setOpen(false);
        };
        const onPointerDown = (event: MouseEvent) => {
            const target = event.target as Node | null;
            if (!target) return;
            const pop = popoverRef.current;
            const trigger = triggerRef.current;
            if (pop?.contains(target) || trigger?.contains(target)) return;
            setOpen(false);
        };
        document.addEventListener("keydown", onKeyDown);
        document.addEventListener("mousedown", onPointerDown);
        return () => {
            document.removeEventListener("keydown", onKeyDown);
            document.removeEventListener("mousedown", onPointerDown);
        };
    }, [open, setOpen, triggerRef]);

    const style = useMemo<CSSProperties | null>(() => {
        if (!triggerRect) return null;

        const isVertical = side === "top" || side === "bottom";
        const isHorizontal = side === "left" || side === "right";

        const mainLeft =
            align === "start"
                ? triggerRect.left
                : align === "center"
                    ? triggerRect.left + triggerRect.width / 2
                    : triggerRect.left + triggerRect.width;
        const mainTop =
            align === "start"
                ? triggerRect.top
                : align === "center"
                    ? triggerRect.top + triggerRect.height / 2
                    : triggerRect.top + triggerRect.height;

        const left =
            side === "right"
                ? triggerRect.left + triggerRect.width + offset
                : side === "left"
                    ? triggerRect.left - offset
                    : mainLeft;
        const top =
            side === "bottom"
                ? triggerRect.top + triggerRect.height + offset
                : side === "top"
                    ? triggerRect.top - offset
                    : mainTop;

        const translateX = isVertical
            ? align === "start"
                ? "0"
                : align === "center"
                    ? "-50%"
                    : "-100%"
            : side === "right"
                ? "0"
                : "-100%";

        const translateY = isHorizontal
            ? align === "start"
                ? "0"
                : align === "center"
                    ? "-50%"
                    : "-100%"
            : side === "bottom"
                ? "0"
                : "-100%";

        return {
            position: "fixed",
            left,
            top,
            transform: `translate(${translateX}, ${translateY})`,
            zIndex: 1200,
            minWidth: matchTriggerWidth && isVertical ? Math.max(triggerRect.width, 150) : 150,
        };
    }, [triggerRect, align, side, offset, matchTriggerWidth]);

    if (!open || !style) return null;

    const content = (
        <div
            ref={popoverRef}
            style={style}
            className={clsx("panel rounded-md border border-slate-200 p-0", className)}
            aria-expanded={open}
            data-state={open ? "open" : "closed"}
            role="presentation"
        >
            {children}
        </div>
    );

    if (!usePortal || !canUseDom) {
        return content;
    }

    return createPortal(content, document.body);
};

export const Popover = DropdownPopover;
export default DropdownPopover;
