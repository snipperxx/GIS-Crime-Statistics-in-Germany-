import React from "react";

export type DropdownRect = {
    left: number;
    top: number;
    width: number;
    height: number;
};

export type DropdownContextValue = {
    open: boolean;
    setOpen: (open: boolean) => void;
    toggle: () => void;

    /** The trigger's latest viewport rect (for popover positioning). */
    triggerRect: DropdownRect | null;
    setTriggerRect: (rect: DropdownRect | null) => void;

    /** A stable ref for the trigger element if needed by other components. */
    triggerRef: React.RefObject<HTMLElement>;
};

export const DropdownContext = React.createContext<DropdownContextValue | null>(null);

export function useDropdown() {
    const ctx = React.useContext(DropdownContext);
    if (!ctx) {
        throw new Error("Dropdown components must be used within <Dropdown.Root>.");
    }
    return ctx;
}
