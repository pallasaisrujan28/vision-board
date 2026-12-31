import { GoogleGenAI } from "@google/genai";
import { Habit, HabitLog, StockData } from '../types';

export const aiService = {
  async getChatCompletion(
    _providedKey: string, 
    messages: { role: 'system' | 'user' | 'assistant', content: string }[],
    habits: Habit[],
    logs: HabitLog[]
  ) {
    if (!process.env.API_KEY) {
        console.error("API_KEY is missing in environment variables.");
        return "I'm sorry, I cannot answer right now. (Missing API Key)";
    }

    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

    const habitNames = habits.map(h => h.name).join(', ');
    const completedCount = logs.filter(l => l.completed).length;
    
    const systemContext = `
      You are "ViSioN 26 Coach", an encouraging, wise, and practical productivity assistant.
      User Context: Active Habits: ${habitNames || "None"}. Recent Completions: ${completedCount}.
      Goal: Help the user build consistency. Keep answers concise (under 3 paragraphs).
    `;

    // Filter out system messages and map to Gemini format
    const contents = messages
        .filter(m => m.role !== 'system')
        .map(m => ({
            role: m.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: m.content }]
        }));

    try {
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: contents,
        config: {
          systemInstruction: systemContext,
          temperature: 0.7,
        }
      });

      return response.text || "I couldn't generate a response.";
    } catch (error) {
      console.error("AI Service Exception:", error);
      throw error;
    }
  },

  async analyzeStock(_providedKey: string, stock: StockData, chartTrend: string) {
    if (!process.env.API_KEY) {
        return "Analysis Failed: Missing API Key";
    }

    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

    const systemContext = `
      You are a Wall Street Financial Analyst AI. 
      Your job is to analyze stock data and provide a concise, data-driven "Buy", "Sell", or "Hold" recommendation.
      Format the output with Markdown.
    `;

    const userPrompt = `
      Analyze this stock:
      Ticker: ${stock.ticker}
      Name: ${stock.name}
      Current Price: $${stock.currentPrice}
      P/E Ratio: ${stock.peRatio}
      Market Cap: ${stock.marketCap}
      Description: ${stock.description.substring(0, 300)}...
      Recent Trend: ${chartTrend}
    `;

    try {
        const response = await ai.models.generateContent({
          model: "gemini-3-pro-preview",
          contents: userPrompt,
          config: {
            systemInstruction: systemContext,
            temperature: 0.5,
          }
        });
  
        return response.text || "Analysis could not be generated.";
    } catch (error) {
        console.error("Stock Analysis Error", error);
        return "Unable to connect to AI service. Please check your internet connection.";
    }
  }
};