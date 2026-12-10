
import { useEffect, useState, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import pluginIndex from '../data/index.json';
import searchIndex from '../data/search-index.json';
import xrefData from '../data/xref.json';
import { getPluginMeta } from '../data/plugin-meta';
import { ChevronRight, Box, FunctionSquare, Info, Edit3, List, LayoutGrid, AlignJustify, ArrowUp, ArrowDown, ArrowUpDown, Copy, Check, AlertCircle, Link as LinkIcon, ArrowLeftCircle } from 'lucide-react';
import SEO from '../components/SEO';
import { SITE_URL, classDescription, classPath, classTitle } from '../lib/seoText';

interface ApiClass {
    name: string;
    description: string;
    methods: any[];
    attributes: any[];
}

// Create a map for fast lookup of class -> plugin
const classMap = new Map(((searchIndex as any).classes as { n: string, p: string }[]).map(c => [c.n, c.p]));

const TypeReference = ({ type }: { type: string }) => {
    const { pluginName } = useParams();

    // Handle array types
    const isArray = type.endsWith('[]');
    const baseType = isArray ? type.slice(0, -2) : type;

    let targetClass = baseType;
    let pluginId = classMap.get(baseType);

    // Special handling for F5 plugin: Prepend "F5Networks" if the simple name isn't found
    if (!pluginId && pluginName === 'o11n-plugin-f5') {
        const f5Candidate = `F5Networks${baseType}`;
        const f5PluginId = classMap.get(f5Candidate);
        if (f5PluginId) {
            targetClass = f5Candidate;
            pluginId = f5PluginId;
        }
    }

    // Shared styling for the "Orange" look (reverted from neon pink)
    const typeClass = "font-mono font-medium text-orange-600 dark:text-orange-400";

    if (pluginId) {
        return (
            <Link
                to={`/plugin/${pluginId}/class/${targetClass}`}
                className={`${typeClass} hover:underline hover:text-orange-500 dark:hover:text-orange-300 transition-colors cursor-pointer flex items-center gap-0.5`}
            >
                {baseType}
                {isArray && <span className="opacity-70">[]</span>}
            </Link>
        );
    }

    // Standard Javascript/Typescript primitives that don't have class definitions but are valid
    const primitives = ['string', 'number', 'boolean', 'void', 'any', 'object', 'undefined', 'null', 'function', 'never', 'unknown'];

    if (primitives.includes(baseType.toLowerCase())) {
        return <span className={`${typeClass} opacity-90`}>{type}</span>;
    }

    return (
        <div className="group relative flex items-center gap-1.5 cursor-help">
            <span className={`${typeClass} opacity-80 border-b border-dotted border-orange-400/50`}>{type}</span>
            <AlertCircle size={12} className="text-orange-400/50 opacity-50 group-hover:opacity-100 transition-opacity" />
            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-1.5 bg-slate-900 text-white text-xs rounded opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all whitespace-nowrap z-50 pointer-events-none shadow-lg font-sans">
                Type definition not found
                <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-900"></div>
            </div>
        </div>
    );
};

const MethodLink = ({ signature }: { signature: string }) => {
    // signature format: pluginId:ClassName:methodName
    const parts = signature.split(':');
    if (parts.length !== 3) return <span>{signature}</span>;

    const [pId, cName, mName] = parts;

    return (
        <Link
            to={`/plugin/${pId}/class/${cName}`}
            className="group flex items-center gap-1.5 p-2 rounded hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
        >
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 font-mono">
                {cName}
            </span>
            <ChevronRight size={12} className="text-slate-300 dark:text-slate-600" />
            <span className="text-sm font-mono font-bold text-indigo-600 dark:text-indigo-400 group-hover:underline">
                {mName}()
            </span>
        </Link>
    );
};

// ---- View density and sorting for the attribute and method lists ----

type MethodView = 'detailed' | 'compact' | 'dense';
type AttrView = 'compact' | 'dense';
type SortDir = 'asc' | 'desc';
interface SortState { key: string; dir: SortDir }

const METHOD_VIEW_KEY = 'classView.methods';
const ATTR_VIEW_KEY = 'classView.attributes';

// The chosen view is remembered per browser; storage can be unavailable, so never let it throw.
function readPref<T extends string>(key: string, allowed: readonly T[], fallback: T): T {
    try {
        const value = window.localStorage.getItem(key);
        return allowed.includes(value as T) ? (value as T) : fallback;
    } catch {
        return fallback;
    }
}

function writePref(key: string, value: string): void {
    try {
        window.localStorage.setItem(key, value);
    } catch {
        /* ignore */
    }
}

// Click a column: ascending, then descending, then back to the original order.
function nextSort(current: SortState | null, key: string): SortState | null {
    if (!current || current.key !== key) return { key, dir: 'asc' };
    if (current.dir === 'asc') return { key, dir: 'desc' };
    return null;
}

function sortRows<T extends Record<string, unknown>>(rows: T[], sort: SortState | null): T[] {
    if (!sort) return rows;
    const factor = sort.dir === 'asc' ? 1 : -1;
    const text = (v: unknown) => (v === undefined || v === null || v === '-' ? '' : String(v));
    return rows
        .map((row, index) => ({ row, index }))
        .sort((a, b) => {
            const av = a.row[sort.key];
            const bv = b.row[sort.key];
            let cmp: number;
            if (typeof av === 'boolean' || typeof bv === 'boolean') {
                cmp = Number(Boolean(av)) - Number(Boolean(bv));
            } else {
                const as = text(av);
                const bs = text(bv);
                // Empty values go last in both directions
                if (!as && bs) return 1;
                if (as && !bs) return -1;
                cmp = as.localeCompare(bs, undefined, { sensitivity: 'base', numeric: true });
            }
            return cmp !== 0 ? cmp * factor : a.index - b.index;
        })
        .map(entry => entry.row);
}

const SortableTh = ({ label, sortKey, sort, onSort, dense, className = '' }: {
    label: string;
    sortKey: string;
    sort: SortState | null;
    onSort: (key: string) => void;
    dense: boolean;
    className?: string;
}) => {
    const active = sort?.key === sortKey;
    const centered = className.includes('text-center');
    return (
        <th
            aria-sort={active ? (sort!.dir === 'asc' ? 'ascending' : 'descending') : 'none'}
            className={`${dense ? 'px-3 py-2' : 'p-4'} border-b border-slate-200 dark:border-slate-800 ${className}`}
        >
            <button
                type="button"
                onClick={() => onSort(sortKey)}
                title={`Sort by ${label.toLowerCase()}`}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap uppercase tracking-widest font-black hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors ${centered ? 'justify-center' : ''} ${active ? 'text-indigo-600 dark:text-indigo-400' : ''}`}
            >
                {label}
                {active
                    ? (sort!.dir === 'asc' ? <ArrowUp size={12} /> : <ArrowDown size={12} />)
                    : <ArrowUpDown size={12} className="opacity-40" />}
            </button>
        </th>
    );
};

const ViewToggle = ({ label, value, onChange, options }: {
    label: string;
    value: string;
    onChange: (value: string) => void;
    options: { value: string; label: string; icon: React.ReactNode }[];
}) => (
    <div role="group" aria-label={label} className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700">
        {options.map(option => (
            <button
                key={option.value}
                type="button"
                aria-pressed={value === option.value}
                onClick={() => onChange(option.value)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${value === option.value
                    ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-sm'
                    : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                    }`}
            >
                {option.icon} {option.label}
            </button>
        ))}
    </div>
);

