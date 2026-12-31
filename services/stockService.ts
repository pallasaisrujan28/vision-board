import { supabase } from '../supabaseClient';
import { StockData, StockHolding, StockNews } from '../types';

const YAHOO_BASE = 'https://query1.finance.yahoo.com';

// --- HELPER: Deterministic Random Generation (Seeded) ---
const seededRandom = (seed: string) => {
    let hash = 0;
    for (let i = 0; i < seed.length; i++) {
        hash = seed.charCodeAt(i) + ((hash << 5) - hash);
    }
    const x = Math.sin(hash) * 10000;
    return x - Math.floor(x);
};

// --- HELPER: Mock Generators (Fallback) ---
const generateMockStockData = (ticker: string): StockData => {
    const t = ticker.toUpperCase();
    const x = seededRandom(t);
    const price = 50 + (x * 450);
    
    return {
        ticker: t,
        name: `${t} (Mock Data)`,
        currentPrice: parseFloat(price.toFixed(2)),
        changePercent: parseFloat(((seededRandom(t + "chg") - 0.5) * 5).toFixed(2)),
        marketCap: '-',
        peRatio: 0,
        logoUrl: `https://ui-avatars.com/api/?name=${t}&background=333&color=fff`,
        description: `Live data unavailable (CORS restricted). Displaying generated placeholder for ${t}.`
    };
};

const generateMockChartData = (ticker: string) => {
    const data = [];
    let price = 150;
    const now = new Date();
    for (let i = 30; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(d.getDate() - i);
        const change = (Math.random() - 0.5) * 5;
        price += change;
        data.push({
            date: d.toLocaleDateString('en-US', {month: 'short', day: 'numeric'}),
            price: parseFloat(price.toFixed(2))
        });
    }
    return data;
};

// --- API FETCH HELPER ---
const fetchYahooWithFallback = async (endpoint: string) => {
    const targetUrl = `${YAHOO_BASE}${endpoint}`;
    
    // We try multiple free proxies. 
    // api.allorigins.win/get is usually the best for CORS because it returns JSON that wraps the content,
    // preventing the browser from strictly enforcing CORS on the target's response headers.
    const PROXIES = [
        { url: 'https://api.codetabs.com/v1/proxy?quest=', type: 'raw' },
        { url: 'https://api.allorigins.win/get?url=', type: 'json' },
    ];

    for (const proxy of PROXIES) {
        try {
            const fetchUrl = `${proxy.url}${encodeURIComponent(targetUrl)}`;
            const response = await fetch(fetchUrl);
            
            if (!response.ok) continue;

            if (proxy.type === 'json') {
                // AllOrigins returns: { contents: "stringified_json_from_target", status: ... }
                const wrapper = await response.json();
                if (wrapper.contents) {
                     const data = JSON.parse(wrapper.contents);
                     if (data.chart?.error || data.quoteSummary?.error) continue;
                     return data;
                }
            } else {
                // Standard raw proxies
                const data = await response.json();
                if (data.chart?.error || data.quoteSummary?.error) continue;
                return data;
            }
        } catch (e) {
            // console.warn(`Proxy ${proxy.url} failed:`, e);
            continue;
        }
    }

    return null; 
};

