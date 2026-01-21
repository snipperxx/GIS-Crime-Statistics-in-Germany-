import React from "react";
import clsx from "clsx";

export type DropdownMenuProps = React.HTMLAttributes<HTMLDivElement>;

const DropdownMenu = ({ className, ...rest }: DropdownMenuProps) => {
    return <div role="menu" className={clsx("flex flex-col", className)} {...rest} />;
};

export const Menu = DropdownMenu;
export default DropdownMenu;
