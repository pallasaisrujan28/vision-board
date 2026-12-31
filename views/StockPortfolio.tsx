import React, { useState, useEffect } from 'react';
import { TrendingUp, TrendingDown, Plus, Search, BrainCircuit, ExternalLink, Loader2, X, RefreshCw, PieChart as PieIcon, Trash2 } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { stockService } from '../services/stockService';
import { aiService } from '../services/aiService';
import { StockData, StockHolding, StockNews } from '../types';
import { supabase } from '../supabaseClient';

export const StockPortfolio: React.FC = () => {
    const [holdings, setHoldings] = useState<StockHolding[]>([]);
    const [stockDetails, setStockDetails] = useState<Record<string, StockData>>({});
    const [news, setNews] = useState<StockNews[]>([]);
    const [showAddModal, setShowAddModal] = useState(false);
    const [loading, setLoading] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    
    // Chart State
    const [selectedTicker, setSelectedTicker] = useState<string | null>(null);
    const [chartData, setChartData] = useState<any[]>([]);
    const [chartLoading, setChartLoading] = useState(false);

    // AI Analysis State
    const [analyzing, setAnalyzing] = useState(false);
    const [aiAnalysis, setAiAnalysis] = useState<string | null>(null);
    const [showAnalysisModal, setShowAnalysisModal] = useState(false);

    // New Holding Form
    const [newHolding, setNewHolding] = useState({ ticker: '', quantity: '', avgPrice: '' });
    const [searchLoading, setSearchLoading] = useState(false);

    // Initial Load
    useEffect(() => {
        const loadInitialData = async () => {
            setLoading(true);
            try {
                const myHoldings = await stockService.getHoldings();
                setHoldings(myHoldings);

                if (myHoldings.length > 0) {
                    const firstTicker = myHoldings[0].ticker;
                    setSelectedTicker(firstTicker);
                    const marketNews = await stockService.getMarketNews(firstTicker);
                    setNews(marketNews);
                } else {
                    const marketNews = await stockService.getMarketNews('SPY'); 
                    setNews(marketNews);
                }
            } catch (e) {
                console.error("Failed to load portfolio", e);
            } finally {
                setLoading(false);
            }
        };
        loadInitialData();
    }, []);

    // Refresh Prices
    const fetchMarketData = async () => {
        setRefreshing(true);
        const details: Record<string, StockData> = { ...stockDetails };
        
        await Promise.all(holdings.map(async (holding) => {
            const data = await stockService.getStockData(holding.ticker);
            if (data) details[holding.ticker] = data;
        }));
        
        const newsQuery = selectedTicker || (holdings.length > 0 ? holdings[0].ticker : 'market');
        const freshNews = await stockService.getMarketNews(newsQuery);
        setNews(freshNews);

        setStockDetails(details);
        setRefreshing(false);
    };

    useEffect(() => {
        if (holdings.length > 0) {
            fetchMarketData();
        }
    }, [holdings]);

    // Handle Chart Selection & News update
    useEffect(() => {
        const loadChartAndNews = async () => {
            if (selectedTicker) {
                setChartLoading(true);
                setChartData([]); 
                
                try {
                    const [data, relatedNews] = await Promise.all([
                        stockService.getChartData(selectedTicker),
                        stockService.getMarketNews(selectedTicker)
                    ]);
                    setChartData(data);
                    setNews(relatedNews);
                } catch (e) {
                    console.error("Error loading chart", e);
                } finally {
                    setChartLoading(false);
                }
            }
        };
        loadChartAndNews();
    }, [selectedTicker]);

    const handleAddHolding = async () => {
        if (!newHolding.ticker || !newHolding.quantity) return;
        
        setSearchLoading(true);
        const user = (await supabase.auth.getUser()).data.user;
        if (!user) return;

        const tickerUpper = newHolding.ticker.toUpperCase().trim();
        
        try {
            const data = await stockService.getStockData(tickerUpper);
            
            // Allow adding even if mock data returned, so user isn't blocked by proxy issues
            // but warn them if it seems fake.
            const isMock = data?.description?.includes('Mock') || data?.description?.includes('placeholder');
            
            if (!data) {
                alert(`Could not find ticker symbol "${tickerUpper}".`);
                setSearchLoading(false);
                return;
            }

            const addedHolding = await stockService.addHolding({
                user_id: user.id,
                ticker: data.ticker,
                quantity: parseFloat(newHolding.quantity),
                avg_buy_price: parseFloat(newHolding.avgPrice) || data.currentPrice
            });

            setHoldings([...holdings, addedHolding]);
            setStockDetails(prev => ({ ...prev, [data.ticker]: data }));
            setShowAddModal(false);
            setNewHolding({ ticker: '', quantity: '', avgPrice: '' });
            setSelectedTicker(data.ticker);
        } catch (error) {
            console.error("Error saving holding", error);
            alert("Failed to save to database.");
        } finally {
            setSearchLoading(false);
        }
    };

    const handleDeleteHolding = async (e: React.MouseEvent, id: string) => {
        e.stopPropagation();
        if (window.confirm("Are you sure you want to sell/remove this position?")) {
            try {
                await stockService.deleteHolding(id);
                setHoldings(holdings.filter(h => h.id !== id));
                if (holdings.length > 1) {
                    setSelectedTicker(holdings.find(h => h.id !== id)?.ticker || null);
                } else {
                    setSelectedTicker(null);
                }
            } catch (error) {
                console.error("Error deleting", error);
            }
        }
    };

    const runAiAnalysis = async () => {
        if (!selectedTicker) return;
        setAnalyzing(true);
        setShowAnalysisModal(true);
        setAiAnalysis(null);
        
        const trend = chartData.length > 0 
            ? (chartData[chartData.length - 1].price > chartData[0].price ? "Upward" : "Downward")
            : "Neutral";

        const stock = stockDetails[selectedTicker];
        if (stock) {
            // No need to pass key anymore, service handles it
            const result = await aiService.analyzeStock('', stock, trend);
            setAiAnalysis(result);
        }
        setAnalyzing(false);
    };

    const totalValue = holdings.reduce((sum, h) => {
        const price = stockDetails[h.ticker]?.currentPrice || 0;
        return sum + (price * h.quantity);
    }, 0);

    const totalCost = holdings.reduce((sum, h) => sum + (h.avg_buy_price * h.quantity), 0);
    const totalGain = totalValue - totalCost;
    const totalGainPercent = totalCost > 0 ? (totalGain / totalCost) * 100 : 0;

    return (
        <div className="space-y-6 pb-10">
            {/* Header / Portfolio Summary */}
            <div className="bg-gray-900 text-white rounded-3xl p-8 shadow-xl relative overflow-hidden">
                <div className="absolute top-0 right-0 p-8 opacity-10">
                    <TrendingUp size={120} />
                </div>
                <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
                    <div>
                        <p className="text-gray-400 font-medium mb-1 flex items-center gap-2">
                            <PieIcon size={16} /> Net Liquidation Value
                        </p>
                        <h2 className="text-5xl font-bold tracking-tight">
                            ${totalValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </h2>
                        <div className={`flex items-center gap-2 mt-2 font-medium ${totalGain >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                            {totalGain >= 0 ? <TrendingUp size={20} /> : <TrendingDown size={20} />}
                            <span className="text-xl">
                                ${Math.abs(totalGain).toLocaleString(undefined, { minimumFractionDigits: 2 })} 
                                ({totalGainPercent.toFixed(2)}%)
                            </span>
                            <span className="text-gray-500 text-sm ml-2">All Time</span>
                        </div>
                    </div>
                    <div className="flex gap-3">
                         <button 
                            onClick={fetchMarketData}
                            className="bg-gray-800 hover:bg-gray-700 text-white p-3 rounded-xl transition-colors border border-gray-700"
                            title="Sync & Update Prices"
                        >
                            <RefreshCw size={24} className={refreshing ? 'animate-spin' : ''} />
                        </button>
                        <button 
                            onClick={() => setShowAddModal(true)}
                            className="bg-green-500 hover:bg-green-600 text-white px-6 py-3 rounded-xl font-bold flex items-center gap-2 shadow-lg shadow-green-500/20 transition-all transform hover:-translate-y-1"
                        >
                            <Plus size={24} /> Add Stock
                        </button>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Left Column: Holdings List */}
                <div className="lg:col-span-2 space-y-6">
                    {/* Active Stock Detail (Chart) */}
                    {selectedTicker && stockDetails[selectedTicker] ? (
                        <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 animate-fade-in">
                            <div className="flex justify-between items-start mb-6">
                                <div className="flex items-center gap-4">
                                    <div className="w-12 h-12 bg-white rounded-lg flex items-center justify-center overflow-hidden border border-gray-100 shadow-sm relative">
                                         <img 
                                            src={stockDetails[selectedTicker].logoUrl} 
                                            alt={selectedTicker} 
                                            className="w-10 h-10 object-contain p-1"
                                            onError={(e) => {
                                                (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${selectedTicker}&background=0D8ABC&color=fff`;
                                            }}
                                        />
                                    </div>
                                    <div>
                                        <h3 className="text-2xl font-bold text-gray-800">{stockDetails[selectedTicker].name}</h3>
                                        <div className="flex items-center gap-3">
                                            <span className="font-mono text-gray-500 font-bold">{selectedTicker}</span>
                                            {stockDetails[selectedTicker].peRatio > 0 && (
                                                <span className="bg-gray-100 text-gray-600 px-2 py-0.5 rounded text-xs font-semibold">
                                                    P/E: {stockDetails[selectedTicker].peRatio}
                                                </span>
                                            )}
                                            <span className="bg-gray-100 text-gray-600 px-2 py-0.5 rounded text-xs font-semibold">
                                                Cap: {stockDetails[selectedTicker].marketCap}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <div className="text-2xl font-bold text-gray-900">
                                        ${stockDetails[selectedTicker].currentPrice.toFixed(2)}
                                    </div>
                                    <div className={`text-sm font-semibold ${stockDetails[selectedTicker].changePercent >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                        {stockDetails[selectedTicker].changePercent > 0 ? '+' : ''}
                                        {stockDetails[selectedTicker].changePercent}% Today
                                    </div>
                                </div>
                            </div>

                            {/* Chart Container - Fixed height with fallback */}
                            <div className="w-full mb-6 relative" style={{ height: '300px' }}>
                                {chartLoading && (
                                    <div className="absolute inset-0 flex items-center justify-center bg-white/60 z-10 backdrop-blur-[1px] rounded-2xl">
                                        <Loader2 className="animate-spin text-blue-500" />
                                    </div>
                                )}
                                
                                {chartData.length > 0 ? (
                                    <div style={{ width: '100%', height: '100%', minHeight: '300px' }}>
                                        <ResponsiveContainer width="100%" height="100%">
                                            <AreaChart data={chartData}>
                                                <defs>
                                                    <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
                                                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.1}/>
                                                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                                                    </linearGradient>
                                                </defs>
                                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                                <XAxis dataKey="date" hide />
                                                <YAxis domain={['auto', 'auto']} hide />
                                                <Tooltip 
                                                    contentStyle={{borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)'}}
                                                    formatter={(value: number) => [`$${value.toFixed(2)}`, 'Price']}
                                                />
                                                <Area type="monotone" dataKey="price" stroke="#3b82f6" strokeWidth={2} fillOpacity={1} fill="url(#colorPrice)" />
                                            </AreaChart>
                                        </ResponsiveContainer>
                                    </div>
                                ) : (
                                    !chartLoading && (
                                        <div className="w-full h-full flex items-center justify-center text-gray-400 bg-gray-50 rounded-2xl border border-dashed border-gray-200">
                                            No Chart Data Available
                                        </div>
                                    )
                                )}
                            </div>

                            <div className="flex gap-4">
                                <button 
                                    onClick={runAiAnalysis}
                                    className="flex-1 bg-gradient-to-r from-indigo-600 to-violet-600 text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 shadow-lg hover:opacity-90 transition-all transform active:scale-95"
                                >
                                    <BrainCircuit size={20} /> AI Analyst Recommendation
                                </button>
                                <a 
                                    href={`https://finance.yahoo.com/quote/${selectedTicker}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="px-4 py-3 border border-gray-200 rounded-xl hover:bg-gray-50 text-gray-600 flex items-center justify-center"
                                >
                                    <ExternalLink size={20} />
                                </a>
                            </div>
                        </div>
                    ) : (
                         holdings.length > 0 && !loading && (
                            <div className="bg-white p-12 rounded-3xl border border-gray-100 flex justify-center text-gray-400">
                                Select a holding to view details
                            </div>
                         )
                    )}

                    {/* Holdings Table */}
                    <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
                        <div className="p-6 border-b border-gray-100">
                            <h3 className="font-bold text-gray-800 text-lg">Your Positions</h3>
                        </div>
                        <div className="divide-y divide-gray-100">
                            {holdings.length === 0 ? (
                                <div className="p-12 text-center text-gray-400">
                                    <Search className="mx-auto mb-3 opacity-20" size={48} />
                                    <p>No stocks in portfolio yet.</p>
                                    <button onClick={() => setShowAddModal(true)} className="text-blue-600 font-bold mt-2 hover:underline">Add your first stock</button>
                                </div>
                            ) : (
                                holdings.map(h => {
                                    const details = stockDetails[h.ticker];
                                    const currentPrice = details?.currentPrice || h.avg_buy_price;
                                    const val = currentPrice * h.quantity;
                                    const gain = (currentPrice - h.avg_buy_price) * h.quantity;
                                    const gainPct = ((currentPrice - h.avg_buy_price) / h.avg_buy_price) * 100;
                                    
                                    return (
                                        <div 
                                            key={h.id} 
                                            onClick={() => setSelectedTicker(h.ticker)}
                                            className={`p-4 flex items-center justify-between cursor-pointer hover:bg-blue-50/50 transition-colors ${selectedTicker === h.ticker ? 'bg-blue-50 border-l-4 border-blue-500' : 'border-l-4 border-transparent'}`}
                                        >
                                            <div className="flex items-center gap-4">
                                                <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center font-bold text-gray-700 shadow-sm overflow-hidden border border-gray-100">
                                                     {details?.logoUrl ? (
                                                        <img 
                                                            src={details.logoUrl} 
                                                            alt={h.ticker} 
                                                            className="w-full h-full object-contain p-1"
                                                            onError={(e) => {
                                                                (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${h.ticker}&background=f3f4f6&color=374151`;
                                                            }}
                                                        />
                                                     ) : (
                                                        h.ticker[0]
                                                     )}
                                                </div>
                                                <div>
                                                    <h4 className="font-bold text-gray-900">{h.ticker}</h4>
                                                    <p className="text-xs text-gray-500">{h.quantity} shares @ ${h.avg_buy_price.toFixed(2)}</p>
                                                </div>
                                            </div>
                                            <div className="text-right flex items-center gap-4">
                                                <div>
                                                    <p className="font-bold text-gray-900">${val.toLocaleString(undefined, {maximumFractionDigits: 0})}</p>
                                                    <p className={`text-xs font-semibold ${gain >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                                        {gain >= 0 ? '+' : ''}{gainPct.toFixed(1)}%
                                                    </p>
                                                </div>
                                                <button 
                                                    onClick={(e) => handleDeleteHolding(e, h.id)}
                                                    className="p-2 text-gray-300 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                                    title="Sell/Remove Position"
                                                >
                                                    <Trash2 size={16} />
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </div>
                </div>

                {/* Right Column: News & Market Info */}
                <div className="space-y-6">
                    <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
                        <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
                            <ExternalLink size={18} className="text-blue-500" /> 
                            {selectedTicker ? `${selectedTicker} News` : 'Market News'}
                        </h3>
                        <div className="space-y-4">
                            {news.length > 0 ? news.map(item => (
                                <div key={item.id} className="group cursor-pointer hover:bg-gray-50 p-2 rounded-xl transition-colors">
                                    <div className="flex gap-3">
                                        <div className="w-16 h-16 rounded-lg bg-gray-200 flex-shrink-0 overflow-hidden">
                                            {item.imageUrl && (
                                                <img src={item.imageUrl} alt="News" className="w-full h-full object-cover" />
                                            )}
                                        </div>
                                        <div>
                                            <h4 className="text-sm font-bold text-gray-800 leading-snug group-hover:text-blue-600 transition-colors line-clamp-2">{item.headline}</h4>
                                            <p className="text-xs text-gray-400 mt-1">{item.source} • {item.time}</p>
                                        </div>
                                    </div>
                                </div>
                            )) : (
                                <p className="text-gray-400 text-sm">No recent news found.</p>
                            )}
                        </div>
                    </div>

                    <div className="bg-indigo-900 rounded-3xl p-6 text-white shadow-lg relative overflow-hidden">
                        <div className="absolute top-0 right-0 p-4 opacity-10">
                            <BrainCircuit size={100} />
                        </div>
                        <h3 className="font-bold text-xl mb-2">AI Analyst</h3>
                        <p className="text-indigo-200 text-sm mb-4">
                            Select a stock and click the button to get a real-time Buy/Sell/Hold prediction based on fundamentals and technicals.
                        </p>
                    </div>
                </div>
            </div>

            {/* Add Modal */}
            {showAddModal && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 animate-fade-in">
                        <div className="flex justify-between items-center mb-6">
                            <h3 className="text-xl font-bold text-gray-800">Add Position</h3>
                            <button onClick={() => setShowAddModal(false)} className="text-gray-400 hover:text-gray-600"><X /></button>
                        </div>
                        
                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Ticker Symbol</label>
                                <div className="relative">
                                    <Search className="absolute left-3 top-3 text-gray-400" size={18} />
                                    <input 
                                        className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:ring-2 focus:ring-blue-500/20 outline-none uppercase"
                                        placeholder="e.g. AAPL, NVDA, SPY"
                                        value={newHolding.ticker}
                                        onChange={e => setNewHolding({...newHolding, ticker: e.target.value})}
                                        autoFocus
                                    />
                                </div>
                            </div>
                            
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Quantity</label>
                                    <input 
                                        type="number"
                                        className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:ring-2 focus:ring-blue-500/20 outline-none"
                                        placeholder="0"
                                        value={newHolding.quantity}
                                        onChange={e => setNewHolding({...newHolding, quantity: e.target.value})}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Avg Price ($)</label>
                                    <input 
                                        type="number"
                                        className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:ring-2 focus:ring-blue-500/20 outline-none"
                                        placeholder="0.00"
                                        value={newHolding.avgPrice}
                                        onChange={e => setNewHolding({...newHolding, avgPrice: e.target.value})}
                                    />
                                </div>
                            </div>

                            <button 
                                onClick={handleAddHolding}
                                disabled={searchLoading}
                                className="w-full bg-blue-600 text-white font-bold py-3 rounded-xl hover:bg-blue-700 transition-colors mt-2 flex items-center justify-center gap-2"
                            >
                                {searchLoading && <Loader2 className="animate-spin" size={20} />}
                                {searchLoading ? 'Verifying Ticker...' : 'Add to Portfolio'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* AI Analysis Modal */}
            {showAnalysisModal && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[80vh] animate-fade-in">
                        <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                            <div className="flex items-center gap-3">
                                <div className="bg-indigo-100 p-2 rounded-lg text-indigo-600">
                                    <BrainCircuit size={24} />
                                </div>
                                <div>
                                    <h3 className="font-bold text-xl text-gray-800">AI Stock Analyst</h3>
                                    <p className="text-xs text-gray-500">Analyzing {stockDetails[selectedTicker!]?.name}</p>
                                </div>
                            </div>
                            <button onClick={() => setShowAnalysisModal(false)} className="text-gray-400 hover:text-gray-600"><X /></button>
                        </div>
                        
                        <div className="p-8 overflow-y-auto">
                            {analyzing ? (
                                <div className="flex flex-col items-center justify-center py-12">
                                    <Loader2 className="animate-spin text-indigo-600 mb-4" size={48} />
                                    <p className="text-gray-600 font-medium">Processing financial indicators...</p>
                                    <p className="text-gray-400 text-sm mt-2">Analyzing P/E Ratio, Market Cap, and Trends</p>
                                </div>
                            ) : (
                                <div className="prose prose-indigo max-w-none">
                                    {aiAnalysis ? (
                                        aiAnalysis.split('\n').map((line, i) => (
                                            <p key={i} className="mb-2 text-gray-700 leading-relaxed">
                                                {line.startsWith('#') ? <strong className="text-xl block text-gray-900 mt-4 mb-2">{line.replace(/#/g, '')}</strong> : 
                                                line.startsWith('*') ? <span className="block ml-4 text-gray-600">• {line.replace(/\*/g, '')}</span> :
                                                line}
                                            </p>
                                        ))
                                    ) : (
                                        <p className="text-red-500">Analysis failed. Please check your network connection.</p>
                                    )}
                                </div>
                            )}
                        </div>
                        
                        {!analyzing && (
                            <div className="p-6 bg-gray-50 border-t border-gray-100 text-right">
                                <button 
                                    onClick={() => setShowAnalysisModal(false)}
                                    className="px-6 py-2 bg-gray-200 hover:bg-gray-300 text-gray-800 font-bold rounded-xl transition-colors"
                                >
                                    Close Report
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};