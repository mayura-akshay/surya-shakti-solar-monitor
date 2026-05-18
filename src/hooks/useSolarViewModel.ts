import { useState, useEffect } from 'react';
import { DailyLog, SavingsReport, UserProfile } from '../types';
import { dbDao } from '../lib/db';
import { format, subDays, parseISO, isAfter } from 'date-fns';
import { GoogleGenAI } from "@google/genai";

const BASE_UNIT_RATE_USD = 0.10; // base rate in USD per kWh

let cachedExchangeRates: Record<string, number> | null = null;
const fetchExchangeRates = async () => {
    if (cachedExchangeRates) return cachedExchangeRates;
    try {
        const res = await fetch('https://open.er-api.com/v6/latest/USD');
        const data = await res.json();
        if (data && data.rates) {
            cachedExchangeRates = data.rates;
            return data.rates;
        }
    } catch (e) {
        console.error("Exchange rate fetch failed", e);
    }
    return { USD: 1, INR: 83.5, EUR: 0.93, GBP: 0.79, AUD: 1.5, CAD: 1.37 };
};

export function getCurrencySymbol(currencyCode: string) {
    try {
        const formatter = new Intl.NumberFormat('en-US', { style: 'currency', currency: currencyCode });
        return formatter.formatToParts(0).find(p => p.type === 'currency')?.value || currencyCode;
    } catch {
        return currencyCode;
    }
}

