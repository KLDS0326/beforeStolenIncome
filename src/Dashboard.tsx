import React, { useState, useMemo } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { TrendingUp, Wallet, ArrowRight, DollarSign, Activity, PieChart as PieIcon, CreditCard, Plus, Trash2, Edit2, Save } from 'lucide-react';

// --- Components ---
const Card = ({ children, className = "" }: { children: React.ReactNode, className?: string }) => (
    <div className={`bg-slate-800 rounded-xl border border-slate-700 p-6 shadow-lg ${className}`}>
        {children}
    </div>
);

const KPICard = ({ title, amount, subtext, icon: Icon, colorClass }: any) => (
    <Card className="relative overflow-hidden group hover:border-slate-600 transition-colors">
        <div className="flex justify-between items-start z-10 relative">
            <div>
                <h3 className="text-slate-400 text-sm font-medium mb-1">{title}</h3>
                <p className="text-2xl font-bold text-white tracking-tight">
                    {amount.toLocaleString()} <span className="text-sm font-normal text-slate-500">KRW</span>
                </p>
                {subtext && <p className={`text-xs mt-2 ${colorClass}`}>{subtext}</p>}
            </div>
            <div className={`p-3 rounded-lg bg-opacity-10 ${colorClass.replace('text-', 'bg-')}`}>
                <Icon className={`w-6 h-6 ${colorClass}`} />
            </div>
        </div>
    </Card>
);

// --- Types ---
interface DetailItem {
    id: string;
    name: string;
    targetRatio: number; // % relative to parent Item
}

interface SubItem {
    id: string;
    name: string;
    targetRatio: number; // % relative to category
    details?: DetailItem[];
}

interface PortfolioCategory {
    id: string;
    name: string;
    ratio: number; // % of total savings
    color: string;
    items: SubItem[];
}

interface MonthlyLog {
    id: string;
    year: number; // Support multi-year tracking
    month: number;
    income: number;
    spending: number;
    allocations: Record<string, number>; // subItemId -> amount
}

