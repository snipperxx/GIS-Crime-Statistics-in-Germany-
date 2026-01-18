import { useState, useEffect, useLayoutEffect, useRef, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
interface selectProps {
    option: any;
    defaultValue: string;
    onSelect?: Function;
    /** 是否允许输入并根据输入过滤选项 */
    canInput?: boolean;
}
const Select = (props: selectProps) => {
    const { option } = props;
    const { defaultValue, onSelect, canInput = false } = props;
    let [checked, setChecked] = useState(false);
    let [value, setValue] = useState(defaultValue); // value used for comparison / onSelect
    let [display, setDisplay] = useState(defaultValue); // label used for display / search query when canInput
    let selectRef = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<HTMLDivElement>(null);
    const menuRef = useRef<HTMLDivElement>(null);
    const [menuStyle, setMenuStyle] = useState<CSSProperties>({});

    const updateMenuPosition = () => {
        const el = triggerRef.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        setMenuStyle({
            position: 'fixed',
            left: rect.left,
            top: rect.bottom + 4,
            width: rect.width,
            zIndex: 9999,
        });
    };

    const filteredOption = canInput
        ? option.filter((item: any) => {
            const val = typeof item === 'string' ? item : item?.value;
            const label = typeof item === 'string' ? item : item?.label;
            const q = String(display ?? '').toLowerCase();
            if (!q) return true;
            const valueText = String(val ?? '').toLowerCase();
            const labelText = String(label ?? '').toLowerCase();
            return valueText.includes(q) || labelText.includes(q);
        })
        : option;

    useEffect(() => {
        const selectCheck = (e: any) => {
            const inSelect = (selectRef.current as HTMLDivElement | null)?.contains(e.target);
            const inMenu = (menuRef.current as HTMLDivElement | null)?.contains(e.target);
            if (!inSelect && !inMenu) {
                setChecked(false);
            }
        };
        document.addEventListener('click', selectCheck);
        return () => document.removeEventListener('click', selectCheck);
    }, []);
    useLayoutEffect(() => {
        if (!checked) return;
        updateMenuPosition();

        const onWin = () => updateMenuPosition();
        window.addEventListener('resize', onWin);
        // Use capture to catch scroll from any scroll container
        window.addEventListener('scroll', onWin, true);
        return () => {
            window.removeEventListener('resize', onWin);
            window.removeEventListener('scroll', onWin, true);
        };
    }, [checked, display]);
    useEffect(() => {
        // defaultValue / comparisons are based on value; label is only for display
        const found = option?.find((item: any) => {
            const val = typeof item === 'string' ? item : item?.value;
            return val === value;
        });
        const val = typeof found === 'string' ? found : found?.value;
        const label = typeof found === 'string' ? found : found?.label;
        setDisplay(String(label ?? val ?? value ?? ''));
    }, [value, option]);
    // 点击显示下拉菜单
    const checkedItem = (e: any) => {
        if (e.target.value == value) return;
        // console.log('checkedItem', checked);

        // e.stopPropagation();
        if (checked) {
            setChecked(false);
        } else {
            setChecked(true);
        }
    };
    // 点击option触发（不读取 innerText，直接使用传入的 value）
    const checkedOption = (val: string, label?: string) => {
        if (val == value) return;
        setValue(val);
        setDisplay(label ?? val);
        onSelect && onSelect(val);
        setChecked(false);
        // console.log("chekced Item", val);
    };

    return (
        <>
            <div
                className="relative inline-flex flex-col min-w-[180px] shadow-xs rounded-md bg-white/80 border"
                ref={selectRef}
                aria-expanded={checked}
            >
                <div className="w-full" ref={triggerRef}>
                    {canInput ? (
                        <div
                            className="min-h-10 w-full text-sm flex items-center justify-between px-2 py-1 rounded-md bg-white/60  border border-gray-300  hover:bg-white"
                            onClick={() => setChecked(true)}
                        >
                            <input
                                className="flex-1 bg-transparent outline-none truncate"
                                value={display}
                                onChange={(e) => {
                                    setDisplay(e.target.value);
                                    setChecked(true);
                                }}
                                onFocus={() => setChecked(true)}
                            />
                            <span
                                className={`ml-2 inline-block transition-transform ${checked ? 'rotate-180' : ''}`}
                                aria-hidden="true"
                            >
                                ▾
                            </span>
                        </div>
                    ) : (
                        <button
                            type="button"
                            onClick={checkedItem}
                            className="min-h-10 w-full text-sm flex items-center justify-between px-2 py-1 rounded-md bg-white/60 shadow-sm hover:bg-white focus:outline-none focus:ring-gray-300"
                        >
                            <span className="truncate">{display}</span>
                            <span
                                className={`ml-2 inline-block transition-transform ${checked ? 'rotate-180' : ''}`}
                                aria-hidden="true"
                            >
                                ▾
                            </span>
                        </button>
                    )}
                    {checked
                        ? createPortal(
                            <div
                                ref={menuRef}
                                style={menuStyle}
                                className="rounded-xs border border-gray-200 shadow-xs overflow-hidden bg-white/60 backdrop-blur-xl backdrop-saturate-150"
                            >
                                {filteredOption.map((item: any, index: number) => {
                                    const val = typeof item === 'string' ? item : item?.value;
                                    const label = typeof item === 'string' ? item : item?.label;
                                    const isActive = val === value;
                                    return (
                                        <div
                                            className={`px-3 py-2 text-sm leading-4 cursor-pointer flex items-center justify-between hover:bg-gray-300/60 ${isActive ? 'font-medium bg-blue-100/50' : 'bg-transparent'}`}
                                            key={index}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                checkedOption(val, label);
                                            }}
                                        >
                                            <span className="truncate block">{label}</span>
                                            {isActive ? <span className="ml-2">✓</span> : null}
                                        </div>
                                    );
                                })}
                            </div>,
                            document.body
                        )
                        : null}
                </div>
            </div>
        </>
    );
};

export default Select;