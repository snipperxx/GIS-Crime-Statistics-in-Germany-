import { useState, useEffect, useRef } from 'react';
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
            if (!(selectRef.current as HTMLDivElement).contains(e.target)) {
                // console.log('select元素不包含点击元素', selectRef.current, e.target);
                setChecked(false);
            }
        };
        document.addEventListener('click', selectCheck);
        return () => document.removeEventListener('click', selectCheck);
    }, []);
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
        setValue(val);
        setDisplay(label ?? val);
        onSelect && onSelect(val);
        setChecked(false);
        console.log("chekced Item", val);
    };

    return (
        <>
            <div
                className="relative inline-flex flex-col min-w-[180px]"
                ref={selectRef}
            >
                <div className="w-full">
                    {canInput ? (
                        <div
                            className="min-h-10 w-full text-sm flex items-center justify-between px-2 py-1 rounded-md bg-white/60  border border-gray-300 shadow-xl hover:bg-white focus-within:ring-2 focus-within:ring-gray-300"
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
                    {checked ? (
                        <div className="absolute left-0 top-full mt-1 w-full rounded-xs bg-white/80 border border-gray-200 shadow-xs overflow-hidden z-50 backdrop-blur-md">
                            {filteredOption.map((item: any, index: number) => {
                                const val = typeof item === 'string' ? item : item?.value;
                                const label = typeof item === 'string' ? item : item?.label;
                                const isActive = val === value;
                                return (
                                    <div
                                        className={`px-3 py-2 text-sm leading-4 cursor-pointer hover:bg-gray-100 flex items-center justify-between backdrop-blur-md ${isActive ? 'font-medium bg-blue-500/10' : 'bg-white/70'}`}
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
                        </div>
                    ) : null}
                </div>
            </div>
        </>
    );
};

export default Select;