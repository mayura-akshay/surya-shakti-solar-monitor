import { useState, useEffect } from 'react';
import { Sun, Cloud, CloudRain, Zap, Activity } from 'lucide-react';
import { useSolarViewModel } from '../hooks/useSolarViewModel';
import { useWeatherForecast } from '../hooks/useWeatherForecast';
import WeatherWidget from './WeatherWidget';
import { motion, useAnimation, useMotionValue, useTransform, animate } from 'motion/react';

export default function Dashboard({ vm }: { vm: ReturnType<typeof useSolarViewModel> }) {
  const today = vm.getTodayLog();
  const report = vm.getSavingsReport();
  const { forecast, hourly, loading, error, location } = useWeatherForecast();

  // Sync current weather condition to ViewModel
  useEffect(() => {
    if (hourly.length > 0) {
      vm.setCurrentWeather(hourly[0].condition);
    }
  }, [hourly, vm]);
  const [liveMetrics, setLiveMetrics] = useState({ generationWatts: 0, consumptionWatts: 0 });
  const [wsStatus, setWsStatus] = useState<'connecting' | 'connected' | 'disconnected'>('connecting');

  useEffect(() => {
    let interval: number;
    // Simulate WebSocket connection delay
    const connectTimer = setTimeout(() => {
      setWsStatus('connected');
      
      // Simulate incoming WebSocket messages every 2 seconds
      interval = window.setInterval(() => {
        // Base values depend on the daily total to keep it somewhat realistic
        const isSun = vm.currentWeather === 'Sunny' || vm.currentWeather === 'Clear';
        const baseGenKw = today.generationKwh > 0 ? today.generationKwh / 5 : (isSun ? 3.5 : 1.2);
        const baseConsKw = today.consumptionKwh > 0 ? today.consumptionKwh / 8 : 2.1;
        
        // Add random fluctuation (+/- 15%)
        const randomFluctuation = (Math.random() * 0.3) - 0.15;
        const currentGen = Math.max(0, baseGenKw * (1 + randomFluctuation) * 1000);
        const currentCons = Math.max(0, baseConsKw * (1 + randomFluctuation) * 1000);
        
        setLiveMetrics({
          generationWatts: currentGen,
          consumptionWatts: currentCons
        });
      }, 2000);
    }, 1000);

    return () => {
      clearTimeout(connectTimer);
      if (interval) clearInterval(interval);
    };
  }, [today.generationKwh, today.consumptionKwh, vm.currentWeather]);

  // Circular progress calculation
  const total = today.generationKwh + today.consumptionKwh || 1;
  const solarPrc = Math.min((today.generationKwh / total) * 100, 100);
  const efficiencyScore = Math.round(solarPrc);
  
  // Circumference = 2 * pi * r (r=90)
  const ringCircumference = 2 * Math.PI * 90;
  const ringDashoffset = ringCircumference - (efficiencyScore / 100) * ringCircumference;

  const isCloseToGoal = vm.consumptionGoalKwh && today.consumptionKwh >= (vm.consumptionGoalKwh * 0.8) && today.consumptionKwh < vm.consumptionGoalKwh;
  const isRainForecasted = forecast && forecast.some((day: any) => day.condition === 'Rainy' || day.condition === 'Storm');

  if (vm.logs.length === 0 && wsStatus === 'connecting') {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-theme-text-muted">
        <Activity className="animate-pulse mb-4" size={40} />
        <p className="text-[14px]">Loading your energy data...</p>
      </div>
    );
  }

  return (
    <motion.div 
      initial="hidden"
      animate="visible"
      variants={{
        hidden: { opacity: 0 },
        visible: { opacity: 1, transition: { staggerChildren: 0.12, delayChildren: 0.1 } }
      }}
      className="flex flex-col w-full pb-24"
    >
      
      {/* Total Savings - New */}
      <motion.div 
        variants={{ hidden: { opacity: 0, y: 30, scale: 0.95 }, visible: { opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 300, damping: 24 } } }}
        whileHover={{ scale: 1.02, y: -2, transition: { type: "spring", stiffness: 400, damping: 25 } }}
        className="relative overflow-hidden rounded-[24px] bg-theme-surface-elevated border border-theme-border p-6 shadow-lg mb-6"
      >
        <div className="absolute -right-8 -top-8 w-32 h-32 bg-theme-success/15 rounded-full blur-[40px] pointer-events-none"></div>
        <div className="flex justify-between items-center mb-3 relative z-10">
          <span className="text-theme-text-muted text-[13px] font-medium tracking-[0.5px] flex items-center gap-2">
            <span className="text-[16px]">💰</span> Total Savings
          </span>
          <span className="text-[10px] uppercase font-bold tracking-[1px] bg-theme-green-dark text-theme-success px-[8px] py-[4px] rounded-md border border-[#166534]">All Time</span>
        </div>
        <div className="text-theme-success text-[36px] font-black font-mono tracking-tight relative z-10 drop-shadow-[0_0_12px_rgba(34,197,94,0.3)]">
          {report.currencySymbol}{(report.totalSavings).toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})}
        </div>
      </motion.div>

      {/* Live Power Flow */}
      {vm.userProfile?.solarAppConnected || vm.userProfile?.bescomConnected ? (
        <motion.div 
          variants={{ hidden: { opacity: 0, y: 30, scale: 0.95 }, visible: { opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 300, damping: 24 } } }}
          whileHover={{ scale: 1.01, y: -2, transition: { type: "spring", stiffness: 400, damping: 25 } }}
          className="mb-6 bg-theme-surface border border-theme-border rounded-[20px] p-5 shadow-sm"
        >
          <div className="flex justify-between items-center mb-4">
            <div className="flex items-center gap-2 text-theme-text">
              <Activity size={18} className={vm.userProfile.solarAppConnected ? "text-theme-accent" : "text-theme-blue"} />
              <h3 className="font-medium text-[15px]">Live Power {vm.userProfile.solarAppConnected && vm.userProfile.bescomConnected ? '(Solar & Grid)' : vm.userProfile.solarAppConnected ? '(Solar)' : '(Grid)'}</h3>
            </div>
            <div className="flex items-center gap-1.5">
              <div className={`w-2 h-2 rounded-full ${wsStatus === 'connected' ? 'bg-theme-success animate-pulse' : 'bg-theme-text-muted mt-0.5'}`}></div>
              <span className="text-[11px] text-theme-text-muted font-medium uppercase tracking-wider">
                {wsStatus === 'connected' ? 'Live' : 'Connecting...'}
              </span>
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            {vm.userProfile.solarAppConnected ? (
              <div className="flex flex-col items-center p-3 rounded-[14px] bg-theme-surface-elevated border border-theme-border">
                <div className="text-[11px] text-theme-text-muted font-medium tracking-wide mb-1 uppercase">Generating</div>
                <div className="text-[24px] font-bold font-mono text-theme-accent">
                  {(wsStatus === 'connected' ? (liveMetrics.generationWatts / 1000) : 0).toFixed(2)}<span className="text-[12px] ml-1 text-theme-text-muted font-normal">kW</span>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center p-3 rounded-[14px] bg-theme-surface-elevated border border-theme-border opacity-50">
                <div className="text-[11px] text-theme-text-muted font-medium tracking-wide mb-1 uppercase">Generating</div>
                <div className="text-[14px] mt-2 font-mono text-theme-text-muted">Manual</div>
              </div>
            )}
            
            {vm.userProfile.bescomConnected ? (
              <div className="flex flex-col items-center p-3 rounded-[14px] bg-theme-surface-elevated border border-theme-border">
                <div className="text-[11px] text-theme-text-muted font-medium tracking-wide mb-1 uppercase">Consuming</div>
                <div className="text-[24px] font-bold font-mono text-theme-blue">
                  {(wsStatus === 'connected' ? (liveMetrics.consumptionWatts / 1000) : 0).toFixed(2)}<span className="text-[12px] ml-1 text-theme-text-muted font-normal">kW</span>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center p-3 rounded-[14px] bg-theme-surface-elevated border border-theme-border opacity-50">
                <div className="text-[11px] text-theme-text-muted font-medium tracking-wide mb-1 uppercase">Consuming</div>
                <div className="text-[14px] mt-2 font-mono text-theme-text-muted">Manual</div>
              </div>
            )}
          </div>
        </motion.div>
      ) : (
        <motion.div 
          variants={{ hidden: { opacity: 0, y: 30, scale: 0.95 }, visible: { opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 300, damping: 24 } } }}
          whileHover={{ scale: 1.01, y: -2, transition: { type: "spring", stiffness: 400, damping: 25 } }}
          className="mb-6 relative overflow-hidden bg-gradient-to-br from-theme-surface to-theme-surface-elevated border border-theme-border rounded-[20px] p-5 shadow-sm"
        >
          <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
            <Activity size={80} />
          </div>
          <div className="flex items-center justify-between mb-4 relative z-10">
            <div className="flex items-center gap-2 text-theme-text">
              <div className="bg-theme-accent/20 p-1.5 rounded-lg border border-theme-accent/30">
                <Activity size={16} className="text-theme-accent" />
              </div>
              <h3 className="font-medium text-[15px]">Manual Mode Active</h3>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-4 items-center justify-between bg-theme-bg/80 p-4 rounded-xl border border-theme-border/50 relative z-10">
            <div className="flex-1 text-center sm:text-left">
              <p className="text-[13px] text-theme-text-muted mb-1 font-medium">Live sync is disabled</p>
              <p className="text-[11px] text-theme-text-muted leading-relaxed">
                Connect your inverter app or utility smart meter in settings for real-time data, or use the <strong>Manual Entry</strong> section below to log today's generation.
              </p>
            </div>
          </div>
        </motion.div>
      )}

      {/* Energy Independence Score Card */}
      <motion.div 
        variants={{ hidden: { opacity: 0, scale: 0.9, y: 40 }, visible: { opacity: 1, scale: 1, y: 0, transition: { type: "spring", bounce: 0.3, duration: 1 } } }}
        whileHover={{ scale: 1.02, y: -4, transition: { type: "spring", stiffness: 300, damping: 20 } }}
        className="relative w-full rounded-[36px] bg-theme-bg border border-theme-accent/20 p-8 flex flex-col items-center overflow-hidden mb-6 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.1)] sm:shadow-[0_20px_60px_-15px_var(--color-theme-border)] isolated"
      >
        
        {/* Background Grid Pattern */}
        <div className="absolute inset-0 opacity-[0.03] pointer-events-none" style={{ backgroundImage: 'linear-gradient(var(--color-theme-text) 1px, transparent 1px), linear-gradient(90deg, var(--color-theme-text) 1px, transparent 1px)', backgroundSize: '24px 24px' }}></div>

        {/* Pulse Glow Effect */}
        <motion.div 
          animate={{ scale: [1, 1.2, 1], opacity: [0.1, 0.2, 0.1] }}
          transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
          className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] h-[300px] bg-theme-accent rounded-full blur-[100px] pointer-events-none"
        ></motion.div>

        {/* Floating background particles */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          {[...Array(6)].map((_, i) => (
            <motion.div
              key={i}
              initial={{ y: '100%', x: `${Math.random() * 100}%`, opacity: 0 }}
              animate={{ y: '-20%', opacity: [0, 0.8, 0], scale: [1, Math.random() + 0.5, 0] }}
              transition={{ duration: Math.random() * 5 + 5, repeat: Infinity, delay: Math.random() * 5, ease: 'linear' }}
              className="absolute w-1 h-1 rounded-full bg-theme-accent shadow-[0_0_8px_var(--color-theme-accent)]"
            />
          ))}
        </div>

        <div className="relative mt-4 mb-6">
          <svg width="260" height="260" viewBox="0 0 260 260" className="transform -rotate-90">
            {/* Outer dotted ring (tech style) */}
            <motion.circle 
              cx="130" cy="130" r="118" fill="none" stroke="var(--color-theme-accent)" strokeWidth="1" strokeDasharray="4 6" opacity="0.3"
              animate={{ rotate: 360 }}
              transition={{ duration: 40, repeat: Infinity, ease: "linear" }}
              style={{ originX: '130px', originY: '130px' }}
            />
            {/* Inner dashed ring */}
            <motion.circle 
              cx="130" cy="130" r="82" fill="none" stroke="var(--color-theme-accent)" strokeWidth="1" strokeDasharray="1 4" opacity="0.4"
              animate={{ rotate: -360 }}
              transition={{ duration: 30, repeat: Infinity, ease: "linear" }}
              style={{ originX: '130px', originY: '130px' }}
            />
            
            {/* Background track */}
            <circle cx="130" cy="130" r="100" fill="none" stroke="var(--color-theme-border)" strokeWidth="18" />
            
            {/* Progress track */}
            <motion.circle 
              cx="130" cy="130" r="100" fill="none" stroke="url(#scoreGradient)" strokeWidth="18" strokeLinecap="round" 
              strokeDasharray={100 * 2 * Math.PI} 
              initial={{ strokeDashoffset: 100 * 2 * Math.PI }}
              animate={{ strokeDashoffset: (100 * 2 * Math.PI) - (efficiencyScore / 100) * (100 * 2 * Math.PI) }}
              transition={{ duration: 2, ease: "easeOut", delay: 0.2 }}
              className="drop-shadow-[0_0_20px_rgba(255,215,0,0.8)] filter"
            />
            
            <defs>
              <linearGradient id="scoreGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FFF5B8" />
                <stop offset="50%" stopColor="var(--color-theme-accent)" />
                <stop offset="100%" stopColor="var(--color-theme-accent-dark)" />
              </linearGradient>
            </defs>
          </svg>

          {/* Center Text */}
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-[11px] text-theme-accent font-bold tracking-[4px] uppercase mb-1 opacity-80 backdrop-blur-sm">Score</span>
            <div className="flex items-start">
              <motion.span 
                initial={{ opacity: 0, scale: 0.5 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5, delay: 0.4 }}
                className="text-theme-text text-[72px] font-black font-mono tracking-tighter leading-none drop-shadow-[0_0_30px_rgba(255,215,0,0.6)]"
              >
                {efficiencyScore}
              </motion.span>
              <span className="text-theme-accent text-[28px] font-mono font-bold leading-none mt-2 opacity-80 pt-1">%</span>
            </div>
          </div>
        </div>

        {/* Footer info */}
        <div className="flex flex-col items-center relative z-10 w-full text-center mt-2">
          <h2 className="text-theme-text/90 text-[20px] font-bold tracking-[1px] mb-1">Energy Independence</h2>
          <div className="w-12 h-1 bg-theme-accent/50 rounded-full mb-3 shadow-[0_0_10px_var(--color-theme-accent)]"></div>
          <motion.div 
            whileHover={{ scale: 1.05 }}
            className="mt-[4px] text-theme-accent-text text-[14px] font-bold tracking-[0.5px] bg-gradient-to-r from-theme-accent to-[#FDE68A] px-5 py-2.5 rounded-full shadow-[0_0_20px_rgba(255,215,0,0.3)] flex items-center gap-[10px]"
          >
            {efficiencyScore >= 80 ? (
              <><span className="text-[18px]">🏆</span> Premium Prosumer</>
            ) : efficiencyScore >= 60 ? (
              <><span className="text-[18px]">✅</span> Strong Efficiency</>
            ) : efficiencyScore >= 40 ? (
              <><span className="text-[18px]">⚠️</span> Needs Optimization</>
            ) : (
              <><span className="text-[18px]">🔴</span> Grid Dependent</>
            )}
          </motion.div>
        </div>
      </motion.div>

      {/* Notifications / Alerts */}
      {vm.userProfile?.notificationsEnabled && (
        <div className="mt-4">
          {vm.userProfile.alertOnConsumptionGoal && isCloseToGoal && (
            <div className="tip-card bg-theme-yellow-dark text-theme-accent border-[#854d0e]">
              <div className="flex items-center gap-2 mb-[7px]">
                <span className="text-[15px]">⚠️</span>
                <span className="text-[12px] font-medium">Close to Goal</span>
              </div>
              <div className="text-theme-text-muted text-[12px] leading-[1.65]">You are at {((today.consumptionKwh / (vm.consumptionGoalKwh as number)) * 100).toFixed(0)}% of your daily consumption goal.</div>
            </div>
          )}
          {vm.userProfile.alertOnRainForecast && isRainForecasted && (
            <div className="tip-card bg-theme-red-dark border-[#991b1b]">
              <div className="flex items-center gap-2 mb-[7px]">
                <span className="text-[15px]">🌧️</span>
                <span className="text-theme-red text-[12px] font-medium">Rain Expected</span>
              </div>
              <div className="text-theme-text-muted text-[12px] leading-[1.65]">Rain is forecasted. Expect lower solar generation.</div>
            </div>
          )}
        </div>
      )}

      {/* Stats Row */}
      <motion.div 
        variants={{ hidden: { opacity: 0, y: 30, scale: 0.95 }, visible: { opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 300, damping: 24 } } }}
        className="grid grid-cols-2 gap-[12px] mt-2 mb-[16px]"
      >
        <motion.div whileHover={{ scale: 1.02, y: -2 }} className="rounded-[20px] bg-theme-surface border border-theme-border p-4 shadow-sm flex flex-col justify-between">
          <div className="text-theme-text-muted text-[12px] font-medium tracking-[0.3px] flex items-center gap-1.5 mb-2">
            <span>🌡️</span> Temp
          </div>
          <div>
            <div className="text-[20px] font-bold text-theme-text mb-2 leading-none">
              {hourly.length > 0 ? Math.round(hourly[0].temp) : '--'}
              <span className="text-[12px] text-theme-text-muted font-normal ml-0.5">°C</span>
            </div>
            <span className="inline-flex items-center text-[10px] font-medium px-2 py-1 rounded-md bg-theme-yellow-dark text-theme-accent border border-theme-accent-dark tracking-[0.3px]">
              {hourly.length > 0 ? hourly[0].condition : 'Loading'}
            </span>
          </div>
        </motion.div>
        
        <motion.div whileHover={{ scale: 1.02, y: -2 }} className="rounded-[20px] bg-theme-surface border border-theme-border p-4 shadow-sm flex flex-col justify-between">
          <div className="text-theme-text-muted text-[12px] font-medium tracking-[0.3px] flex items-center gap-1.5 mb-2">
            <span>⚡</span> Tomorrow
          </div>
          <div>
            <div className="text-[20px] font-bold text-theme-text mb-2 leading-none">
              {forecast.length > 1 ? forecast[1].condition : '--'}
            </div>
            <span className="inline-flex items-center text-[10px] font-medium px-2 py-1 rounded-md bg-theme-green-dark text-theme-success border border-[#166534] tracking-[0.3px]">
              {forecast.length > 1 ? `${Math.round(forecast[1].maxTemp)}°C High` : 'Fetching'}
            </span>
          </div>
        </motion.div>
      </motion.div>

      {/* Today's Flow */}
      <motion.div 
        variants={{ hidden: { opacity: 0, y: 30, scale: 0.95 }, visible: { opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 300, damping: 24 } } }} 
        whileHover={{ scale: 1.01, y: -2 }}
        className="card"
      >
        <div className="card-title">Today's Energy Flow</div>
        
        <div className="flex items-center gap-[12px] mb-[16px]">
          <div className="w-[40px] h-[40px] rounded-[12px] flex items-center justify-center text-[18px] shrink-0 bg-theme-yellow-dark text-theme-accent border border-theme-accent-dark">☀</div>
          <div className="flex-1">
            <div className="text-theme-text-muted text-[12px] mb-[6px] font-medium tracking-[0.3px]">Solar Generated</div>
            <div className="h-[6px] bg-theme-surface-elevated rounded-[3px] overflow-hidden border border-theme-border">
              <div className="h-full rounded-[3px] bg-theme-accent transition-all duration-1000 relative" style={{width: `${Math.min((today.generationKwh/15)*100, 100)}%`}}>
                <div className="absolute top-0 right-0 bottom-0 w-4 bg-[#FCFBF4]/30 blur-[2px]"></div>
              </div>
            </div>
          </div>
          <div className="text-theme-accent text-[15px] font-semibold font-mono shrink-0 min-w-[60px] text-right">{today.generationKwh.toFixed(1)}<span className="text-[10px] text-theme-text-muted ml-1">kWh</span></div>
        </div>

        <div className="flex items-center gap-[12px] mb-[16px]">
          <div className="w-[40px] h-[40px] rounded-[12px] flex items-center justify-center text-[18px] shrink-0 bg-theme-surface-elevated text-theme-blue border border-theme-border">🏠</div>
          <div className="flex-1">
            <div className="text-theme-text-muted text-[12px] mb-[6px] font-medium tracking-[0.3px]">Home Consumed</div>
            <div className="h-[6px] bg-theme-surface-elevated rounded-[3px] overflow-hidden border border-theme-border">
              <div className="h-full rounded-[3px] bg-theme-blue transition-all duration-1000 relative" style={{width: `${Math.min((today.consumptionKwh/20)*100, 100)}%`}}>
                <div className="absolute top-0 right-0 bottom-0 w-4 bg-[#FCFBF4]/30 blur-[2px]"></div>
              </div>
            </div>
          </div>
          <div className="text-theme-blue text-[15px] font-semibold font-mono shrink-0 min-w-[60px] text-right">{today.consumptionKwh.toFixed(1)}<span className="text-[10px] text-theme-text-muted ml-1">kWh</span></div>
        </div>

        <div className="flex items-center gap-[12px]">
          <div className="w-[40px] h-[40px] rounded-[12px] flex items-center justify-center text-[18px] shrink-0 bg-theme-green-dark text-theme-success border border-[#166534]">🔌</div>
          <div className="flex-1">
            <div className="text-theme-text-muted text-[12px] mb-[6px] font-medium tracking-[0.3px]">Grid Used</div>
            <div className="h-[6px] bg-theme-surface-elevated rounded-[3px] overflow-hidden border border-theme-border">
              <div className="h-full rounded-[3px] bg-theme-success transition-all duration-1000 relative" style={{width: `${Math.min((Math.max(0, today.consumptionKwh - today.generationKwh)/10)*100, 100)}%`}}>
                <div className="absolute top-0 right-0 bottom-0 w-4 bg-[#FCFBF4]/30 blur-[2px]"></div>
              </div>
            </div>
          </div>
          <div className="text-theme-success text-[15px] font-semibold font-mono shrink-0 min-w-[60px] text-right">{Math.max(0, today.consumptionKwh - today.generationKwh).toFixed(1)}<span className="text-[10px] text-theme-text-muted ml-1">kWh</span></div>
        </div>
      </motion.div>

      {/* Energy Saving Tips */}
      <motion.div 
        variants={{ hidden: { opacity: 0, y: 30, scale: 0.95 }, visible: { opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 300, damping: 24 } } }} 
        whileHover={{ scale: 1.01, y: -2 }}
        className="card mb-[16px]"
      >
        <div className="card-title">Energy Saving Tips</div>
        <ul className="space-y-4">
          <li className="flex items-start gap-3">
            <span className="text-[18px] leading-tight mt-[1px]">💡</span>
            <div className="text-theme-text-muted text-[13px] leading-[1.45]">
              <strong className="text-theme-text font-medium block mb-1">Shift Heavy Loads</strong>
              Run delay-start appliances like dishwashers and washing machines during peak solar hours.
            </div>
          </li>
          <li className="flex items-start gap-3">
            <span className="text-[18px] leading-tight mt-[1px]">🌡️</span>
            <div className="text-theme-text-muted text-[13px] leading-[1.45]">
              <strong className="text-theme-text font-medium block mb-1">Optimize Heating & Cooling</strong>
              Pre-cool or pre-heat your home before the sun sets to reduce grid reliance in the evening.
            </div>
          </li>
          <li className="flex items-start gap-3">
            <span className="text-[18px] leading-tight mt-[1px]">🔌</span>
            <div className="text-theme-text-muted text-[13px] leading-[1.45]">
              <strong className="text-theme-text font-medium block mb-1">Unplug Phantom Drains</strong>
              Turn off devices on standby mode. Electronics still draw power when plugged in but not in use.
            </div>
          </li>
        </ul>
      </motion.div>

      {/* Weather Forecast */}
      <motion.div 
        variants={{ hidden: { opacity: 0, y: 30, scale: 0.95 }, visible: { opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 300, damping: 24 } } }} 
        whileHover={{ scale: 1.01, y: -2 }}
        className="card"
      >
        <div className="card-title flex justify-between">
          <span>Weather Forecast</span>
          <button onClick={() => vm.simulateGeneration()} className="text-[10px] text-theme-accent bg-theme-yellow-dark px-2 rounded-full border border-theme-accent-dark">Simulate</button>
        </div>
        <WeatherWidget forecast={forecast} hourly={hourly} loading={loading} error={error} location={location} />
      </motion.div>

      {vm.isPeakSuggestionActive && (
        <motion.div variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } }} className="tip-card">
          <div className="flex items-center gap-[8px] mb-[7px]">
            <span className="text-[15px] animate-pulse">⚡</span>
            <span className="text-theme-success text-[12px] font-medium">Peak Sun Alert — Right Now!</span>
          </div>
          <div className="text-theme-text-tertiary text-[12px] leading-[1.65]">Solar output is at maximum. Best time to run heavy appliances. You'll save money.</div>
        </motion.div>
      )}

    </motion.div>
  );
}
