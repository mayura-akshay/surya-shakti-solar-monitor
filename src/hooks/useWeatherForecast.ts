import { useState, useEffect } from 'react';
import { useSolarViewModel } from './useSolarViewModel';
import { auth } from '../lib/firebase';
import { useAuthState } from 'react-firebase-hooks/auth';

export interface Forecast {
  date: string;
  maxTemp: number;
  minTemp: number;
  weatherCode: number;
  condition: 'Sunny' | 'Mostly Sunny' | 'Clear' | 'Mostly Clear' | 'Partly Cloudy' | 'Mostly Cloudy' | 'Cloudy' | 'Rainy' | 'Snow' | 'Storm';
  precipitationProb?: number;
  sunrise?: string;
  sunset?: string;
}

export interface HourlyForecast {
  time: string;
  temp: number;
  weatherCode: number;
  condition: 'Sunny' | 'Mostly Sunny' | 'Clear' | 'Mostly Clear' | 'Partly Cloudy' | 'Mostly Cloudy' | 'Cloudy' | 'Rainy' | 'Snow' | 'Storm' | 'Sunrise' | 'Sunset';
  precipitationProb?: number;
  isDay: boolean;
}

function getWeatherCondition(code: number, isDay: boolean = true): 'Sunny' | 'Mostly Sunny' | 'Clear' | 'Mostly Clear' | 'Partly Cloudy' | 'Mostly Cloudy' | 'Cloudy' | 'Rainy' | 'Snow' | 'Storm' {
  if (code === 0) return isDay ? 'Sunny' : 'Clear';
  if (code === 1) return isDay ? 'Mostly Sunny' : 'Mostly Clear';
  if (code === 2) return 'Partly Cloudy';
  if (code === 3) return 'Mostly Cloudy';
  if (code >= 45 && code <= 48) return 'Cloudy'; // Fog/Overcast
  if (code >= 51 && code <= 67) return 'Rainy';
  if (code >= 80 && code <= 82) return 'Rainy';
  if (code >= 71 && code <= 77) return 'Snow';
  if (code >= 95 && code <= 99) return 'Storm';
  return 'Cloudy';
}

export function useWeatherForecast() {
  const [user] = useAuthState(auth);
  const vm = useSolarViewModel(user?.uid);
  const [forecast, setForecast] = useState<Forecast[]>([]);
  const [hourly, setHourly] = useState<HourlyForecast[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [location, setLocation] = useState<{lat: number, lon: number}>({lat: 18.5204, lon: 73.8567});

  useEffect(() => {
    // Default to Pune, India
    let lat = vm.userProfile?.latitude || 18.5204;
    let lon = vm.userProfile?.longitude || 73.8567;

    const fetchWeather = (latitude: number, longitude: number) => {
      setLocation({ lat: latitude, lon: longitude });
      fetch(`https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&hourly=temperature_2m,weathercode,precipitation_probability,is_day&daily=weathercode,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset&timezone=auto`)
        .then(res => {
          if (!res.ok) throw new Error('Failed to fetch weather');
          return res.json();
        })
        .then(data => {
          const daily = data.daily;
          // Get next 7 days
          const mappedForecast: Forecast[] = [];
          for (let i = 0; i < Math.min(7, daily.time.length); i++) {
            mappedForecast.push({
              date: daily.time[i],
              maxTemp: daily.temperature_2m_max[i],
              minTemp: daily.temperature_2m_min[i],
              weatherCode: daily.weathercode[i],
              condition: getWeatherCondition(daily.weathercode[i]),
              precipitationProb: daily.precipitation_probability_max?.[i],
              sunrise: daily.sunrise[i],
              sunset: daily.sunset[i]
            });
          }
          setForecast(mappedForecast);

          const hourlyData = data.hourly;
          const mappedHourly: HourlyForecast[] = [];
          let startIndex = 0;
          const currentLocalTime = new Date().getTime();
          for (let i = 0; i < hourlyData.time.length; i++) {
            if (new Date(hourlyData.time[i]).getTime() > currentLocalTime - 3600000) {
              startIndex = i;
              break;
            }
          }

          const sunrises = daily.sunrise.map((s: string) => new Date(s).getTime());
          const sunsets = daily.sunset.map((s: string) => new Date(s).getTime());

          for (let i = startIndex; i < Math.min(startIndex + 48, hourlyData.time.length); i++) {
            const time = new Date(hourlyData.time[i]).getTime();
            const isDay = hourlyData.is_day?.[i] === 1;

            let condition: any = getWeatherCondition(hourlyData.weathercode[i], isDay);

            // Check for sunrise/sunset (within 30 mins)
            const isSunrise = sunrises.some((s: number) => Math.abs(s - time) < 1800000);
            const isSunset = sunsets.some((s: number) => Math.abs(s - time) < 1800000);

            if (isSunrise) condition = 'Sunrise';
            else if (isSunset) condition = 'Sunset';

            mappedHourly.push({
              time: hourlyData.time[i],
              temp: hourlyData.temperature_2m[i],
              weatherCode: hourlyData.weathercode[i],
              condition: condition,
              precipitationProb: hourlyData.precipitation_probability?.[i],
              isDay: isDay
            });
          }
          setHourly(mappedHourly);
          setLoading(false);
        })
        .catch(err => {
          setError(err.message);
          setLoading(false);
        });
    };

    if (vm.userProfile?.latitude && vm.userProfile?.longitude) {
      console.log("Using manual location from profile:", vm.userProfile.locationName);
      fetchWeather(vm.userProfile.latitude, vm.userProfile.longitude);
    } else if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          fetchWeather(position.coords.latitude, position.coords.longitude);
        },
        (err) => {
          console.warn('Geolocation blocked or failed. Using default location.', err);
          fetchWeather(lat, lon);
        },
        { timeout: 5000 }
      );
    } else {
      fetchWeather(lat, lon);
    }
  }, [vm.userProfile?.latitude, vm.userProfile?.longitude]);

  return { forecast, hourly, loading, error, location };
}