const ClassView: React.FC = () => {
    const { pluginName, className, versionId } = useParams<{ pluginName: string; className: string; versionId?: string }>();
    const pluginEntry = useMemo(() =>
        (pluginIndex as any[]).find(p => p.id === pluginName),
        [pluginName]);

    // Use versionId from URL, or fallback to the latest version's ID
    const activeVersionId = versionId || (pluginEntry?.versions ? pluginEntry.versions[0].id : pluginName);
    const pluginMeta = useMemo(() => getPluginMeta(pluginName || ''), [pluginName]);
    const { icon: PluginIcon, color } = pluginMeta;
    const [data, setData] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [viewMode, setViewMode] = useState<MethodView>(() => readPref(METHOD_VIEW_KEY, ['detailed', 'compact', 'dense'] as const, 'compact'));
    const [attrView, setAttrView] = useState<AttrView>(() => readPref(ATTR_VIEW_KEY, ['compact', 'dense'] as const, 'compact'));
    const [methodSort, setMethodSort] = useState<SortState | null>(null);
    const [attrSort, setAttrSort] = useState<SortState | null>(null);
    const [copiedMethod, setCopiedMethod] = useState<string | null>(null);
    const [copiedAttribute, setCopiedAttribute] = useState<string | null>(null);

    // Get Cross-Reference Data
    const classXref = (xrefData as any)[className as string];

    const formatMethodSnippet = (name: string, params: string) => {
        if (!params || params === '-' || params === '()') return `${name}()`;

        const formattedParams = params.split(',').map(p => {
            const part = p.trim();
            if (part.includes(':')) {
                const [pName, pType] = part.split(':').map(s => s.trim());
                return `${pType} ${pName}`;
            }
            return part;
        }).join(', ');

        return `${name}(${formattedParams})`;
    };

    const handleCopy = (method: any) => {
        const snippet = formatMethodSnippet(method.name, method.parameters);
        navigator.clipboard.writeText(snippet);
        setCopiedMethod(method.name);
        setTimeout(() => setCopiedMethod(null), 2000);
    };

    const handleCopyAttribute = (attrName: string) => {
        navigator.clipboard.writeText(attrName);
        setCopiedAttribute(attrName);
        setTimeout(() => setCopiedAttribute(null), 2000);
    };

    useEffect(() => {
        const loadData = async () => {
            if (!pluginName) return;
            setLoading(true);
            try {
                const modules = import.meta.glob('../data/plugins/*.json');
                const path = `../data/plugins/${activeVersionId}.json`;
                if (!modules[path]) throw new Error(`Data file ${path} not found`);

                const module = await modules[path]();
                setData((module as any).default || module);
            } catch (err: any) {
                setError(err.message || 'Failed to load data');
            } finally {
                setLoading(false);
            }
        };
        loadData();
    }, [activeVersionId]);

    if (loading) return <div className="text-center py-20 text-slate-400 lg:text-lg animate-pulse">Analyzing class definition...</div>;
    if (error) return <div className="text-center py-20 text-red-500 font-bold">{error}</div>;

    const classData = data?.classes.find((c: any) => c.name === className) as ApiClass;
    if (!classData) return <div className="text-center py-20 text-slate-500">Class {className} not found.</div>;

    // SEO Helper Data
    const methodNames = classData.methods.map(m => m.name);

    const attrDense = attrView === 'dense';
    const methodDense = viewMode === 'dense';
    const sortedAttributes = sortRows(classData.attributes, attrSort);
    const sortedMethods = sortRows(classData.methods, methodSort);
    const seoPluginName = pluginEntry?.name || pluginName || '';
    const seoPath = classPath(pluginName || '', classData.name);
    const seoDescription = classDescription(classData.name, seoPluginName, classData.description, methodNames, classData.attributes.map(a => a.name));
    const seoKeywords = [classData.name, pluginEntry?.name || '', pluginName || '', 'Class Reference', ...methodNames.slice(0, 20)];

    // Structured Data (JSON-LD)
    const structuredData = {
        "@context": "https://schema.org",
        "@type": "APIReference",
        "name": classData.name,
        "url": `${SITE_URL}${seoPath}`,
        "description": classData.description,
        "programmingLanguage": "JavaScript",
        "targetPlatform": "VCF Operations Orchestrator (vRealize Orchestrator)",
        "articleSection": "Classes",
        "about": {
            "@type": "SoftwareSourceCode",
            "name": classData.name,
            "programmingLanguage": "JavaScript"
        }
    };

    return (
        <div className="w-[95%] max-w-[1920px] mx-auto space-y-10 animate-in fade-in duration-500">
            <SEO
                title={classTitle(classData.name, seoPluginName)}
                description={seoDescription}
                path={seoPath}
                keywords={seoKeywords}
                schema={JSON.stringify(structuredData)}
            />
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <nav className="flex flex-wrap items-center gap-2 text-sm text-slate-500 dark:text-slate-400 min-w-0">
                    <Link to="/" className="hover:text-indigo-500 dark:hover:text-indigo-400">Reference</Link>
                    <ChevronRight size={14} />
                    <Link to={`/plugin/${pluginName}${versionId ? `/v/${versionId}` : ''}`} className="hover:text-indigo-500 dark:hover:text-indigo-400">
                        {pluginEntry?.name || pluginName}
                    </Link>
                    <ChevronRight size={14} />
                    <span className="text-slate-900 dark:text-white font-mono font-bold bg-slate-200 dark:bg-slate-800 px-2 py-0.5 rounded break-all">{className}</span>
                </nav>

                <a
                    href={`https://github.com/imtrinity94/modern-vroapi/blob/main/vro-doc-site/src/data/plugins/${activeVersionId}.json`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-xs font-semibold px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-lg transition-colors border border-slate-200 dark:border-slate-700 w-fit"
                >
                    <Edit3 size={14} />
                    <span>Suggest Edit</span>
                </a>
            </div>

            <header className="space-y-6">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                    <div className="flex items-start gap-5 min-w-0">
                        <div className={`p-4 rounded-2xl bg-${color}-50 dark:bg-${color}-500/10 text-${color}-600 dark:text-${color}-400 border border-${color}-100 dark:border-${color}-500/20 shadow-sm transition-transform hover:scale-105 w-20 h-20 flex items-center justify-center overflow-hidden`}>
                            {pluginMeta.image ? (
                                <img src={pluginMeta.image} alt={pluginName} className="w-full h-full object-contain" />
                            ) : (
                                PluginIcon && <PluginIcon size={48} />
                            )}
                        </div>
                        <div className="space-y-3 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                                <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full bg-${color}-50 dark:bg-${color}-500/10 text-${color}-700 dark:text-${color}-400 text-xs font-bold uppercase tracking-wider border border-${color}-100 dark:border-${color}-500/20`}>
                                    <Box size={14} /> Class Definition
                                </div>
                                <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full bg-${color}-50 dark:bg-${color}-500/10 text-${color}-700 dark:text-${color}-400 text-xs font-bold uppercase tracking-wider border border-${color}-100 dark:border-${color}-500/20`}>
                                    {pluginEntry?.name || pluginName}
                                </div>
                            </div>
                            <h1 className="text-2xl md:text-3xl font-mono font-extrabold text-slate-900 dark:text-white leading-tight break-all">
                                {classData.name}
                            </h1>
                        </div>
                    </div>
                </div>
                <div className={`bg-${color}-50/30 dark:bg-slate-900 rounded-2xl p-6 border-l-4 border-${color}-500 shadow-sm border border-${color}-100 dark:border-slate-800`}>
                    <p className="text-slate-700 dark:text-slate-300 text-base leading-relaxed">
                        {classData.description || 'No detailed documentation available for this class.'}
                    </p>
                </div>
            </header>


            {/* Attributes Section */}
            <section className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <h2 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-3">
                        <Info className="text-purple-500" /> Attributes
                    </h2>
                    {classData.attributes.length > 0 && (
                        <ViewToggle
                            label="Attributes view"
                            value={attrView}
                            onChange={(v) => { setAttrView(v as AttrView); writePref(ATTR_VIEW_KEY, v); }}
                            options={[
                                { value: 'compact', label: 'Compact', icon: <List size={14} /> },
                                { value: 'dense', label: 'Dense', icon: <AlignJustify size={14} /> },
                            ]}
                        />
                    )}
                </div>
                {classData.attributes.length > 0 ? (
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm overflow-x-auto">
                        <table className="w-full text-left border-collapse min-w-[800px]">
                            <thead>
                                <tr className="bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-[11px] uppercase tracking-widest font-black">
                                    <SortableTh label="Identifier" sortKey="name" sort={attrSort} onSort={(k) => setAttrSort(nextSort(attrSort, k))} dense={attrDense} />
                                    <SortableTh label="Type Interface" sortKey="type" sort={attrSort} onSort={(k) => setAttrSort(nextSort(attrSort, k))} dense={attrDense} />
                                    <SortableTh label="Description" sortKey="description" sort={attrSort} onSort={(k) => setAttrSort(nextSort(attrSort, k))} dense={attrDense} />
                                    <SortableTh label="Read Only" sortKey="isReadonly" sort={attrSort} onSort={(k) => setAttrSort(nextSort(attrSort, k))} dense={attrDense} className="w-32 text-center" />
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                {sortedAttributes.map((attr, i) => (
                                    <tr key={`${attr.name}-${i}`} className="hover:bg-slate-50 dark:hover:bg-indigo-500/[0.02] transition-colors group">
                                        <td className={`${attrDense ? 'px-3 py-1.5 text-[13px]' : 'p-4 text-base'} font-mono font-bold text-indigo-600 dark:text-indigo-300`}>
                                            <div className="flex items-center gap-2">
                                                {attr.name}
                                                <button
                                                    onClick={() => handleCopyAttribute(attr.name)}
                                                    className={`${attrDense ? 'p-0.5' : 'p-1'} rounded-md transition-all ${copiedAttribute === attr.name
                                                        ? 'bg-emerald-500 text-white'
                                                        : 'bg-slate-100 dark:bg-slate-800 text-slate-400 hover:text-indigo-500 border border-slate-200 dark:border-slate-700 opacity-0 group-hover:opacity-100'
                                                        }`}
                                                    title="Copy Attribute Name"
                                                >
                                                    {copiedAttribute === attr.name ? <Check size={12} /> : <Copy size={12} />}
                                                </button>
                                            </div>
                                        </td>
                                        <td className={`${attrDense ? 'px-3 py-1.5 text-[13px]' : 'p-4 text-base'} font-mono text-emerald-600 dark:text-emerald-400 whitespace-nowrap`}>
                                            <TypeReference type={attr.type} />
                                        </td>
                                        {attrDense ? (
                                            <td className="px-3 py-1.5 text-slate-600 dark:text-slate-400 text-xs w-full max-w-0">
                                                <div className="truncate" title={attr.description}>{attr.description}</div>
                                            </td>
                                        ) : (
                                            <td className="p-4 text-slate-600 dark:text-slate-400 text-sm leading-relaxed">{attr.description}</td>
                                        )}
                                        <td className={`${attrDense ? 'px-3 py-1.5' : 'p-4'} text-center align-middle`}>
                                            {attr.isReadonly ? (
                                                <span className={`text-xs font-bold text-red-600 dark:text-red-400 ${attrDense ? '' : 'bg-red-50 dark:bg-red-500/10 px-2 py-1 rounded'}`}>Yes</span>
                                            ) : (
                                                <span className={`text-xs font-bold text-emerald-600 dark:text-emerald-400 ${attrDense ? '' : 'bg-emerald-50 dark:bg-emerald-500/10 px-2 py-1 rounded'}`}>No</span>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <div className="py-8 text-center text-slate-400 dark:text-slate-600 italic border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">No attributes defined for this class.</div>
                )}
            </section>


            {/* Methods Section */}
            <section className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <h2 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-3">
                        <FunctionSquare className="text-indigo-500" /> Member Methods
                    </h2>
                    <div className="flex flex-wrap items-center gap-3">
                        {viewMode === 'detailed' && classData.methods.length > 1 && (
                            <label className="flex items-center gap-2 text-xs font-bold text-slate-500 dark:text-slate-400">
                                Sort
                                <select
                                    value={methodSort ? `${methodSort.key}:${methodSort.dir}` : ''}
                                    onChange={(e) => {
                                        const [key, dir] = e.target.value.split(':');
                                        setMethodSort(key ? { key, dir: dir as SortDir } : null);
                                    }}
                                    className="bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200"
                                >
                                    <option value="">Original order</option>
                                    <option value="name:asc">Name A-Z</option>
                                    <option value="name:desc">Name Z-A</option>
                                    <option value="returnType:asc">Return type A-Z</option>
                                    <option value="returnType:desc">Return type Z-A</option>
                                    <option value="parameters:asc">Parameters A-Z</option>
                                    <option value="parameters:desc">Parameters Z-A</option>
                                    <option value="description:asc">Description A-Z</option>
                                    <option value="description:desc">Description Z-A</option>
                                </select>
                            </label>
                        )}
                        <ViewToggle
                            label="Methods view"
                            value={viewMode}
                            onChange={(v) => { setViewMode(v as MethodView); writePref(METHOD_VIEW_KEY, v); }}
                            options={[
                                { value: 'detailed', label: 'Detailed', icon: <LayoutGrid size={14} /> },
                                { value: 'compact', label: 'Compact', icon: <List size={14} /> },
                                { value: 'dense', label: 'Dense', icon: <AlignJustify size={14} /> },
                            ]}
                        />
                    </div>
                </div>

                {classData.methods.length > 0 ? (
                    viewMode === 'detailed' ? (
                        <div className="grid grid-cols-1 gap-4">
                            {sortedMethods.map((method, i) => (
                                <div key={`${method.name}-${i}`} className="group flex flex-col md:flex-row bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl hover:border-indigo-500/50 transition-all shadow-sm overflow-hidden">
                                    <div className="md:w-80 lg:w-96 shrink-0 p-5 bg-slate-50 dark:bg-slate-800/30 border-b md:border-b-0 md:border-r border-slate-200 dark:border-slate-800 relative group">
                                        <div className="flex items-start justify-between gap-2">
                                            <h4 className="font-mono font-bold text-indigo-600 dark:text-indigo-400 text-lg break-all group-hover:text-indigo-500">{method.name}</h4>
                                            <button
                                                onClick={() => handleCopy(method)}
                                                className={`p-1.5 rounded-md transition-all ${copiedMethod === method.name
                                                    ? 'bg-emerald-500 text-white'
                                                    : 'bg-white dark:bg-slate-700 text-slate-400 hover:text-indigo-500 border border-slate-200 dark:border-slate-600 shadow-sm opacity-0 group-hover:opacity-100'
                                                    }`}
                                                title="Copy JS Signature"
                                            >
                                                {copiedMethod === method.name ? <Check size={14} /> : <Copy size={14} />}
                                            </button>
                                        </div>
                                        <div className="mt-3 text-xs font-black uppercase tracking-wider text-slate-400 dark:text-slate-600">Return Type</div>
                                        <div className="font-mono text-sm text-orange-600 dark:text-orange-400 bg-orange-50 dark:bg-orange-500/10 border border-orange-200 dark:border-orange-500/20 px-3 py-1 rounded inline-block mt-2 truncate max-w-full">
                                            <TypeReference type={method.returnType} />
                                        </div>
                                    </div>
                                    <div className="flex-1 p-5 space-y-3">
                                        <div className="flex gap-2">
                                            <div className="min-w-[14px] pt-1 text-slate-300 dark:text-slate-600"><ChevronRight size={14} /></div>
                                            <p className="text-slate-700 dark:text-slate-300 text-sm leading-relaxed">
                                                {method.description || 'No method documentation.'}
                                            </p>
                                        </div>
                                        {method.parameters && (
                                            <div className="ml-6 p-5 rounded-xl bg-slate-50 dark:bg-black/20 border border-slate-100 dark:border-slate-800">
                                                <div className="text-xs font-black tracking-widest text-slate-400 dark:text-slate-600 uppercase mb-3">Parameters</div>
                                                <div className="font-mono text-sm text-emerald-600 dark:text-emerald-500 leading-normal">{method.parameters}</div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm overflow-x-auto">
                            <table className="w-full text-left border-collapse min-w-[800px]">
                                <thead>
                                    <tr className="bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-[11px] uppercase tracking-widest font-black">
                                        <SortableTh label="Method Name" sortKey="name" sort={methodSort} onSort={(k) => setMethodSort(nextSort(methodSort, k))} dense={methodDense} className="whitespace-nowrap" />
                                        <SortableTh label="Return Type" sortKey="returnType" sort={methodSort} onSort={(k) => setMethodSort(nextSort(methodSort, k))} dense={methodDense} className="whitespace-nowrap" />
                                        <SortableTh label="Parameters" sortKey="parameters" sort={methodSort} onSort={(k) => setMethodSort(nextSort(methodSort, k))} dense={methodDense} />
                                        <SortableTh label="Description" sortKey="description" sort={methodSort} onSort={(k) => setMethodSort(nextSort(methodSort, k))} dense={methodDense} />
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                    {sortedMethods.map((method, i) => (
                                        <tr key={`${method.name}-${i}`} className="hover:bg-slate-50 dark:hover:bg-indigo-500/[0.02] transition-colors group">
                                            <td className={`${methodDense ? 'px-3 py-1.5' : 'p-4'} align-top whitespace-nowrap`}>
                                                <div className={`flex items-center ${methodDense ? 'gap-2' : 'gap-3'}`}>
                                                    <span className={`font-mono font-bold text-indigo-600 dark:text-indigo-400 ${methodDense ? 'text-[13px]' : 'text-base'}`}>{method.name}</span>
                                                    <button
                                                        onClick={() => handleCopy(method)}
                                                        className={`${methodDense ? 'p-0.5' : 'p-1'} rounded-md transition-all ${copiedMethod === method.name
                                                            ? 'bg-emerald-500 text-white'
                                                            : 'bg-slate-100 dark:bg-slate-800 text-slate-400 hover:text-indigo-500 border border-slate-200 dark:border-slate-700 opacity-0 group-hover:opacity-100'
                                                            }`}
                                                        title="Copy JS Signature"
                                                    >
                                                        {copiedMethod === method.name ? <Check size={12} /> : <Copy size={12} />}
                                                    </button>
                                                </div>
                                            </td>
                                            <td className={`${methodDense ? 'px-3 py-1.5' : 'p-4'} align-top whitespace-nowrap`}>
                                                {methodDense ? (
                                                    <span className="font-mono text-[13px] text-orange-600 dark:text-orange-400 inline-block">
                                                        <TypeReference type={method.returnType} />
                                                    </span>
                                                ) : (
                                                    <span className="font-mono text-sm text-orange-600 dark:text-orange-400 bg-orange-50 dark:bg-orange-500/10 border border-orange-200 dark:border-orange-500/20 px-2 py-0.5 rounded inline-block">
                                                        <TypeReference type={method.returnType} />
                                                    </span>
                                                )}
                                            </td>
                                            {methodDense ? (
                                                <td className="px-3 py-1.5 align-top">
                                                    <div className="font-mono text-xs text-emerald-600 dark:text-emerald-500 truncate max-w-[12rem] xl:max-w-xs" title={method.parameters || ''}>
                                                        {method.parameters || '-'}
                                                    </div>
                                                </td>
                                            ) : (
                                                <td className="p-4 align-top max-w-2xl">
                                                    <div className="font-mono text-sm text-emerald-600 dark:text-emerald-500 leading-normal break-words">
                                                        {method.parameters || '-'}
                                                    </div>
                                                </td>
                                            )}
                                            {methodDense ? (
                                                <td className="px-3 py-1.5 text-slate-600 dark:text-slate-400 text-xs align-top w-full max-w-0">
                                                    <div className="truncate" title={method.description || ''}>{method.description || 'No documentation.'}</div>
                                                </td>
                                            ) : (
                                                <td className="p-4 text-slate-600 dark:text-slate-400 text-sm leading-relaxed align-top">
                                                    {method.description || 'No documentation.'}
                                                </td>
                                            )}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )
                ) : (
                    <div className="py-8 text-center text-slate-400 dark:text-slate-600 italic border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">Invokable methods are not available for this component.</div>
                )}
            </section>

            {/* Cross-Reference Sections */}
            {classXref && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6 border-t border-slate-200 dark:border-slate-800">
                    {/* Reference (Used By) Section */}
                    {classXref.u && classXref.u.length > 0 && (
                        <section className="space-y-3">
                            <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                                <LinkIcon className="text-blue-500" size={18} />
                                Reference <span className="text-sm font-normal text-slate-500">({classXref.u.length} usages)</span>
                            </h2>
                            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm max-h-60 overflow-y-auto custom-scrollbar p-2">
                                {classXref.u.map((sig: string) => (
                                    <MethodLink key={sig} signature={sig} />
                                ))}
                            </div>
                        </section>
                    )}

                    {/* Returned By Section */}
                    {classXref.r && classXref.r.length > 0 && (
                        <section className="space-y-3">
                            <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                                <ArrowLeftCircle className="text-purple-500" size={18} />
                                Returned By <span className="text-sm font-normal text-slate-500">({classXref.r.length} sources)</span>
                            </h2>
                            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm max-h-60 overflow-y-auto custom-scrollbar p-2">
                                {classXref.r.map((sig: string) => (
                                    <MethodLink key={sig} signature={sig} />
                                ))}
                            </div>
                        </section>
                    )}
                </div>
            )}
        </div>
    );
};

export default ClassView;