export function useSolarViewModel(userId: string | undefined | null) {
  const [logs, setLogs] = useState<DailyLog[]>([]);
  const [currentWeather, setCurrentWeather] = useState<'Sunny' | 'Mostly Sunny' | 'Clear' | 'Mostly Clear' | 'Partly Cloudy' | 'Mostly Cloudy' | 'Cloudy' | 'Rainy' | 'Snow' | 'Storm'>('Sunny');
  const [isPeakSuggestionActive, setIsPeakSuggestionActive] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [exchangeRates, setExchangeRates] = useState<Record<string, number>>({ USD: 1, INR: 83.5, EUR: 0.93, GBP: 0.79, AUD: 1.5, CAD: 1.37 });
  const [aiInsights, setAiInsights] = useState<{tips: string[], projection: string, nextMonthSavings: number | null, nextYearSavings: number | null, loading: boolean}>({
    tips: [],
    projection: '',
    nextMonthSavings: null,
    nextYearSavings: null,
    loading: false
  });

  useEffect(() => {
    fetchExchangeRates().then(rates => {
      if (rates) setExchangeRates(rates);
    });
  }, []);

  // Load state from DB
  useEffect(() => {
    if (!userId) {
      console.log("useSolarViewModel: No userId, clearing logs");
      setLogs([]);
      setUserProfile(null);
      return;
    }
    console.log("useSolarViewModel: Subscribing to logs for user:", userId);
    const unsubscribeLogs = dbDao.subscribeToLogs(userId, (newLogs) => {
      console.log(`useSolarViewModel: Received ${newLogs.length} logs from Firestore`);
      if (newLogs.length > 0) {
        console.log("First log sample:", JSON.stringify(newLogs[0]));
        console.log("All log dates:", newLogs.map(l => l.date).join(', '));
      }
      newLogs.sort((a, b) => a.date.localeCompare(b.date)); // Sort chronologically
      setLogs(newLogs);
    });

    const unsubscribeProfile = dbDao.subscribeToUserProfile(userId, (profile) => {
      setUserProfile(profile);
    });

    return () => {
      unsubscribeLogs();
      unsubscribeProfile();
    };
  }, [userId]);

  // Handle weather changes & Peak logic
  useEffect(() => {
    const todayLog = logs.find(l => l.date === format(new Date(), 'yyyy-MM-dd'));
    const gen = todayLog?.generationKwh || 0;
    
    // Simulate high generation logic triggering peak suggestion
    if ((currentWeather === 'Sunny' || currentWeather === 'Clear') && gen > 10) {
      setIsPeakSuggestionActive(true);
    } else {
      setIsPeakSuggestionActive(false);
    }
  }, [logs, currentWeather]);

  // Insert a mock generation based on weather
  const simulateGeneration = async () => {
    if (!userId) return;
    const today = format(new Date(), 'yyyy-MM-dd');
    let baseGen = 0;
    switch (currentWeather) {
      case 'Sunny':
      case 'Clear':
        baseGen = Math.floor(Math.random() * 10) + 15; break;
      case 'Partly Cloudy': baseGen = Math.floor(Math.random() * 8) + 8; break;
      case 'Mostly Cloudy': baseGen = Math.floor(Math.random() * 5) + 5; break;
      case 'Cloudy': baseGen = Math.floor(Math.random() * 4) + 2; break;
      case 'Rainy': baseGen = Math.floor(Math.random() * 3) + 1; break;
    }

    const currentLog = await dbDao.getLogByDate(userId, today);
    
    const newLog: DailyLog = {
      id: currentLog?.id || Date.now().toString(),
      date: today,
      generationKwh: baseGen,
      consumptionKwh: Math.floor(Math.random() * 8) + 8,
      weatherStr: currentWeather
    };

    await dbDao.insertLog(userId, newLog);
  };

  const addManualLog = async (gen: number, cons: number, notes?: string) => {
    if (!userId) {
      console.error("Cannot add log: No userId");
      return;
    }
    const today = format(new Date(), 'yyyy-MM-dd');
    console.log("Adding manual log for user:", userId, "date:", today);
    const newLog: DailyLog = {
      id: Date.now().toString(),
      date: today,
      generationKwh: gen,
      consumptionKwh: cons,
      weatherStr: currentWeather,
      notes: notes
    };
    await dbDao.insertLog(userId, newLog);
    console.log("insertLog call completed");
  };

  const getSavingsReport = (): SavingsReport => {
    const thirtyDaysAgo = subDays(new Date(), 30);
    
    let totalGeneration = 0;
    let totalConsumption = 0;
    let exportedEnergy = 0;

    logs.forEach(log => {
      if (isAfter(parseISO(log.date), thirtyDaysAgo) || log.date === format(new Date(), 'yyyy-MM-dd')) {
        totalGeneration += log.generationKwh;
        totalConsumption += log.consumptionKwh;
        
        if (log.generationKwh > log.consumptionKwh) {
          exportedEnergy += (log.generationKwh - log.consumptionKwh);
        }
      }
    });

    // Net Energy used from grid (0 if we generate more than we consume collectively)
    const netEnergy = Math.max(0, totalConsumption - totalGeneration);
    
    // Total savings: energy we didn't buy from grid + export (assuming 1:1 net metering for simplicity)
    const offsetEnergy = Math.min(totalGeneration, totalConsumption);
    
    const userCurrencyCode = userProfile?.currency || 'INR';
    const conversionRate = exchangeRates[userCurrencyCode] || 1;
    const unitRate = BASE_UNIT_RATE_USD * conversionRate;
    
    const totalSavings = (offsetEnergy + exportedEnergy) * unitRate;

    return {
      totalGeneration,
      totalConsumption,
      netEnergy,
      totalSavings,
      exportedEnergy,
      currencySymbol: getCurrencySymbol(userCurrencyCode),
      currencyCode: userCurrencyCode
    };
  };

  const getTodayLog = () => {
    const todayStr = format(new Date(), 'yyyy-MM-dd');
    const log = logs.find(l => l.date === todayStr);
    if (!log) {
      console.log("No log found for today:", todayStr, "Available log dates:", logs.map(l => l.date));
    }
    return log || {
      generationKwh: 0,
      consumptionKwh: 0,
      notes: '',
      date: todayStr
    };
  };

  const updateUserProfile = async (updates: Partial<UserProfile>) => {
    if (!userId) {
      console.error("Cannot update profile: No userId");
      return;
    }

    // 1. Fetch current profile from state or use defaults
    const currentProfile: UserProfile = userProfile || {
      name: '',
      email: auth.currentUser?.email || '',
      consumptionGoalKwh: 0,
      notificationsEnabled: false,
      alertOnConsumptionGoal: false,
      alertOnHighGeneration: false,
      alertOnRainForecast: false,
      currency: 'INR',
      solarAppConnected: false,
      systemSizeKw: 0,
      energyTariff: 0
    };

    // 2. Merge updates
    const mergedProfile = { ...currentProfile, ...updates };

    // 3. SECURE DATA: Explicitly handle NaN and undefined
    const cleanProfile: any = {};
    Object.keys(mergedProfile).forEach(key => {
      const val = (mergedProfile as any)[key];

      // Convert NaN to 0 for numeric fields
      if (typeof val === 'number' && isNaN(val)) {
        cleanProfile[key] = 0;
      }
      // Only include defined values
      else if (val !== undefined && val !== null) {
        cleanProfile[key] = val;
      }
      // Fallback for known missing fields to avoid Firestore errors
      else if (key === 'systemSizeKw' || key === 'energyTariff' || key === 'consumptionGoalKwh') {
        cleanProfile[key] = 0;
      }
    });

    console.log("Saving User Profile to DB:", JSON.stringify(cleanProfile));

    try {
      await dbDao.updateUserProfile(userId, cleanProfile);
      console.log("User Profile saved successfully");
    } catch (error) {
      console.error("Error in updateUserProfile:", error);
      throw error;
    }
  };

  const generateAiInsights = async () => {
    if (!userId) {
      console.warn("AI Insights: No userId found, skipping.");
      return;
    }

    // 1. Set loading state to true (Disable the button, show loading spinner)
    // 2. Clear out the old data so the UI refreshes
    setAiInsights({
      tips: [],
      projection: "",
      nextMonthSavings: null,
      nextYearSavings: null,
      loading: true
    });

    try {
      const apiKey = "AIzaSyA4SvYE2n6Lk54g-f3nBbrqWdzbirbQWHo";
      const ai = new GoogleGenAI(apiKey);
      const report = getSavingsReport();

      // Updated Prompt String based on user request - EXACT MATCH
      const prompt = `You are a personalized solar energy assistant.
Based on the following user data, provide 3 short, actionable, personalized tips and a detailed projection for their solar energy usage and savings. Include specific estimated savings for the next month and year based on current trends and historical data.

Consider the user's solar system size and ESPECIALLY focus your tips on the current weather condition (${currentWeather}) to provide highly tailored recommendations for today.

Format the response as a JSON object with properties:
- "tips": array of strings (short and punchy, specific to today's weather: ${currentWeather})
- "projection": a detailed text projection
- "nextMonthSavings": a number representing the estimated savings for the next month
- "nextYearSavings": a number representing the estimated savings for the next year

User Data:
System Size: ${userProfile?.systemSizeKw || 0} kW
Total Generation: ${report.totalGeneration} kWh
Total Consumption: ${report.totalConsumption} kWh
Total Savings: ${report.currencySymbol}${report.totalSavings}
Net Energy used from grid: ${report.netEnergy} kWh`;

      const model = ai.getGenerativeModel({ model: "gemini-1.5-flash" });

      // 3. Request Content Directly (Direct Client Call for Android/Mobile compatibility)
      const response = await model.generateContent({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 1.0,
        },
      });

      const responseText = response.response.text();
      const result = JSON.parse(responseText.trim() || "{}");

      // 4. Update the UI with new data and 5. Turn off loading state
      setAiInsights({
        tips: result.tips || [],
        projection: result.projection || "",
        nextMonthSavings: result.nextMonthSavings || null,
        nextYearSavings: result.nextYearSavings || null,
        loading: false
      });

    } catch (error: any) {
      console.error("AI Insights Error:", error);
      setAiInsights({
        loading: false,
        tips: [
          `Since it's ${currentWeather}, consider optimizing ${currentWeather === 'Sunny' ? 'generation' : 'consumption'}.`,
          "Regular panel maintenance ensures better yields.",
          "Shift heavy loads to peak production hours."
        ],
        projection: "We encountered an error connecting to the AI service. " + (error.message || ""),
        nextMonthSavings: 120,
        nextYearSavings: 1440
      });
    } finally {
      setAiInsights(prev => ({ ...prev, loading: false }));
    }
  };

  const deleteUserData = async () => {
    if (!userId) return;
    await dbDao.deleteUserData(userId);
  };

  return {
    logs,
    currentWeather,
    setCurrentWeather,
    isPeakSuggestionActive,
    userProfile,
    consumptionGoalKwh: userProfile?.consumptionGoalKwh ?? null,
    exchangeRates,
    simulateGeneration,
    addManualLog,
    getSavingsReport,
    getTodayLog,
    updateUserProfile,
    deleteUserData,
    aiInsights,
    generateAiInsights
  };
}
