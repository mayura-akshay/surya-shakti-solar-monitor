import { useState } from 'react';
import { Loader2, X, Droplets, Sunrise, Sunset } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { Forecast, HourlyForecast } from '../hooks/useWeatherForecast';
import { motion } from 'motion/react';

export default function WeatherWidget({ forecast, hourly, loading, error, location }: { forecast: Forecast[], hourly: HourlyForecast[], loading: boolean, error: string | null, location?: {lat: number, lon: number} }) {
  const [modalOpen, setModalOpen] = useState(false);

  const AnimatedWeatherIcon = ({ condition, isDay = true, className = '' }: { condition: string, isDay?: boolean, className?: string }) => {
    // Shared Gradients & Filters
    const Definitions = () => (
      <defs>
        <linearGradient id="gradSun" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFD700" />
          <stop offset="100%" stopColor="#FF8C00" />
        </linearGradient>
        <linearGradient id="gradMoon" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#E2E8F0" />
          <stop offset="100%" stopColor="#94A3B8" />
        </linearGradient>
        <linearGradient id="gradCloudWhite" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#E2E8F0" />
        </linearGradient>
        <linearGradient id="gradCloudGrey" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#94A3B8" />
          <stop offset="100%" stopColor="#475569" />
        </linearGradient>
        <filter id="glowSun" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="3" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
        <filter id="dropShadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="2" stdDeviation="3" floodOpacity="0.2" />
        </filter>
      </defs>
    );

    const SunElement = ({ scale = 1, x = 32, y = 32, glow = true }) => (
      <g transform={`translate(${x} ${y}) scale(${scale}) translate(-32 -32)`}>
        <circle cx="32" cy="32" r="14" fill="url(#gradSun)" filter={glow ? "url(#glowSun)" : ""} className="animate-slow-spin origin-center" />
        <g stroke="url(#gradSun)" strokeWidth="3" strokeLinecap="round" className="animate-slow-spin origin-center">
          {[0, 45, 90, 135, 180, 225, 270, 315].map(deg => (
            <line key={deg} x1="32" y1="10" x2="32" y2="4" transform={`rotate(${deg} 32 32)`} />
          ))}
        </g>
      </g>
    );

    const MoonElement = ({ scale = 0.8, x = 32, y = 32 }) => (
      <g transform={`translate(${x} ${y}) scale(${scale}) translate(-32 -32)`}>
        <path fill="url(#gradMoon)" d="M42,32 C42,44.15 32.15,54 20,54 C18.1,54 16.27,53.76 14.5,53.3 C21.4,56.8 30.1,56.5 36.8,51.8 C45.5,45.8 47.5,33.7 41.5,25 C38.5,20.6 33.8,17.8 28.8,17.1 C36.6,18.4 42,24.5 42,32 Z" className="animate-pulse origin-center" />
      </g>
    );

    const CloudElement = ({ type = 'white', scale = 1, x = 32, y = 32, delay = '0s', opacity = 1 }) => (
      <g transform={`translate(${x} ${y}) scale(${scale}) translate(-32 -32)`} opacity={opacity} className="animate-float-cloud" style={{ animationDelay: delay }}>
        <path filter="url(#dropShadow)" fill={type === 'white' ? "url(#gradCloudWhite)" : "url(#gradCloudGrey)"} d="M46.5 42h-25a10 10 0 1 1 9.5-13.1 14 14 0 0 1 25.5 4.1A8.5 8.5 0 0 1 46.5 42Z" />
      </g>
    );

    switch (condition) {
      case 'Sunny':
        return (
          <svg viewBox="0 0 64 64" className={className}>
            <Definitions />
            <SunElement scale={1.2} />
          </svg>
        );
      case 'Clear':
        return (
          <svg viewBox="0 0 64 64" className={className}>
            <Definitions />
            <MoonElement scale={1.1} x={36} />
          </svg>
        );
      case 'Mostly Sunny':
      case 'Mostly Clear':
        return (
          <svg viewBox="0 0 64 64" className={className}>
            <Definitions />
            {isDay ? <SunElement x={28} y={28} scale={0.9} /> : <MoonElement x={28} y={28} scale={0.8} />}
            <CloudElement scale={0.7} x={42} y={38} delay="0.5s" />
          </svg>
        );
      case 'Partly Cloudy':
        return (
          <svg viewBox="0 0 64 64" className={className}>
            <Definitions />
            {isDay ? <SunElement x={24} y={24} scale={0.8} /> : <MoonElement x={24} y={24} scale={0.7} />}
            <CloudElement scale={0.9} x={36} y={36} />
          </svg>
        );
      case 'Mostly Cloudy':
        return (
          <svg viewBox="0 0 64 64" className={className}>
            <Definitions />
            {isDay ? <SunElement x={20} y={20} scale={0.6} glow={false} /> : <MoonElement x={20} y={20} scale={0.5} />}
            <CloudElement scale={0.8} x={28} y={32} opacity={0.7} delay="1s" />
            <CloudElement scale={1} x={36} y={38} />
          </svg>
        );
      case 'Cloudy':
        return (
          <svg viewBox="0 0 64 64" className={className}>
            <Definitions />
            <CloudElement type="grey" scale={0.8} x={28} y={30} opacity={0.6} delay="1s" />
            <CloudElement type="white" scale={1} x={34} y={38} />
          </svg>
        );
      case 'Rainy':
        return (
          <svg viewBox="0 0 64 64" className={className}>
            <Definitions />
            <g className="animate-rain-1" stroke="#60A5FA" strokeWidth="2.5" strokeLinecap="round">
              <line x1="24" y1="44" x2="22" y2="52" />
              <line x1="34" y1="44" x2="32" y2="52" />
              <line x1="44" y1="44" x2="42" y2="52" />
            </g>
            <CloudElement type="grey" scale={1.1} x={32} y={36} />
          </svg>
        );
      case 'Storm':
        return (
          <svg viewBox="0 0 64 64" className={className}>
            <Definitions />
            <path className="animate-flash" fill="#FBBF24" d="M34 28l-8 12h6l-4 14 12-16h-6l6-10z" filter="url(#glowSun)" />
            <CloudElement type="grey" scale={1.1} x={32} y={32} opacity={0.9} />
          </svg>
        );
      case 'Sunrise':
        return (
          <div className={`${className} flex items-center justify-center`}>
            <Sunrise className="text-orange-400 animate-bounce" size={24} />
          </div>
        );
      case 'Sunset':
        return (
          <div className={`${className} flex items-center justify-center`}>
            <Sunset className="text-orange-600 animate-bounce" size={24} />
          </div>
        );
      default:
        return <Loader2 className={`animate-spin ${className}`} />;
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-[90px] border border-theme-border rounded-[14px]">
        <Loader2 className="animate-spin text-theme-accent" size={24} />
      </div>
    );
  }

  if (error || forecast.length === 0) {
    return (
      <div className="flex justify-center items-center h-[90px] border border-theme-border rounded-[14px]">
        <p className="text-theme-red text-xs font-bold uppercase tracking-widest text-center">Unable to load forecast</p>
      </div>
    );
  }

  const previewHourly = hourly.slice(0, 5);

  return (
    <>
      <div 
        className="flex gap-[8px] overflow-x-auto pb-1 mt-[10px] w-full hide-scrollbar cursor-pointer group"
        onClick={() => setModalOpen(true)}
      >
        {previewHourly.map((hour, index) => {
          const hourDate = new Date(hour.time);
          const isNow = index === 0;
          return (
            <div key={hour.time} className={`shrink-0 bg-theme-surface border rounded-[14px] p-[10px_14px] text-center w-[70px] transition-colors group-hover:border-theme-accent ${isNow ? 'border-theme-accent bg-theme-surface-elevated' : 'border-theme-border'}`}>
              <div className="text-theme-text-muted text-[10px] whitespace-nowrap overflow-hidden text-ellipsis">
                {isNow ? 'Now' : format(hourDate, 'ha')}
              </div>
              <div className="flex items-center justify-center my-1 h-8">
                <AnimatedWeatherIcon condition={hour.condition} isDay={hour.isDay} className="w-8 h-8 shrink-0 mx-auto" />
              </div>
              <div className="text-theme-text-tertiary text-[12px] font-medium">{Math.round(hour.temp)}°</div>
            </div>
          );
        })}
        <div className="shrink-0 border border-transparent rounded-[14px] p-[10px] text-center flex flex-col justify-center items-center opacity-70">
          <div className="text-[11px] text-theme-accent font-bold uppercase tracking-wider">Details</div>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-theme-bg/80 backdrop-blur-sm animate-fade-in pointer-events-auto">
          <motion.div 
            initial={{ scale: 0.9, y: 30 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.9, y: 30 }}
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
            className="bg-theme-surface border border-theme-border rounded-t-[20px] sm:rounded-[20px] p-5 w-full max-w-md shadow-2xl relative max-h-[85vh] flex flex-col pt-6 sm:pt-5"
          >
            <button 
              onClick={() => setModalOpen(false)}
              className="absolute top-4 right-4 text-theme-text-muted hover:text-theme-accent bg-theme-bg rounded-full p-1 border border-theme-border transition-colors"
            >
              <X size={18} />
            </button>
            <h3 className="text-[18px] font-black text-theme-text mb-4 uppercase tracking-tighter">Detailed Forecast</h3>
            
            <div className="overflow-y-auto hide-scrollbar flex flex-col gap-6 pb-24">
              
              {/* Regional Radar / Map */}
              {location && (
                <div>
                  <h4 className="text-[11px] font-bold text-theme-text-muted mb-3 uppercase tracking-[2px]">Temperature Map</h4>
                  <div className="w-full h-[200px] rounded-[16px] overflow-hidden border border-theme-border bg-theme-surface-elevated relative">
                    <iframe
                      width="100%"
                      height="100%"
                      style={{ border: 0 }}
                      src={`https://embed.windy.com/embed2.html?lat=${location.lat}&lon=${location.lon}&detailLat=${location.lat}&detailLon=${location.lon}&width=650&height=450&zoom=6&level=surface&overlay=temp&menu=&message=&marker=&calendar=now&pressure=&type=map&location=coordinates&detail=&metricWind=km%2Fh&metricTemp=%C2%B0C`}
                    ></iframe>
                    <div className="absolute inset-0 pointer-events-none rounded-[16px] shadow-[inset_0_0_20px_rgba(0,0,0,0.3)]"></div>
                  </div>
                </div>
              )}

              {/* 24 Hour Forecast Scroll */}
              <div>
                <h4 className="text-[11px] font-bold text-theme-text-muted mb-3 uppercase tracking-[2px]">Next 24 Hours</h4>
                <div className="flex gap-[8px] overflow-x-auto pb-2 w-full hide-scrollbar snap-x">
                  {hourly.map((hour, index) => {
                    const hourDate = new Date(hour.time);
                    const isNow = index === 0;
                    return (
                      <div key={hour.time} className={`snap-center shrink-0 bg-theme-surface border rounded-[18px] p-[14px] text-center w-[85px] ${isNow ? 'border-theme-accent bg-theme-accent/5' : 'border-theme-border'}`}>
                        <div className="text-theme-text-muted text-[10px] font-bold uppercase tracking-wider mb-2">
                          {isNow ? 'Now' : format(hourDate, 'ha')}
                        </div>
                        <div className="flex items-center justify-center my-2 h-10">
                          <AnimatedWeatherIcon condition={hour.condition} isDay={hour.isDay} className="w-10 h-10 shrink-0 mx-auto" />
                        </div>
                        <div className="text-theme-text font-black text-[16px]">{Math.round(hour.temp)}°</div>
                        <div className="text-[9px] text-theme-text-muted mt-1 leading-tight h-4 overflow-hidden">{hour.condition}</div>
                        {hour.precipitationProb !== undefined && hour.precipitationProb > 0 && (
                          <div className="flex items-center justify-center gap-[2px] mt-2 text-theme-blue">
                            <Droplets size={10} />
                            <span className="text-[10px] font-bold">{hour.precipitationProb}%</span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 7 Day Forecast List */}
              <div>
                <h4 className="text-[11px] font-bold text-theme-text-muted mb-3 uppercase tracking-[2px]">7-Day Forecast</h4>
                <div className="bg-theme-surface-elevated border border-theme-border rounded-[20px] p-3 flex flex-col gap-1">
                  {forecast.map((day, index) => (
                    <div key={day.date} className="flex items-center justify-between p-3 rounded-[14px] hover:bg-theme-bg/50 transition-colors">
                      <div className="w-[85px] text-[14px] font-bold text-theme-text">
                        {index === 0 ? 'Today' : format(parseISO(day.date), 'EEEE')}
                      </div>
                      <div className="flex items-center gap-3 flex-1 justify-center">
                        <AnimatedWeatherIcon condition={day.condition} className="w-7 h-7 shrink-0" />
                        <span className="text-[11px] text-theme-text-muted font-medium w-20 hidden sm:block">{day.condition}</span>
                      </div>
                      <div className="flex items-center gap-4 justify-end text-[14px] w-[100px] whitespace-nowrap">
                         <div className="flex items-center gap-1 text-theme-blue w-10 justify-end">
                            {day.precipitationProb !== undefined && day.precipitationProb > 10 && (
                                <span className="text-[10px] font-bold">{day.precipitationProb}%</span>
                            )}
                         </div>
                         <div className="flex gap-2">
                            <span className="text-theme-text-muted font-medium">{Math.round(day.minTemp)}°</span>
                            <span className="font-black text-theme-text">{Math.round(day.maxTemp)}°</span>
                         </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          </motion.div>
        </div>
      )}
    </>
  );
}
