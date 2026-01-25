

import React, { useMemo, useRef, useState } from "react";
import { DropdownContext, type DropdownContextValue, type DropdownRect } from "./dropdown-context";

export type DropdownRootProps = {
    children: React.ReactNode;

    /** Uncontrolled initial value. */
    defaultOpen?: boolean;

    /** Controlled mode. */
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
};

/**
 * Dropdown.Root
 *
 * Usage (library-style):
 * <Dropdown.Root>
 *   <YourButton />  // treated as trigger (first child)
 *   <Dropdown.Popover>...</Dropdown.Popover>
 * </Dropdown.Root>
 */
export function DropdownRoot({ children, defaultOpen = false, open, onOpenChange }: DropdownRootProps) {
    const isControlled = open !== undefined;
    const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
    const actualOpen = isControlled ? !!open : uncontrolledOpen;

    const triggerRef = useRef<HTMLElement>(null);
    const [triggerRect, setTriggerRect] = useState<DropdownRect | null>(null);

    const setOpen = (next: boolean) => {
        if (!isControlled) setUncontrolledOpen(next);
        onOpenChange?.(next);
    };

    const toggle = () => setOpen(!actualOpen);

    const ctxValue = useMemo<DropdownContextValue>(
        () => ({
            open: actualOpen,
            setOpen,
            toggle,
            triggerRect,
            setTriggerRect,
            triggerRef,
        }),
        [actualOpen, triggerRect]
    );

    const childArray = React.Children.toArray(children);
    const triggerEl = childArray[0];
    const rest = childArray.slice(1);

    const clonedTrigger = React.isValidElement(triggerEl)
        ? React.cloneElement(triggerEl as any, {
            // Keep a ref to the trigger if consumer components need it.
            ref: triggerRef,

            // Accessibility
            "aria-haspopup": (triggerEl as any).props?.["aria-haspopup"] ?? "menu",
            "aria-expanded": actualOpen,
            "data-state": actualOpen ? "open" : "closed",

            // If your trigger is our portal PanelButton, it supports onAnchorRectChange.
            // We forward that into the dropdown context so Popover can position itself.
            onAnchorRectChange: (rect: DropdownRect | null) => {
                setTriggerRect(rect);
                (triggerEl as any).props?.onAnchorRectChange?.(rect);
            },

            onClick: (e: any) => {
                (triggerEl as any).props?.onClick?.(e);
                toggle();
            },
        })
        : triggerEl;

    return (
        <DropdownContext.Provider value={ctxValue}>
            {clonedTrigger}
            {rest}
        </DropdownContext.Provider>
    );
}

export const Root = DropdownRoot;

export default DropdownRoot;