export const stockService = {
    // --- DATABASE METHODS ---
    async getHoldings() {
        const { data, error } = await supabase.from('portfolio').select('*');
        if (error) {
            console.error("Error fetching portfolio:", error);
            return [];
        }
        return data as StockHolding[];
    },

    async addHolding(holding: { user_id: string, ticker: string, quantity: number, avg_buy_price: number }) {
        const { data, error } = await supabase.from('portfolio').insert([holding]).select().single();
        if (error) throw error;
        return data as StockHolding;
    },

    async deleteHolding(id: string) {
        const { error } = await supabase.from('portfolio').delete().eq('id', id);
        if (error) throw error;
    },

    // --- DATA METHODS ---
    
    async getStockData(ticker: string): Promise<StockData | null> {
        const t = ticker.toUpperCase();
        
        // 1. Logo - Parqet (Reliable)
        const logoUrl = `https://assets.parqet.com/logos/symbol/${t}?format=png`;

        // 2. Fetch Price
        const chartData = await fetchYahooWithFallback(`/v8/finance/chart/${t}?interval=1d&range=1d`);
        
        let price = 0;
        let changePercent = 0;
        let priceFound = false;

        if (chartData?.chart?.result?.[0]?.meta) {
            const meta = chartData.chart.result[0].meta;
            price = meta.regularMarketPrice;
            const prevClose = meta.chartPreviousClose;
            if (price) {
                if (prevClose) {
                    changePercent = ((price - prevClose) / prevClose) * 100;
                }
                priceFound = true;
            }
        }

        if (!priceFound) {
            return generateMockStockData(t);
        }

        // 3. Fetch Details
        const quoteData = await fetchYahooWithFallback(`/v10/finance/quoteSummary/${t}?modules=summaryDetail,summaryProfile,price`);
        
        let name = t;
        let mktCap = '-';
        let peRatio = 0;
        let description = 'Real-time price active. Detailed info currently unavailable.';

        if (quoteData?.quoteSummary?.result?.[0]) {
            const q = quoteData.quoteSummary.result[0];
            const p = q.price || {};
            const s = q.summaryDetail || {};
            const prof = q.summaryProfile || {};

            name = p.shortName || p.longName || t;
            description = prof.longBusinessSummary || description;
            
            if (s.trailingPE?.raw) peRatio = parseFloat(s.trailingPE.raw.toFixed(2));
            
            if (p.marketCap?.raw) {
                const val = p.marketCap.raw;
                if (val >= 1e12) mktCap = (val / 1e12).toFixed(2) + 'T';
                else if (val >= 1e9) mktCap = (val / 1e9).toFixed(2) + 'B';
                else if (val >= 1e6) mktCap = (val / 1e6).toFixed(2) + 'M';
            }
        }

        return {
            ticker: t,
            name,
            currentPrice: parseFloat(price.toFixed(2)),
            changePercent: parseFloat(changePercent.toFixed(2)),
            marketCap: mktCap,
            peRatio,
            logoUrl,
            description
        };
    },

    async getMarketNews(ticker: string = 'finance'): Promise<StockNews[]> {
        const data = await fetchYahooWithFallback(`/v1/finance/search?q=${ticker}`);

        if (data?.news?.length > 0) {
            return data.news.slice(0, 5).map((item: any) => ({
                id: item.uuid,
                headline: item.title,
                source: item.publisher,
                time: new Date(item.providerPublishTime * 1000).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}),
                imageUrl: item.thumbnail?.resolutions?.[0]?.url || `https://ui-avatars.com/api/?name=${encodeURIComponent(item.publisher)}&background=random`
            }));
        }
        
        return [
            { id: '1', headline: `Latest Market News for ${ticker}`, source: 'Yahoo Finance', time: 'Today', imageUrl: '' }
        ];
    },

    async getChartData(ticker: string) {
        const data = await fetchYahooWithFallback(`/v8/finance/chart/${ticker}?interval=1d&range=1mo`);

        if (data?.chart?.result?.[0]) {
            const result = data.chart.result[0];
            const timestamps = result.timestamp;
            const prices = result.indicators.quote[0].close;

            if (timestamps && prices) {
                return timestamps.map((ts: number, index: number) => {
                    if (prices[index] === null) return null;
                    return {
                        date: new Date(ts * 1000).toLocaleDateString('en-US', {month: 'short', day: 'numeric'}),
                        price: parseFloat(prices[index].toFixed(2))
                    };
                }).filter((item: any) => item !== null);
            }
        }

        return generateMockChartData(ticker);
    }
};