const Dashboard = () => {
    // --- 1. Global State ---
    const [activeTab, setActiveTab] = useState<'plan' | 'track' | 'settings'>('plan');
    const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());

    // Financial Basics (Per Year)
    const [yearData, setYearData] = useState<Record<number, { income: number, spending: number }>>(() => {
        const saved = localStorage.getItem('assetArchitect_yearData');
        return saved ? JSON.parse(saved) : {
            2026: { income: 160000000, spending: 24000000 },
        };
    });

    React.useEffect(() => {
        localStorage.setItem('assetArchitect_yearData', JSON.stringify(yearData));
    }, [yearData]);

    const annualIncome = yearData[selectedYear]?.income || 0;
    const annualSpending = yearData[selectedYear]?.spending || 0;

    const setAnnualIncome = (val: number) => {
        setYearData(prev => ({
            ...prev,
            [selectedYear]: { ...prev[selectedYear], income: val }
        }));
    };

    const setAnnualSpending = (val: number) => {
        setYearData(prev => ({
            ...prev,
            [selectedYear]: { ...prev[selectedYear], spending: val }
        }));
    };

    // Portfolio Structure (Customizable)
    const [portfolio, setPortfolio] = useState<PortfolioCategory[]>(() => {
        const saved = localStorage.getItem('assetArchitect_portfolio');
        if (saved) return JSON.parse(saved);
        return [
            {
                id: 'long', name: 'Long-term', ratio: 45.6, color: '#3b82f6',
                items: [
                    { id: 'loans', name: 'Loans (APT)', targetRatio: 58.1, details: [] },
                    { id: 'stock', name: 'Employee Stock', targetRatio: 12.9, details: [] },
                    { id: 'irp', name: 'IRP', targetRatio: 29.0, details: [] }
                ]
            },
            {
                id: 'mid', name: 'Mid-term', ratio: 29.4, color: '#10b981',
                items: [
                    { id: 'isa', name: 'ISA', targetRatio: 100, details: [] }
                ]
            },
            {
                id: 'short', name: 'Short-term', ratio: 25.0, color: '#8b5cf6',
                items: [
                    { id: 'jcorp', name: 'Investment (J-Corp)', targetRatio: 57.7, details: [] }
                ]
            }
        ];
    });

    React.useEffect(() => {
        localStorage.setItem('assetArchitect_portfolio', JSON.stringify(portfolio));
    }, [portfolio]);

    // Monthly Logs (Tracking)
    // Monthly Logs (Tracking)
    const [monthlyLogs, setMonthlyLogs] = useState<MonthlyLog[]>(() => {
        const saved = localStorage.getItem('assetArchitect_logs');
        return saved ? JSON.parse(saved) : [];
    });

    // Persist logs whenever they change
    React.useEffect(() => {
        localStorage.setItem('assetArchitect_logs', JSON.stringify(monthlyLogs));
    }, [monthlyLogs]);

    const [currentMonthInput, setCurrentMonthInput] = useState({
        month: 1,
        income: 0,
        spending: 0,
        allocations: {} as Record<string, number>
    });

    // Load data when month/year changes
    React.useEffect(() => {
        const savedLog = monthlyLogs.find(l => l.year === selectedYear && l.month === currentMonthInput.month);
        if (savedLog) {
            setCurrentMonthInput({
                month: savedLog.month,
                income: savedLog.income,
                spending: savedLog.spending,
                allocations: savedLog.allocations || {}
            });
        } else {
            // Reset to clean state if no log exists
            setCurrentMonthInput(prev => ({
                month: prev.month,
                income: 0,
                spending: 0,
                allocations: {}
            }));
        }
    }, [currentMonthInput.month, selectedYear, monthlyLogs]);

    // J-Corp Slider (Simulation)
    const [yieldRate, setYieldRate] = useState<number>(() => {
        const saved = localStorage.getItem('assetArchitect_yieldRate');
        return saved ? Number(saved) : 5.0;
    });

    React.useEffect(() => {
        localStorage.setItem('assetArchitect_yieldRate', yieldRate.toString());
    }, [yieldRate]);

    // View Control
    const [chartView, setChartView] = useState<'Category' | 'Item' | 'Detail'>('Category');

    // --- 2. Derived Calculations ---
    const targetSavings = useMemo(() => Math.max(0, annualIncome - annualSpending), [annualIncome, annualSpending]);

    // Filter logs for selected year
    const filteredMonthlyLogs = useMemo(() => monthlyLogs.filter(log => log.year === selectedYear), [monthlyLogs, selectedYear]);
    const totalAccumulated = useMemo(() => filteredMonthlyLogs.reduce((sum, log) => sum + (log.income - log.spending), 0), [filteredMonthlyLogs]);
    const progress = useMemo(() => targetSavings > 0 ? (totalAccumulated / targetSavings) * 100 : 0, [totalAccumulated, targetSavings]);

    // Calculated Allocations (Plan)
    const categoryAllocations = useMemo(() => {
        return portfolio.map(cat => ({
            ...cat,
            amount: targetSavings * (cat.ratio / 100),
            items: cat.items.map(item => ({
                ...item,
                amount: (targetSavings * (cat.ratio / 100)) * (item.targetRatio / 100)
            }))
        }));
    }, [portfolio, targetSavings]);

    const jCorpItem = categoryAllocations.find(c => c.id === 'short')?.items.find(i => i.id === 'jcorp');
    const jCorpAmount = jCorpItem?.amount || 0;
    const dividends = jCorpAmount * (yieldRate / 100);

    // --- 3. Handlers ---
    const formatNumber = (num: number) => num.toLocaleString(undefined, { maximumFractionDigits: 0 });

    // Update Portfolio (Ratio/CRUD) handlers
    const handleUpdateCategoryRatio = (id: string, newRatio: number) => {
        // Enforce 0-100 range (Individual item limit)
        const validRatio = Math.max(0, Math.min(100, newRatio));

        setPortfolio(prev => {
            const others = prev.filter(p => p.id !== id);
            const othersTotal = others.reduce((sum, p) => sum + p.ratio, 0);
            const overflow = (validRatio + othersTotal) - 100;

            if (overflow > 0.001) {
                if (othersTotal > 0) {
                    const remainingSpace = Math.max(0, 100 - validRatio);
                    const scaleFactor = remainingSpace / othersTotal;
                    return prev.map(p => {
                        if (p.id === id) return { ...p, ratio: validRatio };
                        // Scale other items
                        return { ...p, ratio: p.ratio * scaleFactor };
                    });
                } else {
                    // Others are 0, so validRatio effectively capped at 100
                    return prev.map(p => p.id === id ? { ...p, ratio: Math.min(100, validRatio) } : p);
                }
            }

            // No overflow, just update target
            return prev.map(p => p.id === id ? { ...p, ratio: validRatio } : p);
        });
    };

    const handleUpdateSubItemRatio = (categoryId: string, itemId: string, newRatio: number) => {
        const category = portfolio.find(p => p.id === categoryId);
        if (!category) return;

        const validRatio = Math.max(0, Math.min(100, newRatio));

        setPortfolio(prev => prev.map(p => {
            if (p.id === categoryId) {
                const others = p.items.filter(i => i.id !== itemId);
                const othersTotal = others.reduce((sum, i) => sum + i.targetRatio, 0);
                const overflow = (validRatio + othersTotal) - 100;

                let newItems = p.items;
                if (overflow > 0.001) {
                    if (othersTotal > 0) {
                        const remainingSpace = Math.max(0, 100 - validRatio);
                        const scaleFactor = remainingSpace / othersTotal;
                        newItems = p.items.map(i => {
                            if (i.id === itemId) return { ...i, targetRatio: validRatio };
                            return { ...i, targetRatio: i.targetRatio * scaleFactor };
                        });
                    } else {
                        newItems = p.items.map(i => i.id === itemId ? { ...i, targetRatio: Math.min(100, validRatio) } : i);
                    }
                } else {
                    newItems = p.items.map(i => i.id === itemId ? { ...i, targetRatio: validRatio } : i);
                }
                return { ...p, items: newItems };
            }
            return p;
        }));
    };

    const handleUpdateDetailRatio = (categoryId: string, itemId: string, detailId: string, newRatio: number) => {
        const category = portfolio.find(p => p.id === categoryId);
        const item = category?.items.find(i => i.id === itemId);
        if (!category || !item) return;

        const validRatio = Math.max(0, Math.min(100, newRatio));

        setPortfolio(prev => prev.map(p => {
            if (p.id === categoryId) {
                return {
                    ...p,
                    items: p.items.map(i => {
                        if (i.id === itemId) {
                            const details = i.details || [];
                            const others = details.filter(d => d.id !== detailId);
                            const othersTotal = others.reduce((sum, d) => sum + d.targetRatio, 0);
                            const overflow = (validRatio + othersTotal) - 100;

                            let newDetails = details;

                            if (overflow > 0.001) {
                                if (othersTotal > 0) {
                                    const remainingSpace = Math.max(0, 100 - validRatio);
                                    const scaleFactor = remainingSpace / othersTotal;
                                    newDetails = details.map(d => {
                                        if (d.id === detailId) return { ...d, targetRatio: validRatio };
                                        return { ...d, targetRatio: d.targetRatio * scaleFactor };
                                    });
                                } else {
                                    newDetails = details.map(d => d.id === detailId ? { ...d, targetRatio: Math.min(100, validRatio) } : d);
                                }
                            } else {
                                newDetails = details.map(d => d.id === detailId ? { ...d, targetRatio: validRatio } : d);
                            }
                            return { ...i, details: newDetails };
                        }
                        return i;
                    })
                };
            }
            return p;
        }));
    };

    // Amount-Driven Updates (Bottom-Up Consistency)
    const handleUpdateSubItemAmount = (categoryId: string, itemId: string, newAmount: number) => {
        setPortfolio(prev => prev.map(p => {
            if (p.id === categoryId) {
                const currentCatAmount = targetSavings * (p.ratio / 100);

                // 1. Calculate new Category Total logic
                // Calculate current sum of other items to preserve them
                const otherItemsSum = p.items
                    .filter(i => i.id !== itemId)
                    .reduce((sum, i) => sum + (currentCatAmount * (i.targetRatio / 100)), 0);

                const newCatAmount = otherItemsSum + newAmount;
                const newCatRatio = targetSavings > 0 ? (newCatAmount / targetSavings) * 100 : 0;

                // 2. Update Category Ratio (Auto-expand/shrink parent)

                // 3. Recalculate all item ratios relative to new parent size
                const newItems = p.items.map(i => {
                    const iAmount = i.id === itemId ? newAmount : (currentCatAmount * (i.targetRatio / 100));
                    const newTargetRatio = newCatAmount > 0 ? (iAmount / newCatAmount) * 100 : 0;
                    return { ...i, targetRatio: newTargetRatio };
                });

                return { ...p, ratio: newCatRatio, items: newItems };
            }
            return p;
        }));
    };

    const handleUpdateDetailAmount = (categoryId: string, itemId: string, detailId: string, newAmount: number) => {
        setPortfolio(prev => prev.map(p => {
            if (p.id === categoryId) {
                const currentCatAmount = targetSavings * (p.ratio / 100);


                const otherItemsSum = p.items
                    .filter(it => it.id !== itemId)
                    .reduce((sum, it) => sum + (currentCatAmount * (it.targetRatio / 100)), 0);

                const targetItem = p.items.find(i => i.id === itemId)!;
                const currentItemAmount = currentCatAmount * (targetItem.targetRatio / 100);

                const otherDetailsSum = (targetItem.details || [])
                    .filter(d => d.id !== detailId)
                    .reduce((sum, d) => sum + (currentItemAmount * (d.targetRatio / 100)), 0);

                const newItemAmount = otherDetailsSum + newAmount;
                const newCatAmount = otherItemsSum + newItemAmount;
                const newCatRatio = targetSavings > 0 ? (newCatAmount / targetSavings) * 100 : 0;

                const newItems = p.items.map(it => {
                    if (it.id === itemId) {
                        // Recalc details
                        const newDetails = (it.details || []).map(d => {
                            const dAmount = d.id === detailId ? newAmount : (currentItemAmount * (d.targetRatio / 100));
                            const dRatio = newItemAmount > 0 ? (dAmount / newItemAmount) * 100 : 0;
                            return { ...d, targetRatio: dRatio };
                        });
                        const newItRatio = newCatAmount > 0 ? (newItemAmount / newCatAmount) * 100 : 0;
                        return { ...it, targetRatio: newItRatio, details: newDetails };
                    } else {
                        // Maintain Other Item Amount
                        const itAmount = currentCatAmount * (it.targetRatio / 100);
                        const newItRatio = newCatAmount > 0 ? (itAmount / newCatAmount) * 100 : 0;
                        return { ...it, targetRatio: newItRatio };
                    }
                });

                return { ...p, ratio: newCatRatio, items: newItems };
            }
            return p;
        }));
    };

    // Save Feedback State
    const [saveStatus, setSaveStatus] = useState<'idle' | 'saved'>('idle');

    const handleMonthlySubmit = () => {
        const totalIncome = Object.values(currentMonthInput.allocations).reduce((a, b) => a + b, 0);
        const newLog: MonthlyLog = {
            id: Date.now().toString(),
            year: selectedYear,
            month: currentMonthInput.month,
            income: totalIncome,
            spending: currentMonthInput.spending,
            allocations: currentMonthInput.allocations
        };
        // Remove existing log for same month/year if exists, then add new one
        setMonthlyLogs(prev => [...prev.filter(l => !(l.month === newLog.month && l.year === newLog.year)), newLog]);

        // Show feedback
        setSaveStatus('saved');
        setTimeout(() => setSaveStatus('idle'), 2000);
    };

    // --- Render Helpers ---
    const renderPlanView = () => (
        <div className="space-y-8 animate-in fade-in duration-500">
            {/* KPI Row */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <KPICard title="Total Income" amount={annualIncome} subtext="Annual Goal" icon={Wallet} colorClass="text-blue-400" />
                <KPICard title="Spending Limit" amount={annualSpending} subtext="Annual Budget" icon={CreditCard} colorClass="text-red-400" />
                <KPICard title="Target Savings" amount={targetSavings} subtext={`${((targetSavings / annualIncome) * 100).toFixed(1)}% Rate`} icon={TrendingUp} colorClass="text-emerald-400" />
            </div>

            {/* Charts & Tables */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <Card className="lg:col-span-1 h-[450px] flex flex-col">
                    <div className="flex flex-col sm:flex-row justify-between items-start mb-4 gap-2">
                        <h3 className="text-lg font-semibold text-white flex items-center">
                            <PieIcon className="w-5 h-5 mr-2 text-cyan-400" /> Allocation
                        </h3>
                        {/* 3-Layer Tab Controller */}
                        <div className="flex flex-wrap bg-slate-900 rounded-lg p-1 border border-slate-700 w-full sm:w-auto">
                            {(['Category', 'Item', 'Detail'] as const).map((view) => (
                                <button
                                    key={view}
                                    onClick={() => setChartView(view)}
                                    className={`px-2 py-1 text-xs font-medium rounded transition-all flex-1 sm:flex-none text-center ${chartView === view ? 'bg-slate-700 text-white shadow' : 'text-slate-500 hover:text-slate-300'}`}
                                >
                                    {view}
                                </button>
                            ))}
                        </div>
                    </div>

                    <ResponsiveContainer width="100%" height="80%">
                        {(() => {
                            const chartData = (() => {
                                const data = (() => {
                                    if (chartView === 'Category') return categoryAllocations;

                                    if (chartView === 'Item') {
                                        return categoryAllocations.flatMap(c => c.items.map(i => ({
                                            name: i.name,
                                            amount: i.amount,
                                            color: c.color
                                        })));
                                    }

                                    if (chartView === 'Detail') {
                                        return categoryAllocations.flatMap(c => c.items.flatMap(i => {
                                            if (i.details && i.details.length > 0) {
                                                return i.details.map(d => ({
                                                    name: d.name,
                                                    amount: i.amount * (d.targetRatio / 100),
                                                    color: c.color
                                                }));
                                            }
                                            return [{
                                                name: i.name,
                                                amount: i.amount,
                                                color: c.color
                                            }];
                                        }));
                                    }
                                    return [];
                                })();

                                // Add Unallocated segment if total is less than targetSavings
                                const currentTotal = data.reduce((sum, item) => sum + item.amount, 0);
                                if (currentTotal < targetSavings) {
                                    return [
                                        ...data,
                                        { name: 'Unallocated', amount: targetSavings - currentTotal, color: '#334155' }
                                    ];
                                }
                                return data;
                            })();

                            return (
                                <PieChart>
                                    <Pie
                                        data={chartData}
                                        innerRadius={60}
                                        outerRadius={80}
                                        paddingAngle={2}
                                        dataKey="amount"
                                        label={({ percent }: { percent?: number }) => `${((percent || 0) * 100).toFixed(0)}%`}
                                        labelLine={false}
                                    >
                                        {chartData.map((entry, index) => <Cell key={index} fill={entry.color || '#8884d8'} stroke="none" />)}
                                    </Pie>
                                    <Tooltip
                                        contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155' }}
                                        formatter={(val: number | undefined) => val ? formatNumber(val) : ''}
                                    />
                                    <Legend verticalAlign="bottom" height={36} iconType="circle" />
                                </PieChart>
                            );
                        })()}
                    </ResponsiveContainer>
                </Card>

                <Card className="lg:col-span-2 h-[400px] flex flex-col">
                    <div className="flex justify-between items-center mb-4">
                        <h3 className="text-lg font-semibold text-white flex items-center">
                            <Activity className="w-5 h-5 mr-2 text-cyan-400" /> Portfolio Strategy
                        </h3>
                        <button onClick={() => setActiveTab('settings')} className="text-sm text-slate-400 hover:text-white flex items-center">
                            <Edit2 className="w-4 h-4 mr-1" /> Edit
                        </button>
                    </div>
                    <div className="overflow-y-auto flex-1">
                        <table className="w-full text-left text-sm text-slate-400">
                            <thead className="text-xs uppercase bg-slate-700/50 text-slate-300">
                                <tr>
                                    <th className="px-4 py-3">Category / Item</th>
                                    <th className="px-4 py-3 text-right">Ratio</th>
                                    <th className="px-4 py-3 text-right">Target Amount</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-700">
                                {categoryAllocations.map(cat => (
                                    <React.Fragment key={cat.id}>
                                        <tr className="bg-slate-700/20">
                                            <td className="px-4 py-3 font-bold text-white" style={{ color: cat.color }}>{cat.name}</td>
                                            <td className="px-4 py-3 text-right font-medium">{cat.ratio.toFixed(2)}%</td>
                                            <td className="px-4 py-3 text-right text-white">{formatNumber(cat.amount)}</td>
                                        </tr>
                                        {cat.items.map(item => (
                                            <tr key={item.id} className="hover:bg-slate-700/10">
                                                <td className="px-4 py-2 pl-8 flex items-center">
                                                    <div className="w-1.5 h-1.5 rounded-full mr-2 bg-slate-600"></div>
                                                    {item.name}
                                                </td>
                                                <td className="px-4 py-2 text-right text-xs opacity-70">
                                                    {item.targetRatio.toFixed(2)}% <span className="text-[10px]">(of cat)</span>
                                                </td>
                                                <td className="px-4 py-2 text-right font-mono text-slate-300">{formatNumber(item.amount)}</td>
                                            </tr>
                                        ))}
                                    </React.Fragment>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </Card>
            </div>

            {/* J-Corp Section */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <Card className="bg-gradient-to-br from-slate-800 to-indigo-900/30 border-indigo-500/30">
                    <div className="flex justify-between items-start mb-6">
                        <div>
                            <h3 className="text-xl font-bold text-white flex items-center gap-2">
                                J-Corp Asset Manager <span className="bg-indigo-500/20 text-indigo-300 text-xs px-2 py-0.5 rounded border border-indigo-500/30">Alpha</span>
                            </h3>
                            <p className="text-indigo-200 text-sm mt-1">Projected Annual Return Simulator</p>
                        </div>
                        <DollarSign className="w-8 h-8 text-indigo-400" />
                    </div>

                    <div className="space-y-6">
                        <div className="flex justify-between items-end p-4 bg-slate-900/50 rounded-lg">
                            <div>
                                <p className="text-sm text-slate-400">Invested Capital</p>
                                <p className="text-2xl font-bold text-white font-mono">{formatNumber(jCorpAmount)}</p>
                            </div>
                            <div className="text-right">
                                <p className="text-sm text-slate-400">Est. Dividends</p>
                                <p className="text-2xl font-bold text-green-400 font-mono">+{formatNumber(dividends)}</p>
                            </div>
                        </div>

                        <div>
                            <div className="flex justify-between text-sm mb-2 text-slate-300">
                                <span>Yield Rate</span>
                                <span className="text-indigo-300">{yieldRate}%</span>
                            </div>
                            <input
                                type="range" min="0" max="50" step="0.5"
                                value={yieldRate} onChange={(e) => setYieldRate(parseFloat(e.target.value))}
                                className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                            />
                        </div>
                    </div>
                </Card>

                <Card>
                    {/* Objective Accounts (Short-term Remainder) */}
                    <div className="flex justify-between items-center mb-6">
                        <h3 className="text-lg font-semibold text-white flex items-center">
                            <ArrowRight className="w-5 h-5 mr-2 text-cyan-400" />
                            Short-term Objectives
                        </h3>
                        <div className="text-xs text-slate-400 bg-slate-700/50 px-2 py-1 rounded">
                            Purpose Accounts
                        </div>
                    </div>

                    {/* Summary Header */}
                    <div className="flex justify-between items-end mb-6 p-4 bg-slate-700/20 rounded-lg">
                        <div>
                            {(() => {
                                // Calculate objective totals

                                const objItems = categoryAllocations.find(c => c.id === 'short')?.items.filter(i => i.id !== 'jcorp') || [];
                                const objTotal = objItems.reduce((sum, i) => sum + i.amount, 0);

                                return (
                                    <>
                                        <span className="text-sm text-slate-400">Total Objectives</span>
                                        <div className="flex items-baseline gap-2">
                                            <span className="text-2xl font-bold text-white font-mono">
                                                {formatNumber(objTotal)}
                                            </span>
                                            <span className="text-xs text-slate-500">KRW</span>
                                        </div>
                                    </>
                                );
                            })()}
                        </div>
                    </div>

                    {/* List of Objective Accounts */}
                    <div className="space-y-3 mb-6 max-h-[160px] overflow-y-auto pr-1">
                        {categoryAllocations.find(c => c.id === 'short')?.items.filter(i => i.id !== 'jcorp').map((item) => (
                            <div key={item.id} className="group flex flex-col p-3 bg-slate-900/40 hover:bg-slate-900/60 rounded-lg border border-transparent hover:border-slate-700 transition-all">
                                <div className="flex justify-between items-center mb-2">
                                    <div className="flex items-center gap-3">
                                        <div className="w-1 h-8 rounded bg-cyan-500/50"></div>
                                        <div>
                                            <p className="font-medium text-slate-200 text-sm">{item.name}</p>
                                            <p className="text-xs text-slate-500">{item.targetRatio.toFixed(1)}%</p>
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <div className="flex items-center gap-3">
                                            <span className="font-mono font-bold text-white">{formatNumber(item.amount)}</span>
                                            <button
                                                onClick={() => {
                                                    const shortCat = portfolio.find(p => p.id === 'short');
                                                    if (shortCat) {
                                                        const newItems = shortCat.items.filter(i => i.id !== item.id);
                                                        setPortfolio(portfolio.map(p => p.id === 'short' ? { ...p, items: newItems } : p));
                                                    }
                                                }}
                                                className="text-slate-600 hover:text-red-400 p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </div>
                                </div>
                                {/* Show Details if any */}
                                {item.details && item.details.length > 0 && (
                                    <div className="pl-6 space-y-1.5 border-l border-slate-700/50 ml-1.5 mt-2 pt-2">
                                        {item.details.map(detail => (
                                            <div key={detail.id} className="flex justify-between items-center text-xs">
                                                <span className="text-slate-400 font-medium">{detail.name}</span>
                                                <span className="font-mono text-slate-300">{formatNumber(item.amount * (detail.targetRatio / 100))} <span className="text-[10px] text-slate-600">KRW</span></span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        ))}
                        {(!categoryAllocations.find(c => c.id === 'short')?.items.filter(i => i.id !== 'jcorp').length) && (
                            <div className="text-center py-6 text-slate-500 text-sm border border-dashed border-slate-700 rounded-lg">
                                No objective accounts added.
                            </div>
                        )}
                    </div>

                </Card>
            </div>
        </div>
    );

    const renderTrackView = () => {
        const currentNetSavings = Math.max(0, currentMonthInput.income - currentMonthInput.spending);

        // Helper to get current allocation value safely
        const getAlloc = (id: string) => currentMonthInput.allocations[id] || 0;

        // Recursive calculator for real-time totals in the input view
        const getCategoryActual = (cat: PortfolioCategory) => {
            return cat.items.reduce((sum, item) => sum + getItemActual(item), 0);
        };
        const getItemActual = (item: SubItem) => {
            if (item.details && item.details.length > 0) {
                return item.details.reduce((sum, d) => sum + getAlloc(d.id), 0);
            }
            return getAlloc(item.id);
        };

        return (
            <div className="space-y-8 animate-in slide-in-from-right-4 duration-500">
                {/* 1. Monthly Input & KPIs */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    <Card className="lg:col-span-1">
                        <h3 className="text-lg font-bold text-white mb-6 border-b border-slate-700 pb-4">Monthly Ledger</h3>
                        <div className="space-y-6">
                            <div>
                                <label className="block text-xs text-slate-500 uppercase font-bold mb-2">Month</label>
                                <div className="grid grid-cols-4 gap-2">
                                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(m => (
                                        <button
                                            key={m}
                                            onClick={() => setCurrentMonthInput({ ...currentMonthInput, month: m })}
                                            className={`py-2 rounded-lg text-sm font-bold transition-all ${currentMonthInput.month === m ? 'bg-cyan-500 text-white shadow-lg shadow-cyan-500/20' : 'bg-slate-800 text-slate-400 hover:bg-slate-700'}`}
                                        >
                                            {m}월
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <div className="space-y-4">
                                <div className="bg-slate-900/50 p-4 rounded-xl border border-slate-700/50">
                                    <label className="block text-xs text-slate-500 font-bold mb-1">Total Income</label>
                                    <div className="flex items-center gap-2">
                                        <input
                                            type="text"
                                            value={Object.values(currentMonthInput.allocations).reduce((a, b) => a + b, 0).toLocaleString()}
                                            readOnly
                                            className="w-full bg-transparent text-xl font-bold text-white outline-none placeholder-slate-700 cursor-not-allowed opacity-70"
                                            placeholder="0"
                                        />
                                        <span className="text-sm text-slate-500">KRW</span>
                                    </div>
                                </div>
                                <div className="bg-slate-900/50 p-4 rounded-xl border border-slate-700/50">
                                    <label className="block text-xs text-slate-500 font-bold mb-1">Total Spending</label>
                                    <div className="flex items-center gap-2">
                                        <input
                                            type="text"
                                            value={currentMonthInput.spending.toLocaleString()}
                                            onChange={(e) => {
                                                const val = Number(e.target.value.replace(/,/g, ''));
                                                if (!isNaN(val)) setCurrentMonthInput({ ...currentMonthInput, spending: val });
                                            }}
                                            className="w-full bg-transparent text-xl font-bold text-white outline-none placeholder-slate-700"
                                            placeholder="0"
                                        />
                                        <span className="text-sm text-slate-500">KRW</span>
                                    </div>
                                </div>
                            </div>

                            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
                                <div className="flex justify-between items-center">
                                    <span className="text-emerald-400 font-bold text-sm">Net Savings</span>
                                    <span className="text-xl font-bold text-emerald-400">{formatNumber(currentNetSavings)}</span>
                                </div>
                            </div>

                        </div>
                    </Card>

                    {/* 2. Portfolio Actuals Input */}
                    <Card className="lg:col-span-2">
                        <div className="flex justify-between items-center mb-6 border-b border-slate-700 pb-4">
                            <h3 className="text-lg font-bold text-white">Actual Allocation</h3>
                            <button
                                onClick={handleMonthlySubmit}
                                className={`flex items-center gap-2 px-6 py-2 font-bold rounded-full shadow-lg transition-all transform active:scale-95 ${saveStatus === 'saved' ? 'bg-green-500 text-white' : 'bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 text-white hover:scale-105'}`}
                            >
                                <Save className="w-4 h-4" /> {saveStatus === 'saved' ? 'Saved!' : 'Save Record'}
                            </button>
                        </div>

                        <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2 custom-scrollbar">
                            {portfolio.map(cat => {
                                const catActual = getCategoryActual(cat);
                                return (
                                    <div key={cat.id} className="bg-slate-800/40 rounded-2xl border border-slate-700/50 overflow-hidden">
                                        {/* Category Header */}
                                        <div className="px-6 py-4 flex items-center justify-between bg-slate-800/60">
                                            <div className="flex items-center gap-3">
                                                <div className="w-3 h-3 rounded-full shadow-[0_0_10px]" style={{ backgroundColor: cat.color, boxShadow: `0 0 10px ${cat.color}` }}></div>
                                                <span className="font-bold text-slate-200">{cat.name}</span>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <span className="text-sm text-slate-500">Actual:</span>
                                                <span className="font-mono font-bold text-cyan-400">{catActual.toLocaleString()}</span>
                                            </div>
                                        </div>

                                        {/* Items List */}
                                        <div className="p-4 space-y-2">
                                            {cat.items.map(item => {
                                                const hasDetails = item.details && item.details.length > 0;
                                                const itemActual = getItemActual(item);

                                                return (
                                                    <div key={item.id} className="bg-slate-900/40 rounded-xl p-3 border border-slate-700/30">
                                                        <div className="flex items-center justify-between mb-2">
                                                            <div className="flex items-center gap-2">
                                                                <div className="w-1 h-4 bg-slate-600 rounded-full"></div>
                                                                <span className="text-sm font-medium text-slate-300">{item.name}</span>
                                                            </div>
                                                            {hasDetails ? (
                                                                <span className="text-xs font-mono text-slate-400">{itemActual.toLocaleString()} KRW</span>
                                                            ) : (
                                                                // Leaf Item Input
                                                                <div className="flex items-center gap-2 bg-slate-800 rounded px-2 py-1 border border-slate-700 focus-within:border-cyan-500">
                                                                    <input
                                                                        type="text"
                                                                        value={getAlloc(item.id).toLocaleString()}
                                                                        onChange={(e) => {
                                                                            const val = Number(e.target.value.replace(/,/g, ''));
                                                                            if (!isNaN(val)) {
                                                                                setCurrentMonthInput(prev => ({
                                                                                    ...prev,
                                                                                    allocations: { ...prev.allocations, [item.id]: val }
                                                                                }));
                                                                            }
                                                                        }}
                                                                        className="w-24 bg-transparent text-right text-sm text-white outline-none font-mono"
                                                                        placeholder="0"
                                                                    />
                                                                    <span className="text-xs text-slate-500">KRW</span>
                                                                </div>
                                                            )}
                                                        </div>

                                                        {/* Details Inputs (if any) */}
                                                        {hasDetails && (
                                                            <div className="pl-6 space-y-2 mt-2 border-l border-slate-800 ml-2">
                                                                {item.details?.map(detail => (
                                                                    <div key={detail.id} className="flex items-center justify-between group">
                                                                        <span className="text-xs text-slate-500 group-hover:text-slate-300 transition-colors">{detail.name}</span>
                                                                        <div className="flex items-center gap-2 bg-slate-800/50 rounded px-2 py-0.5 border border-slate-700/50 focus-within:border-slate-600">
                                                                            <input
                                                                                type="text"
                                                                                value={getAlloc(detail.id).toLocaleString()}
                                                                                onChange={(e) => {
                                                                                    const val = Number(e.target.value.replace(/,/g, ''));
                                                                                    if (!isNaN(val)) {
                                                                                        setCurrentMonthInput(prev => ({
                                                                                            ...prev,
                                                                                            allocations: { ...prev.allocations, [detail.id]: val }
                                                                                        }));
                                                                                    }
                                                                                }}
                                                                                className="w-20 bg-transparent text-right text-xs text-slate-300 outline-none font-mono"
                                                                                placeholder="0"
                                                                            />
                                                                            <span className="text-[10px] text-slate-600">KRW</span>
                                                                        </div>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        )}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </Card>

                    {/* Progress Dashboard */}
                    <Card className="flex flex-col">
                        <h3 className="text-lg font-bold text-white mb-6 border-b border-slate-700 pb-4">Annual Progress</h3>

                        <div className="mb-8 text-center p-6 bg-slate-900/50 rounded-xl border border-slate-700">
                            <p className="text-sm text-slate-400 mb-2">Total Accumulated Savings</p>
                            <p className="text-4xl font-bold text-white mb-2">{formatNumber(totalAccumulated)}</p>
                            <div className="w-full bg-slate-700 h-4 rounded-full overflow-hidden">
                                <div className="bg-gradient-to-r from-cyan-500 to-blue-500 h-full transition-all duration-1000" style={{ width: `${Math.min(100, progress)}%` }}></div>
                            </div>
                            <p className="text-xs text-slate-500 mt-2">{progress.toFixed(1)}% of Annual Goal ({formatNumber(targetSavings)})</p>
                        </div>

                        <div className="space-y-4 flex-1 overflow-y-auto">
                            {filteredMonthlyLogs.map(log => (
                                <div key={log.id} className="p-4 bg-slate-700/20 rounded-lg flex justify-between items-center">
                                    <div>
                                        <span className="font-bold text-white bg-slate-700 px-2 py-1 rounded text-xs mr-2">{log.month}월</span>
                                        <span className="text-sm text-slate-300">Saved</span>
                                    </div>
                                    <span className="font-mono font-bold text-emerald-400">
                                        +{formatNumber(Math.max(0, log.income - log.spending))}
                                    </span>
                                </div>
                            ))}
                            {monthlyLogs.length === 0 && (
                                <div className="text-center text-slate-500 py-10">No records yet. Start by adding a monthly log.</div>
                            )}
                        </div>
                    </Card>

                    {/* Goal Achievement Progress */}
                    <Card className="lg:col-span-2 flex flex-col">
                        <h3 className="text-lg font-bold text-white mb-6 border-b border-slate-700 pb-4">Category & Item Progress</h3>

                        <div className="space-y-6 overflow-y-auto pr-2 custom-scrollbar">
                            {portfolio.map(cat => {
                                const catTarget = targetSavings * (cat.ratio / 100);
                                const catAccumulated = filteredMonthlyLogs.reduce((sum, log) => {
                                    return sum + cat.items.reduce((itemSum, item) => {
                                        if (item.details && item.details.length > 0) {
                                            return itemSum + item.details.reduce((dSum, d) => dSum + (log.allocations[d.id] || 0), 0);
                                        }
                                        return itemSum + (log.allocations[item.id] || 0);
                                    }, 0);
                                }, 0);
                                const catProgress = catTarget > 0 ? (catAccumulated / catTarget) * 100 : 0;

                                return (
                                    <div key={cat.id} className="bg-slate-800/40 rounded-3xl border border-slate-700/50 p-6 transition-all hover:bg-slate-800/60">
                                        {/* Category Progress */}
                                        <div className="flex justify-between items-end mb-2">
                                            <div className="flex items-center gap-3">
                                                <div className="w-3 h-3 rounded-full shadow-[0_0_10px]" style={{ backgroundColor: cat.color, boxShadow: `0 0 10px ${cat.color}` }}></div>
                                                <span className="text-lg font-bold text-white">{cat.name}</span>
                                            </div>
                                            <div className="text-right">
                                                <span className="font-mono text-xl font-bold" style={{ color: cat.color }}>{formatNumber(catAccumulated)}</span>
                                                <span className="text-sm text-slate-500 mx-1">/</span>
                                                <span className="font-mono text-sm text-slate-400">{formatNumber(catTarget)} KRW</span>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-4 mb-6">
                                            <div className="flex-1 bg-slate-700 h-2 rounded-full overflow-hidden">
                                                <div className="h-full transition-all duration-1000" style={{ width: `${Math.min(100, catProgress)}%`, backgroundColor: cat.color }}></div>
                                            </div>
                                            <span className="text-sm font-bold w-12 text-right" style={{ color: cat.color }}>{catProgress.toFixed(1)}%</span>
                                        </div>

                                        {/* Item Progress */}
                                        <div className="space-y-4 pl-6 border-l border-slate-700/50 ml-1.5">
                                            {cat.items.map(item => {
                                                const hasDetails = item.details && item.details.length > 0;
                                                const itemTarget = catTarget * (item.targetRatio / 100);
                                                const itemAccumulated = filteredMonthlyLogs.reduce((sum, log) => {
                                                    if (hasDetails && item.details) {
                                                        return sum + item.details.reduce((dSum, d) => dSum + (log.allocations[d.id] || 0), 0);
                                                    }
                                                    return sum + (log.allocations[item.id] || 0);
                                                }, 0);
                                                const itemProgress = itemTarget > 0 ? (itemAccumulated / itemTarget) * 100 : 0;

                                                return (
                                                    <div key={item.id} className="group">
                                                        <div className="flex justify-between items-center mb-1">
                                                            <div className="flex items-center gap-2">
                                                                <div className="w-1 h-3 bg-slate-600 rounded-full"></div>
                                                                <span className="text-sm font-medium text-slate-300">{item.name}</span>
                                                            </div>
                                                            <div className="text-right">
                                                                <span className="font-mono font-medium text-slate-200 text-sm">{formatNumber(itemAccumulated)}</span>
                                                                <span className="text-xs text-slate-600 mx-1">/</span>
                                                                <span className="font-mono text-xs text-slate-500">{formatNumber(itemTarget)}</span>
                                                            </div>
                                                        </div>
                                                        <div className="flex items-center gap-3">
                                                            <div className="flex-1 bg-slate-800 h-1.5 rounded-full overflow-hidden">
                                                                <div className="h-full bg-slate-400 transition-all duration-1000 group-hover:bg-slate-300" style={{ width: `${Math.min(100, itemProgress)}%` }}></div>
                                                            </div>
                                                            <span className="text-xs font-bold text-slate-400 w-10 text-right">{itemProgress.toFixed(1)}%</span>
                                                        </div>
                                                        {/* Detail Progress */}
                                                        {hasDetails && (
                                                            <div className="mt-3 pl-4 space-y-3 border-l border-slate-800 ml-1">
                                                                {item.details!.map((detail) => {
                                                                    const detailTarget = itemTarget * (detail.targetRatio / 100);
                                                                    const detailAccumulated = filteredMonthlyLogs.reduce((sum, log) => sum + (log.allocations[detail.id] || 0), 0);
                                                                    const detailProgress = detailTarget > 0 ? (detailAccumulated / detailTarget) * 100 : 0;
                                                                    return (
                                                                        <div key={detail.id} className="group/dt">
                                                                            <div className="flex justify-between items-center mb-1">
                                                                                <span className="text-xs font-medium text-slate-400">{detail.name}</span>
                                                                                <div className="text-right">
                                                                                    <span className="font-mono font-medium text-slate-300 text-xs">{formatNumber(detailAccumulated)}</span>
                                                                                    <span className="text-[10px] text-slate-600 mx-1">/</span>
                                                                                    <span className="font-mono text-[10px] text-slate-500">{formatNumber(detailTarget)}</span>
                                                                                </div>
                                                                            </div>
                                                                            <div className="flex items-center gap-3">
                                                                                <div className="flex-1 bg-slate-800/50 h-1 rounded-full overflow-hidden">
                                                                                    <div className="h-full bg-slate-500 transition-all duration-1000 group-hover/dt:bg-slate-400" style={{ width: `${Math.min(100, detailProgress)}%` }}></div>
                                                                                </div>
                                                                                <span className="text-[10px] font-bold text-slate-500 w-8 text-right">{detailProgress.toFixed(1)}%</span>
                                                                            </div>
                                                                        </div>
                                                                    );
                                                                })}
                                                            </div>
                                                        )}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </Card>
                </div >
            </div >
        );
    };

    const renderSettingsView = () => (
        <div className="max-w-4xl mx-auto animate-in fade-in duration-700 space-y-12">

            {/* Header Section */}
            <div>
                <h2 className="text-3xl font-extrabold text-white mb-2 tracking-tight">Configuration</h2>
                <p className="text-slate-400">Customize your financial goals and asset allocation strategy.</p>
            </div>

            {/* 1. Annual Goals Section - Hero Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="group relative bg-gradient-to-br from-slate-800 to-slate-900 rounded-3xl p-8 border border-slate-700 hover:border-cyan-500/50 transition-all duration-300 overflow-hidden">
                    <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:opacity-20 transition-opacity">
                        <Wallet className="w-32 h-32 text-cyan-400 transform rotate-12" />
                    </div>
                    <div className="relative z-10">
                        <label className="block text-sm font-semibold text-cyan-400 uppercase tracking-wider mb-4">Annual Income Goal</label>
                        <div className="flex items-baseline gap-2 mb-2">
                            <input
                                type="text"
                                className="w-full bg-transparent text-4xl font-bold text-white outline-none placeholder-slate-600"
                                value={formatNumber(annualIncome)}
                                onChange={(e) => setAnnualIncome(Number(e.target.value.replace(/,/g, '')))}
                            />
                            <span className="text-lg text-slate-500 font-medium">KRW</span>
                        </div>
                        <div className="h-1 w-full bg-slate-700 rounded-full mt-4 overflow-hidden">
                            <div className="h-full bg-cyan-500 w-full opacity-50"></div>
                        </div>
                    </div>
                </div>

                <div className="group relative bg-gradient-to-br from-slate-800 to-slate-900 rounded-3xl p-8 border border-slate-700 hover:border-red-500/50 transition-all duration-300 overflow-hidden">
                    <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:opacity-20 transition-opacity">
                        <CreditCard className="w-32 h-32 text-red-400 transform -rotate-12" />
                    </div>
                    <div className="relative z-10">
                        <label className="block text-sm font-semibold text-red-400 uppercase tracking-wider mb-4">Spending Limit</label>
                        <div className="flex items-baseline gap-2 mb-2">
                            <input
                                type="text"
                                className="w-full bg-transparent text-4xl font-bold text-white outline-none placeholder-slate-600"
                                value={formatNumber(annualSpending)}
                                onChange={(e) => setAnnualSpending(Number(e.target.value.replace(/,/g, '')))}
                            />
                            <span className="text-lg text-slate-500 font-medium">KRW</span>
                        </div>
                        <div className="h-1 w-full bg-slate-700 rounded-full mt-4 overflow-hidden">
                            <div className="h-full bg-red-500 w-1/3"></div>
                        </div>
                    </div>
                </div>
            </div>

            {/* 2. Portfolio Configuration - Modern List */}
            <div className="space-y-6">
                <div className="flex justify-between items-end mb-4">
                    <div>
                        <h3 className="text-xl font-bold text-white">Portfolio Mix</h3>
                        <p className="text-sm text-slate-500 mt-1">Drag sliders to adjust specific allocation ratios.</p>
                    </div>
                    <button className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium rounded-full transition-colors border border-slate-700">
                        <Plus className="w-4 h-4" /> New Category
                    </button>
                </div>

                {(() => {
                    const totalAllocatedAmount = portfolio.reduce((sum, cat) => sum + (targetSavings * (cat.ratio / 100)), 0);
                    const unallocatedAmount = targetSavings - totalAllocatedAmount;

                    return (
                        <div className="bg-slate-800/60 p-5 rounded-2xl border border-slate-700 flex flex-col md:flex-row justify-between md:items-center gap-6 shadow-lg">
                            <div className="flex items-center gap-4 w-full md:w-1/2">
                                <div className="p-3 bg-cyan-500/20 rounded-xl">
                                    <Wallet className="w-6 h-6 text-cyan-400" />
                                </div>
                                <div className="flex-1">
                                    <p className="text-xs text-slate-400 uppercase font-bold tracking-wider mb-1">Total Investable Capital</p>
                                    <div className="flex items-baseline gap-2">
                                        <span className="text-2xl font-bold text-white tracking-tight">{formatNumber(targetSavings)}</span>
                                        <span className="text-sm text-slate-500 font-medium">KRW</span>
                                    </div>
                                </div>
                            </div>

                            <div className="hidden md:block w-px h-12 bg-slate-700"></div>

                            <div className="flex items-center gap-4 w-full md:w-1/2">
                                <div className={`p-3 rounded-xl ${unallocatedAmount < -0.01 ? 'bg-red-500/20' : unallocatedAmount > 0.01 ? 'bg-emerald-500/20' : 'bg-slate-700/50'}`}>
                                    <Activity className={`w-6 h-6 ${unallocatedAmount < -0.01 ? 'text-red-400' : unallocatedAmount > 0.01 ? 'text-emerald-400' : 'text-slate-400'}`} />
                                </div>
                                <div className="flex-1">
                                    <p className="text-xs text-slate-400 uppercase font-bold tracking-wider mb-1">Unallocated Capital</p>
                                    <div className="flex items-baseline gap-2">
                                        <span className={`text-2xl font-bold tracking-tight ${unallocatedAmount < -0.01 ? 'text-red-400' : unallocatedAmount > 0.01 ? 'text-emerald-400' : 'text-white'}`}>
                                            {formatNumber(unallocatedAmount)}
                                        </span>
                                        <span className="text-sm text-slate-500 font-medium">KRW</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    );
                })()}

                <div className="grid grid-cols-1 gap-6">
                    {portfolio.map(cat => {
                        const targetSavings = annualIncome - annualSpending;
                        const catAmount = targetSavings * (cat.ratio / 100);
                        return (
                            <div key={cat.id} className="bg-slate-800/40 backdrop-blur-sm rounded-3xl border border-slate-700/50 overflow-hidden transition-all hover:bg-slate-800/60 hover:shadow-2xl hover:shadow-cyan-900/10">
                                {/* Header */}
                                <div className="p-6 flex flex-col md:flex-row md:items-center gap-6 border-b border-slate-700/50">
                                    <div className="flex items-center gap-4 min-w-[200px]">
                                        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg`} style={{ backgroundColor: `${cat.color}20` }}>
                                            <div className="w-4 h-4 rounded-full" style={{ backgroundColor: cat.color }}></div>
                                        </div>
                                        <div className="flex-1">
                                            <input
                                                value={cat.name}
                                                onChange={(e) => setPortfolio(portfolio.map(p => p.id === cat.id ? { ...p, name: e.target.value } : p))}
                                                className="bg-transparent text-xl font-bold text-white focus:outline-none w-full placeholder-slate-600"
                                            />
                                            <p className="text-xs text-slate-500 uppercase font-semibold tracking-wider">Category</p>
                                        </div>
                                    </div>

                                    <div className="flex-1 w-full xl:w-auto flex flex-col md:flex-row items-center gap-4">
                                        {/* Amount Input */}
                                        <div className="w-full md:w-auto flex flex-col">
                                            <span className="text-xs text-slate-500 font-medium mb-1">Target Amount</span>
                                            <div className="flex items-center gap-2 bg-slate-900/50 border border-slate-700 rounded-lg px-3 py-1.5 focus-within:border-cyan-500 transition-colors">
                                                <input
                                                    type="text"
                                                    value={Math.round(catAmount).toLocaleString()}
                                                    onChange={(e) => {
                                                        const val = Number(e.target.value.replace(/,/g, ''));
                                                        if (!isNaN(val) && targetSavings > 0) {
                                                            // Calculate max allowed amount: Target Savings - Sum of other categories
                                                            const otherCategoriesTotal = portfolio
                                                                .filter(p => p.id !== cat.id)
                                                                .reduce((sum, p) => sum + (targetSavings * (p.ratio / 100)), 0);

                                                            const maxAllowed = Math.max(0, targetSavings - otherCategoriesTotal);
                                                            const validVal = Math.min(val, maxAllowed);

                                                            const newRatio = (validVal / targetSavings) * 100;
                                                            handleUpdateCategoryRatio(cat.id, newRatio);
                                                        }
                                                    }}
                                                    className="bg-transparent text-white font-mono font-bold text-right outline-none w-32"
                                                />
                                                <span className="text-xs text-slate-500">KRW</span>
                                            </div>
                                        </div>

                                        {/* Ratio Controls */}
                                        <div className="flex-1 w-full">
                                            <div className="flex justify-between items-center mb-2">
                                                <span className="text-sm font-medium text-slate-300">Allocation</span>
                                                <div className="flex items-center gap-1 bg-slate-900/50 rounded-lg px-3 py-1 border border-slate-700 focus-within:border-cyan-500 transition-colors">
                                                    <input
                                                        type="number"
                                                        step="0.1"
                                                        value={Number(cat.ratio.toFixed(1))}
                                                        onChange={(e) => handleUpdateCategoryRatio(cat.id, Number(e.target.value))}
                                                        className="w-16 bg-transparent text-2xl font-bold text-white text-right outline-none font-mono"
                                                    />
                                                    <span className="text-sm text-slate-500 font-bold">%</span>
                                                </div>
                                            </div>
                                            <input
                                                type="range"
                                                min="0" max="100" step="0.1"
                                                value={cat.ratio}
                                                onChange={(e) => handleUpdateCategoryRatio(cat.id, Number(e.target.value))}
                                                className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-white"
                                                style={{ accentColor: cat.color }}
                                            />
                                        </div>
                                    </div>
                                </div>

                                {/* Sub Items */}
                                <div className="p-6 bg-slate-900/30 space-y-4">
                                    {cat.items.map(item => {
                                        const itemAmount = catAmount * (item.targetRatio / 100);
                                        return (
                                            <div key={item.id} className="group flex flex-col sm:flex-row items-center gap-4 p-3 rounded-xl hover:bg-white/5 transition-colors">
                                                <div className="flex items-center gap-3 w-full sm:w-1/3">
                                                    <div className="w-1.5 h-8 bg-slate-700 rounded-full group-hover:bg-slate-500 transition-colors"></div>
                                                    <input
                                                        value={item.name}
                                                        onChange={(e) => {
                                                            const newItems = cat.items.map(i => i.id === item.id ? { ...i, name: e.target.value } : i);
                                                            setPortfolio(portfolio.map(p => p.id === cat.id ? { ...p, items: newItems } : p));
                                                        }}
                                                        className="bg-transparent text-slate-300 focus:text-white font-medium focus:outline-none w-full"
                                                    />
                                                </div>

                                                <div className="flex-1 w-full flex flex-col items-center gap-4">
                                                    <div className="w-full flex flex-col md:flex-row items-center gap-4">
                                                        <div className="w-full md:w-auto flex items-center gap-2 bg-slate-800/50 border border-slate-700 rounded-lg px-2 py-1 focus-within:border-slate-500">
                                                            <input
                                                                type="text"
                                                                value={Math.round(itemAmount).toLocaleString()}
                                                                onChange={(e) => {
                                                                    const val = Number(e.target.value.replace(/,/g, ''));
                                                                    if (!isNaN(val)) {
                                                                        // Calculate max allowed amount for this item dynamically based on global budget
                                                                        const otherCategoriesTotal = portfolio
                                                                            .filter(p => p.id !== cat.id)
                                                                            .reduce((sum, p) => sum + (targetSavings * (p.ratio / 100)), 0);

                                                                        const globalMaxForCategory = Math.max(0, targetSavings - otherCategoriesTotal);

                                                                        // For the current category, we need to know the sum of *other* items to see how much room is left for *this* item
                                                                        // But actually, if we want to allow this item to push the category amount up to the global max,
                                                                        // we just need to ensure: (Other Items in this Cat) + (This Item) <= Global Cat Max

                                                                        const currentCatAmount = targetSavings * (cat.ratio / 100); // This is the *current* category amount, but we might expand it
                                                                        const otherItemsTotal = cat.items
                                                                            .filter(i => i.id !== item.id)
                                                                            .reduce((sum, i) => sum + (currentCatAmount * (i.targetRatio / 100)), 0);

                                                                        // The room available for this item is the Global Max for this Category minus what is already taken by other items in this category
                                                                        const maxAllowed = Math.max(0, globalMaxForCategory - otherItemsTotal);
                                                                        const validVal = Math.min(val, maxAllowed);

                                                                        handleUpdateSubItemAmount(cat.id, item.id, validVal);
                                                                    }
                                                                }}
                                                                className="w-24 bg-transparent text-slate-300 font-mono text-xs text-right outline-none"
                                                            />
                                                            <span className="text-[10px] text-slate-600">KRW</span>
                                                        </div>
                                                        <div className="flex-1 w-full flex flex-col">
                                                            <div className="flex justify-between text-xs text-slate-500 mb-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                                <span>Ratio</span>
                                                                <span>{Number(item.targetRatio.toFixed(1))}%</span>
                                                            </div>
                                                            <input
                                                                type="range"
                                                                min="0" max="100" step="0.1"
                                                                value={item.targetRatio}
                                                                onChange={(e) => handleUpdateSubItemRatio(cat.id, item.id, Number(e.target.value))}
                                                                className="w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer"
                                                            />
                                                        </div>

                                                        <div className="flex items-center gap-2 min-w-[80px] justify-end">
                                                            <div className="bg-slate-800 rounded-md px-2 py-1 flex items-center border border-slate-700 group-hover:border-slate-500">
                                                                <input
                                                                    type="number"
                                                                    step="0.1"
                                                                    value={Number(item.targetRatio.toFixed(1))}
                                                                    onChange={(e) => handleUpdateSubItemRatio(cat.id, item.id, Number(e.target.value))}
                                                                    className="w-12 bg-transparent text-white text-right outline-none font-mono text-sm"
                                                                />
                                                                <span className="text-slate-500 text-xs ml-1">%</span>
                                                            </div>
                                                            <button
                                                                onClick={() => {
                                                                    const newItems = cat.items.filter(i => i.id !== item.id);
                                                                    setPortfolio(portfolio.map(p => p.id === cat.id ? { ...p, items: newItems } : p));
                                                                }}
                                                                className="p-1.5 text-slate-600 hover:text-red-400 hover:bg-red-400/10 rounded-md transition-colors"
                                                            >
                                                                <Trash2 className="w-4 h-4" />
                                                            </button>
                                                        </div>
                                                    </div>

                                                    {/* Detail Items Level 3 */}
                                                    <div className="w-full pl-8 border-l-2 border-slate-800 space-y-2">
                                                        {item.details?.map(detail => (
                                                            <div key={detail.id} className="flex items-center gap-3 text-sm">
                                                                <div className="w-2 h-2 rounded-full bg-slate-700"></div>
                                                                <input
                                                                    value={detail.name}
                                                                    onChange={(e) => {
                                                                        const newDetails = item.details?.map(d => d.id === detail.id ? { ...d, name: e.target.value } : d);
                                                                        setPortfolio(portfolio.map(p => p.id === cat.id ? {
                                                                            ...p,
                                                                            items: p.items.map(i => i.id === item.id ? { ...i, details: newDetails } : i)
                                                                        } : p));
                                                                    }}
                                                                    className="bg-transparent text-slate-400 focus:text-cyan-400 outline-none w-full"
                                                                />
                                                                <div className="flex items-center gap-2">
                                                                    <div className="flex items-center gap-1 bg-slate-800/80 px-2 py-0.5 rounded border border-slate-700 focus-within:border-slate-500">
                                                                        <input
                                                                            type="text"
                                                                            value={Math.round(itemAmount * (detail.targetRatio / 100)).toLocaleString()}
                                                                            onChange={(e) => {
                                                                                const val = Number(e.target.value.replace(/,/g, ''));
                                                                                if (!isNaN(val)) {
                                                                                    handleUpdateDetailAmount(cat.id, item.id, detail.id, val);
                                                                                }
                                                                            }}
                                                                            className="w-16 bg-transparent text-slate-300 text-right text-xs outline-none font-mono"
                                                                        />
                                                                        <span className="text-[10px] text-slate-600">KRW</span>
                                                                    </div>
                                                                    <input
                                                                        type="number"
                                                                        step="0.1"
                                                                        value={Number(detail.targetRatio.toFixed(1))}
                                                                        onChange={(e) => handleUpdateDetailRatio(cat.id, item.id, detail.id, Number(e.target.value))}
                                                                        className="w-10 bg-slate-800 text-right text-xs rounded px-1 py-0.5 outline-none focus:ring-1 ring-cyan-500"
                                                                    />
                                                                    <span className="text-xs text-slate-600">%</span>

                                                                    <button
                                                                        onClick={() => {
                                                                            const newDetails = item.details?.filter(d => d.id !== detail.id);
                                                                            setPortfolio(portfolio.map(p => p.id === cat.id ? {
                                                                                ...p,
                                                                                items: p.items.map(i => i.id === item.id ? { ...i, details: newDetails } : i)
                                                                            } : p));
                                                                        }}
                                                                        className="text-slate-600 hover:text-red-400"
                                                                    >
                                                                        <Trash2 className="w-3 h-3" />
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        ))}
                                                        <button
                                                            onClick={() => {
                                                                const newDetail: DetailItem = { id: Date.now().toString(), name: 'New Detail', targetRatio: 0 };
                                                                const newDetails = [...(item.details || []), newDetail];
                                                                setPortfolio(portfolio.map(p => p.id === cat.id ? {
                                                                    ...p,
                                                                    items: p.items.map(i => i.id === item.id ? { ...i, details: newDetails } : i)
                                                                } : p));
                                                            }}
                                                            className="text-xs text-slate-500 hover:text-cyan-400 flex items-center gap-1 mt-2 mb-2"
                                                        >
                                                            <Plus className="w-3 h-3" /> Add Detail to {item.name}
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}

                                    <div className="pt-2">
                                        <button
                                            onClick={() => {
                                                const newItem: SubItem = { id: Date.now().toString(), name: 'New Investment Item', targetRatio: 0 };
                                                setPortfolio(portfolio.map(p => p.id === cat.id ? { ...p, items: [...p.items, newItem] } : p));
                                            }}
                                            className="group w-full py-3 border border-dashed border-slate-700 rounded-xl flex items-center justify-center gap-2 text-sm text-slate-500 hover:text-cyan-400 hover:border-cyan-500/30 hover:bg-cyan-500/5 transition-all"
                                        >
                                            <Plus className="w-4 h-4 group-hover:scale-110 transition-transform" />
                                            <span>Add Investment Item</span>
                                        </button>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            <div className="h-12"></div> {/* Bottom Spacer */}
        </div>
    );

    return (
        <div className="min-h-screen bg-slate-900 text-slate-100 p-4 lg:p-8 font-sans selection:bg-cyan-500/30">
            <div className="max-w-7xl mx-auto space-y-8">
                {/* Header */}
                <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                    <div>
                        <h1 className="text-3xl lg:text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-blue-500 to-purple-600">
                            Asset Architect {selectedYear}
                        </h1>
                        <p className="text-slate-400">Strategic Portfolio Management System</p>
                    </div>

                    <div className="flex items-center gap-4">
                        {/* Year Selector */}
                        <div className="flex bg-slate-800 rounded-lg p-1 border border-slate-700 items-center gap-1 overflow-hidden max-w-[400px]">
                            <button
                                onClick={() => {
                                    const years = Object.keys(yearData).map(Number);
                                    const minYear = Math.min(...years);
                                    const prevYear = minYear - 1;
                                    setYearData(prev => ({
                                        ...prev,
                                        [prevYear]: { ...prev[minYear] }
                                    }));
                                    setSelectedYear(prevYear);
                                }}
                                className="px-2 py-1 text-slate-500 hover:text-cyan-400 hover:bg-slate-700/50 rounded transition-colors flex-shrink-0"
                                title="Add Previous Year"
                            >
                                <Plus className="w-4 h-4" />
                            </button>

                            <div className="flex overflow-x-auto no-scrollbar gap-1 custom-scrollbar px-1 py-1 snap-x">
                                {Object.keys(yearData).map(Number).sort((a, b) => a - b).map(y => (
                                    <div
                                        key={y}
                                        className={`group relative flex items-center gap-1 px-3 py-1 text-sm font-bold rounded transition-all cursor-pointer snap-center whitespace-nowrap ${selectedYear === y ? 'bg-cyan-600 text-white shadow ring-1 ring-cyan-500' : 'text-slate-500 hover:text-slate-300 hover:bg-slate-700/30'}`}
                                        onClick={() => setSelectedYear(y)}
                                    >
                                        <span>{y}</span>
                                        {selectedYear === y && Object.keys(yearData).length > 1 && (
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    if (window.confirm(`Are you sure you want to delete data for ${y}?`)) {
                                                        const remaining = { ...yearData };
                                                        delete remaining[y];
                                                        setYearData(remaining);
                                                        const newYears = Object.keys(remaining).map(Number);
                                                        setSelectedYear(newYears.includes(y - 1) ? y - 1 : newYears[0]);
                                                    }
                                                }}
                                                className="ml-1 p-0.5 rounded-full hover:bg-red-500/20 hover:text-red-200 text-cyan-200 opacity-60 hover:opacity-100 transition-all"
                                                title="Delete Year"
                                            >
                                                <Trash2 className="w-3 h-3" />
                                            </button>
                                        )}
                                    </div>
                                ))}
                            </div>

                            <button
                                onClick={() => {
                                    const years = Object.keys(yearData).map(Number);
                                    const maxYear = Math.max(...years);
                                    const nextYear = maxYear + 1;
                                    setYearData(prev => ({
                                        ...prev,
                                        [nextYear]: { ...prev[maxYear] } // Carry over previous year's data as starting point
                                    }));
                                    setSelectedYear(nextYear);
                                }}
                                className="px-2 py-1 text-slate-500 hover:text-cyan-400 hover:bg-slate-700/50 rounded transition-colors flex-shrink-0"
                                title="Add Next Year"
                            >
                                <Plus className="w-4 h-4" />
                            </button>
                        </div>

                        <div className="flex bg-slate-800 rounded-lg p-1 border border-slate-700">
                            <button
                                onClick={() => setActiveTab('plan')}
                                className={`px-4 py-2 rounded-md font-bold text-sm transition-all ${activeTab === 'plan' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/30' : 'text-slate-400 hover:text-white'}`}
                            >
                                Plan
                            </button>
                            <button
                                onClick={() => setActiveTab('track')}
                                className={`px-4 py-2 rounded-md font-bold text-sm transition-all ${activeTab === 'track' ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-500/30' : 'text-slate-400 hover:text-white'}`}
                            >
                                Track
                            </button>
                            <button
                                onClick={() => setActiveTab('settings')}
                                className={`px-4 py-2 rounded-md font-bold text-sm transition-all ${activeTab === 'settings' ? 'bg-slate-600 text-white shadow-lg' : 'text-slate-400 hover:text-white'}`}
                            >
                                Settings
                            </button>
                        </div>
                    </div>
                </header>
            </div>

            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {activeTab === 'plan' && renderPlanView()}
                {activeTab === 'track' && renderTrackView()}
                {activeTab === 'settings' && renderSettingsView()}
            </main>
        </div>
    );
};

export default Dashboard;
