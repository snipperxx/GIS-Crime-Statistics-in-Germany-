import { useState, useEffect, useLayoutEffect, useRef, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { CrimeTreeNode } from '@/types';

interface selectProps {
    option: any;
    defaultValue: string;
    onSelect?: Function;
    /** 是否允许输入并根据输入过滤选项 */
    canInput?: boolean;
    /** 是否为树形结构 */
    tree?: boolean;
    /** 树形数据（当 tree 为 true 时使用） */
    treeData?: CrimeTreeNode;
}
const Select = (props: selectProps) => {
    const { option } = props;
    const { defaultValue, onSelect, canInput = false, tree = false, treeData } = props;
    let [checked, setChecked] = useState(false);
    let [value, setValue] = useState(defaultValue); // value used for comparison / onSelect
    let [display, setDisplay] = useState(defaultValue); // label used for display
    let [searchQuery, setSearchQuery] = useState(''); // search query when canInput is true
    let selectRef = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<HTMLDivElement>(null);
    const menuRef = useRef<HTMLDivElement>(null);
    const [menuStyle, setMenuStyle] = useState<CSSProperties>({});
    const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set());

    const updateMenuPosition = () => {
        const el = triggerRef.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        setMenuStyle({
            position: 'fixed',
            left: rect.left,
            top: rect.bottom + 4,
            width: rect.width,
            zIndex: 1100,
        });
    };

    // 递归查找树节点中的标签
    const findLabelInTree = (node: CrimeTreeNode, targetValue: string): string | null => {
        if (node.value === targetValue) {
            return node.label;
        }
        if (node.children) {
            for (const child of node.children) {
                const found = findLabelInTree(child, targetValue);
                if (found) return found;
            }
        }
        return null;
    };

    // 扁平化树结构用于搜索（仅叶子节点）
    const flattenTree = (node: CrimeTreeNode): Array<{ value: string; label: string }> => {
        const result: Array<{ value: string; label: string }> = [];
        if (!node.children || node.children.length === 0) {
            result.push({ value: node.value, label: node.label });
        } else {
            for (const child of node.children) {
                result.push(...flattenTree(child));
            }
        }
        return result;
    };

    // 检查节点或其子节点是否匹配搜索条件
    const nodeMatches = (node: CrimeTreeNode, query: string): boolean => {
        const q = query.toLowerCase();
        const labelMatch = node.label.toLowerCase().includes(q);
        const valueMatch = node.value.toLowerCase().includes(q);
        
        if (labelMatch || valueMatch) return true;
        
        // 检查子节点是否匹配
        if (node.children) {
            return node.children.some(child => nodeMatches(child, query));
        }
        
        return false;
    };

    // 过滤树结构，保留匹配的节点及其父节点
    const filterTree = (node: CrimeTreeNode, query: string): CrimeTreeNode | null => {
        const q = query.toLowerCase();
        const labelMatch = node.label.toLowerCase().includes(q);
        const valueMatch = node.value.toLowerCase().includes(q);
        
        // 如果当前节点匹配，保留它及其所有子节点
        if (labelMatch || valueMatch) {
            return node;
        }
        
        // 如果有子节点，递归过滤子节点
        if (node.children && node.children.length > 0) {
            const filteredChildren = node.children
                .map(child => filterTree(child, query))
                .filter((child): child is CrimeTreeNode => child !== null);
            
            // 如果有匹配的子节点，保留当前节点和匹配的子节点
            if (filteredChildren.length > 0) {
                return {
                    ...node,
                    children: filteredChildren
                };
            }
        }
        
        return null;
    };

    const filteredOption = canInput
        ? (tree && treeData
            ? flattenTree(treeData).filter((item) => {
                const q = String(display ?? '').toLowerCase();
                if (!q) return true;
                const valueText = String(item.value ?? '').toLowerCase();
                const labelText = String(item.label ?? '').toLowerCase();
                return valueText.includes(q) || labelText.includes(q);
            })
            : option.filter((item: any) => {
                const val = typeof item === 'string' ? item : item?.value;
                const label = typeof item === 'string' ? item : item?.label;
                const q = String(display ?? '').toLowerCase();
                if (!q) return true;
                const valueText = String(val ?? '').toLowerCase();
                const labelText = String(label ?? '').toLowerCase();
                return valueText.includes(q) || labelText.includes(q);
            }))
        : option;

    useEffect(() => {
        const selectCheck = (e: any) => {
            const inSelect = (selectRef.current as HTMLDivElement | null)?.contains(e.target);
            const inMenu = (menuRef.current as HTMLDivElement | null)?.contains(e.target);
            if (!inSelect && !inMenu) {
                setChecked(false);
                setSearchQuery(''); // Clear search query when closing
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
        // Update display when value changes (but not when searching)
        if (tree && treeData) {
            const label = findLabelInTree(treeData, value);
            setDisplay(label ?? value ?? '');
        } else {
            const found = option?.find((item: any) => {
                const val = typeof item === 'string' ? item : item?.value;
                return val === value;
            });
            const val = typeof found === 'string' ? found : found?.value;
            const label = typeof found === 'string' ? found : found?.label;
            setDisplay(String(label ?? val ?? value ?? ''));
        }
    }, [value, option, tree, treeData]);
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
    // 切换树节点展开/收起
    const toggleNode = (nodeValue: string) => {
        const newExpanded = new Set(expandedNodes);
        if (newExpanded.has(nodeValue)) {
            newExpanded.delete(nodeValue);
        } else {
            newExpanded.add(nodeValue);
        }
        setExpandedNodes(newExpanded);
    };

    // 点击option触发（不读取 innerText，直接使用传入的 value）
    const checkedOption = (val: string, label?: string) => {
        if (val == value) return;
        setValue(val);
        setDisplay(label ?? val);
        setSearchQuery(''); // Clear search query when selecting
        onSelect && onSelect(val);
        setChecked(false);
        // console.log("chekced Item", val);
    };

    // 递归渲染树形结构
    const renderTreeNode = (node: CrimeTreeNode, level: number = 0) => {
        const hasChildren = node.children && node.children.length > 0;
        const isExpanded = expandedNodes.has(node.value);
        const isActive = node.value === value;
        
        // 如果有搜索查询，自动展开匹配的节点
        const query = searchQuery.toLowerCase();
        const shouldAutoExpand = query && nodeMatches(node, query);

        return (
            <div key={node.value}>
                {/* 当前节点 */}
                <div
                    className={`py-2 hover:bg-gray-300/60 cursor-pointer text-sm flex items-center ${isActive ? 'font-medium bg-blue-100/50' : 'bg-transparent'}`}
                    style={{ paddingLeft: `${level * 16 + 12}px` }}
                >
                    {/* 展开/收起按钮 */}
                    {hasChildren && (
                        <span
                            onClick={(e) => {
                                e.stopPropagation();
                                toggleNode(node.value);
                            }}
                            className="mr-2 w-4 inline-flex items-center justify-center"
                        >
                            {(isExpanded || shouldAutoExpand) ? '▼' : '▶'}
                        </span>
                    )}
                    {!hasChildren && <span className="mr-2 w-4"></span>}

                    {/* 节点文本 */}
                    <span
                        onClick={(e) => {
                            e.stopPropagation();
                            checkedOption(node.value, node.label);
                        }}
                        className="flex-1 truncate"
                    >
                        {node.label}
                    </span>
                    {isActive && <span className="ml-2">✓</span>}
                </div>

                {/* 子节点 */}
                {hasChildren && (isExpanded || shouldAutoExpand) && (
                    <div>
                        {node.children!.map(child => renderTreeNode(child, level + 1))}
                    </div>
                )}
            </div>
        );
    };

    return (
        <>
            <div
                className="relative inline-flex flex-col min-w-[180px] shadow-xs rounded-md bg-white/80 border"
                ref={selectRef}
                aria-expanded={checked}
            >
                <div className="w-full" ref={triggerRef}>
                    {(canInput || (tree && treeData)) ? (
                        <div
                            className="min-h-10 w-full text-sm flex items-center justify-between px-2 py-1 rounded-md bg-white/60  border border-gray-300  hover:bg-white"
                            onClick={() => setChecked(true)}
                        >
                            <input
                                className="flex-1 bg-transparent outline-none truncate"
                                value={checked ? searchQuery : display}
                                onChange={(e) => {
                                    setSearchQuery(e.target.value);
                                    setChecked(true);
                                }}
                                onFocus={() => {
                                    setChecked(true);
                                    setSearchQuery('');
                                }}
                                placeholder={tree && treeData ? "Search crime type..." : ""}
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
                                className="rounded-xs border border-gray-200 shadow-xs overflow-hidden bg-white/60 backdrop-blur-xl backdrop-saturate-150 max-h-96 overflow-y-auto"
                            >
                                {tree && treeData ? (
                                    (() => {
                                        // 如果有搜索查询，过滤树结构
                                        const query = searchQuery.trim();
                                        const treeToRender = query 
                                            ? filterTree(treeData, query)
                                            : treeData;
                                        
                                        if (!treeToRender) {
                                            return (
                                                <div className="px-3 py-2 text-sm text-gray-500">
                                                    No results found
                                                </div>
                                            );
                                        }
                                        
                                        return renderTreeNode(treeToRender, 0);
                                    })()
                                ) : (
                                    filteredOption.map((item: any, index: number) => {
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
                                    })
                                )}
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