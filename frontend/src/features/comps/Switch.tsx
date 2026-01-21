import React, { useState } from "react";
import clsx from "clsx";

export type SwitchProps = {
    checked?: boolean;
    defaultChecked?: boolean;
    onCheckedChange?: (checked: boolean) => void;
    disabled?: boolean;
    className?: string;
};

const Switch = ({ checked, defaultChecked = false, onCheckedChange, disabled, className }: SwitchProps) => {
    const isControlled = checked !== undefined;
    const [uncontrolledChecked, setUncontrolledChecked] = useState(defaultChecked);
    const current = isControlled ? !!checked : uncontrolledChecked;

    const toggle = () => {
        if (disabled) return;
        const next = !current;
        if (!isControlled) setUncontrolledChecked(next);
        onCheckedChange?.(next);
    };

    const handleKeyDown = (event: React.KeyboardEvent<HTMLSpanElement>) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        toggle();
    };

    return (
        <span
            role="switch"
            aria-checked={current}
            aria-disabled={disabled}
            tabIndex={disabled ? -1 : 0}
            onClick={toggle}
            onKeyDown={handleKeyDown}
            className={clsx(
                "relative inline-flex h-5 w-10 items-center rounded-full transition-colors",
                current ? "bg-blue-500/80" : "bg-gray-400/50",
                disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer",
                className
            )}
        >
            <span
                className={clsx(
                    "inline-block h-3.5 w-3.5 rounded-full bg-white shadow transition-transform",
                    current ? "translate-x-5.5" : "translate-x-1"
                )}
            />
        </span>
    );
};

export default Switch;
