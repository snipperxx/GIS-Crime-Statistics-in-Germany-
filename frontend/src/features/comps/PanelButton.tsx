import React, { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import clsx from "clsx";

/**
 * What kind of action this button represents.
 * (You can extend this union later: "action" | "link" | ...)
 */
export type PanelButtonType = "menu";

export type PanelButtonProps = {
    /** Optional text label. If omitted and svg exists, renders as icon-only. */
    text?: string;
    /** Optional icon node (typically an <svg />). Can be null. */
    svg?: React.ReactNode | null;
    /** Button type (for analytics/semantics). */
    type: PanelButtonType;

    onClick?: () => void;
    className?: string;
    disabled?: boolean;
    title?: string;
    ariaLabel?: string;

    /**
     * Show shadow on hover/active (defaults to true).
     */
    hoverShadow?: boolean;
    /**
     * Render the button via a portal (defaults to true) to avoid being affected by parent stacking/filters.
     * Implementation keeps layout using an invisible anchor button and portals a fixed-position clone.
     */
    usePortal?: boolean;
    // 按钮位置变更，比如移动页面，对于菜单什么的也要相应变更
    onAnchorRectChange?: (
        rect: { left: number; top: number; width: number; height: number } | null
    ) => void;
};

/**
 * Small panel button with centered content.
 * Supports: text-only, icon-only, or icon + text.
 */
const PanelButton = ({
    text,
    svg = null,
    type,
    onClick,
    className,
    disabled,
    title,
    ariaLabel,
    hoverShadow = true,
    usePortal = true,
    onAnchorRectChange
}: PanelButtonProps) => {
    const iconOnly = !!svg && !text;
    // 用来防止父元素无法正常处理hover
    const [isHover, setIsHover] = useState<boolean>(false);
    const anchorRef = useRef<HTMLButtonElement | null>(null);
    type AnchorRect = { left: number; top: number; width: number; height: number };
    const [anchorRect, setAnchorRect] = useState<AnchorRect | null>(null);
    // Keep the latest rect in a ref to avoid stale-closure comparisons and extra re-renders.
    const lastRectRef = useRef<AnchorRect | null>(null);

    const canUseDom = typeof window !== "undefined" && typeof document !== "undefined";

    const setHover = (v: boolean) => {
        if (disabled) return;
        setIsHover(v);
    };
    const hoverHandlers = {
        onPointerEnter: () => setHover(true),
        onPointerLeave: () => setHover(false),
        onFocus: () => setHover(true),
        onBlur: () => setHover(false),
    };

    useLayoutEffect(() => {
        if (!usePortal || !canUseDom) return;
        const el = anchorRef.current;
        if (!el) return;

        let cancelled = false;

        const update = () => {
            if (cancelled) return;
            const r = el.getBoundingClientRect();
            const rect: AnchorRect = { left: r.left, top: r.top, width: r.width, height: r.height };

            const last = lastRectRef.current;
            if (last && rect.left === last.left && rect.top === last.top && rect.width === last.width && rect.height === last.height) {
                return;
            }

            lastRectRef.current = rect;
            setAnchorRect(rect);
            onAnchorRectChange?.(rect);
        };

        update();

        // ResizeObserver only fires on *size* change, not position-only. Run update on the next
        // few frames to catch position/size changes from parent layout (e.g. padding/class change).
        const rafIds: number[] = [];
        const scheduleNextFrames = (depth: number) => {
            if (depth <= 0) return;
            const id = requestAnimationFrame(() => {
                update();
                scheduleNextFrames(depth - 1);
            });
            rafIds.push(id);
        };
        scheduleNextFrames(3);

        let ro: ResizeObserver | null = null;
        if (typeof ResizeObserver !== "undefined") {
            ro = new ResizeObserver(update);
            ro.observe(el);
            // When parent's size changes, anchor position often changes too (e.g. padding change).
            const parent = el.offsetParent;
            if (parent && parent instanceof Element) {
                ro.observe(parent);
            }
        }

        window.addEventListener("scroll", update, true);
        window.addEventListener("resize", update);

        return () => {
            cancelled = true;
            rafIds.forEach(cancelAnimationFrame);
            ro?.disconnect();
            window.removeEventListener("scroll", update, true);
            window.removeEventListener("resize", update);
        };
    }, [usePortal, canUseDom, onAnchorRectChange, text]);

    // Base styles: no background by default; optional hover shadow to stand out.
    const baseClassName = clsx(
        // layout
        "inline-flex items-center justify-center gap-1 cursor-pointer",
        // sizing
        iconOnly ? "h-8 w-8 p-0" : "h-8 px-2 py-1",
        // look
        "rounded-md text-xs font-medium",
        // no background by default (inherit the parent's feel)
        "bg-transparent",
        // interactions
        hoverShadow && "transition-shadow hover:shadow-apparent active:shadow-apparent",
        "disabled:opacity-50 disabled:cursor-not-allowed",
        className
    );

    const content = (
        <>
            {svg && <span className="flex items-center justify-center">{svg}</span>}
            {text && <span className="leading-none">{text}</span>}
        </>
    );

    // Non-portal rendering (or SSR) falls back to a normal button.
    if (!usePortal || !canUseDom) {
        return (
            <button
                type="button"
                title={title}
                aria-label={ariaLabel ?? title}
                disabled={disabled}
                onClick={onClick}
                data-type={type}
                className={baseClassName}
                {...hoverHandlers}
            >
                {content}
            </button>
        );
    }

    // Portal rendering: keep layout with an invisible anchor button, and portal a fixed-position clone.
    return (
        <>
            <button
                ref={anchorRef}
                type="button"
                tabIndex={-1}
                aria-hidden="true"
                data-type={type}
                aria-expanded={isHover}

                className={baseClassName}
                style={{ visibility: "hidden", pointerEvents: "none" }}
            >
                {content}
            </button>

            {anchorRect &&
                createPortal(
                    <button
                        type="button"
                        title={title}
                        aria-label={ariaLabel ?? title}
                        disabled={disabled}

                        onClick={onClick}
                        data-type={type}
                        className={baseClassName}
                        {...hoverHandlers}
                        style={{
                            position: "fixed",
                            left: anchorRect.left,
                            top: anchorRect.top,
                            width: anchorRect.width,
                            height: anchorRect.height,
                            zIndex: 1100,
                        }}
                    >
                        {content}
                    </button>,
                    document.body
                )}
        </>
    );
};

export default PanelButton;
