export interface UserProfile {
  name: string;
  email: string;
  photoUrl?: string;
  phone?: string;
  dob?: string;
  systemSizeKw?: number;
  energyTariff?: number;
  consumptionGoalKwh: number;
  notificationsEnabled: boolean;
  emailNotificationsEnabled?: boolean;
  alertOnConsumptionGoal: boolean;
  alertOnHighGeneration: boolean;
  alertOnRainForecast: boolean;
  currency?: string;
  solarAppConnected?: boolean;
  bescomConnected?: boolean;
  locationName?: string;
  latitude?: number;
  longitude?: number;
}

export interface DailyLog {
  id: string;
  date: string; // ISO string YYYY-MM-DD
  generationKwh: number;
  consumptionKwh: number;
  weatherStr: 'Sunny' | 'Partly Cloudy' | 'Cloudy' | 'Rainy' | 'Snow' | 'Storm';
  notes?: string;
}

export interface SavingsReport {
  totalGeneration: number;
  totalConsumption: number;
  netEnergy: number;
  totalSavings: number;
  exportedEnergy: number;
  currencySymbol: string;
  currencyCode: string;
}
