import React from "react";
import clsx from "clsx";
import { useDropdown } from "./dropdown-context";

export type DropdownItemProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
    inset?: boolean;
    onSelect?: (event: React.MouseEvent<HTMLButtonElement>) => void;
    closeOnSelect?: boolean;
};

const DropdownItem = ({
    className,
    inset = false,
    onSelect,
    onClick,
    disabled,
    closeOnSelect = true,
    ...rest
}: DropdownItemProps) => {
    const { setOpen } = useDropdown();

    const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
        if (disabled) return;
        onClick?.(event);
        onSelect?.(event);
        if (closeOnSelect && !event.defaultPrevented) {
            setOpen(false);
        }
    };

    return (
        <button
            type="button"
            role="menuitem"
            disabled={disabled}
            onClick={handleClick}
            className={clsx(
                "w-full text-left text-sm leading-5",
                "px-4 py-2 flex items-center gap-2 hover:bg-blue-100/50 cursor-pointer",
                "focus:outline-none",
                "disabled:opacity-50 disabled:cursor-not-allowed",
                inset && "pl-7",
                className
            )}
            {...rest}
        />
    );
};

export const Item = DropdownItem;
export default DropdownItem;
