import React from "react";
import clsx from "clsx";

export type DropdownSeparatorProps = React.HTMLAttributes<HTMLDivElement>;

const DropdownSeparator = ({ className, ...rest }: DropdownSeparatorProps) => {
    return <div role="separator" className={clsx("my-1 h-px bg-gray-400/30 mx-4", className)} {...rest} />;
};

export const Separator = DropdownSeparator;
export default DropdownSeparator;
