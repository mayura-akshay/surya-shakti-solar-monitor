import React, { useState, useEffect } from 'react';
import { useSolarViewModel, getCurrencySymbol } from '../hooks/useSolarViewModel';
import { auth } from '../lib/firebase';
import { deleteUser, signOut } from 'firebase/auth';
import { LogOut } from 'lucide-react';
import { motion } from 'motion/react';

export default function Settings({ vm }: { vm: ReturnType<typeof useSolarViewModel> }) {
  const [goalInput, setGoalInput] = useState(vm.userProfile?.consumptionGoalKwh?.toString() || '');
  const [currency, setCurrency] = useState(vm.userProfile?.currency || 'INR');
  
  const [alertOnConsumptionGoal, setAlertOnConsumptionGoal] = useState(vm.userProfile?.alertOnConsumptionGoal || false);
  const [alertOnHighGeneration, setAlertOnHighGeneration] = useState(vm.userProfile?.alertOnHighGeneration || false);
  const [alertOnRainForecast, setAlertOnRainForecast] = useState(vm.userProfile?.alertOnRainForecast || false);
  const [emailNotificationsEnabled, setEmailNotificationsEnabled] = useState(vm.userProfile?.emailNotificationsEnabled || false);

  const [solarAppConnected, setSolarAppConnected] = useState(vm.userProfile?.solarAppConnected || false);
  const [bescomConnected, setBescomConnected] = useState(vm.userProfile?.bescomConnected || false);

  const [locationSearch, setLocationSearch] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [locationName, setLocationName] = useState(vm.userProfile?.locationName || 'Bengaluru, Karnataka');
  const [coords, setCoords] = useState({ lat: vm.userProfile?.latitude || 12.9716, lon: vm.userProfile?.longitude || 77.5946 });

  const [connectingApp, setConnectingApp] = useState<string | null>(null);
  const [connectFormData, setConnectFormData] = useState({ field1: '', field2: '' });

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    setGoalInput(vm.userProfile?.consumptionGoalKwh?.toString() || '');
    setCurrency(vm.userProfile?.currency || 'INR');
    setAlertOnConsumptionGoal(vm.userProfile?.alertOnConsumptionGoal || false);
    setAlertOnHighGeneration(vm.userProfile?.alertOnHighGeneration || false);
    setAlertOnRainForecast(vm.userProfile?.alertOnRainForecast || false);
    setEmailNotificationsEnabled(vm.userProfile?.emailNotificationsEnabled || false);
    setSolarAppConnected(vm.userProfile?.solarAppConnected || false);
    setBescomConnected(vm.userProfile?.bescomConnected || false);
    if (vm.userProfile?.locationName) setLocationName(vm.userProfile.locationName);
    if (vm.userProfile?.latitude && vm.userProfile?.longitude) {
      setCoords({ lat: vm.userProfile.latitude, lon: vm.userProfile.longitude });
    }
  }, [vm.userProfile]);

  const handleSettingsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const g = parseFloat(goalInput);
    if (!isNaN(g)) {
      try {
        await vm.updateUserProfile({
          currency,
          consumptionGoalKwh: g,
          notificationsEnabled: true,
          emailNotificationsEnabled,
          alertOnConsumptionGoal,
          alertOnHighGeneration,
          alertOnRainForecast,
          solarAppConnected,
          bescomConnected,
          locationName,
          latitude: coords.lat,
          longitude: coords.lon
        });
        (document.activeElement as HTMLElement)?.blur();
        alert("Settings saved successfully!");
      } catch (err: any) {
        console.error("Failed to save settings:", err);
        alert("Failed to save settings: " + (err.message || "Unknown error"));
      }
    }
  };

  const searchLocation = async () => {
    if (!locationSearch) return;
    setIsSearching(true);
    try {
      const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(locationSearch)}&count=1&language=en&format=json`);
      const data = await res.json();
      if (data.results && data.results.length > 0) {
        const loc = data.results[0];
        const fullName = `${loc.name}${loc.admin1 ? ', ' + loc.admin1 : ''}, ${loc.country}`;
        setLocationName(fullName);
        setCoords({ lat: loc.latitude, lon: loc.longitude });
        setLocationSearch('');
      } else {
        alert("Location not found. Try a different city or pincode.");
      }
    } catch (e) {
      alert("Search failed. Check your internet connection.");
    } finally {
      setIsSearching(false);
    }
  };

  const Toggle = ({ active, onChange }: { active: boolean, onChange: () => void }) => (
    <div 
      className={`w-[44px] h-[24px] rounded-[12px] flex items-center p-[2px_3px] cursor-pointer transition-colors border shrink-0 ${active ? 'bg-theme-yellow-dark border-theme-accent justify-end' : 'bg-theme-surface border-theme-border justify-start'}`}
      onClick={onChange}
    >
      <div className={`w-[18px] h-[18px] rounded-full transition-colors ${active ? 'bg-theme-accent' : 'bg-theme-text-muted/50'}`}></div>
    </div>
  );

  const availableCurrencies = Object.keys(vm.exchangeRates || {}).sort();

  return (
    <motion.div 
      initial="hidden"
      animate="visible"
      variants={{
        hidden: { opacity: 0 },
        visible: { opacity: 1, transition: { staggerChildren: 0.1, delayChildren: 0.1 } }
      }}
      className="w-full flex flex-col font-sans text-theme-text pb-24 gap-3"
    >
      <form onSubmit={handleSettingsSubmit} className="flex flex-col gap-3">
        
        {/* Currency Preference */}
        <motion.div 
          variants={{ hidden: { opacity: 0, y: 30, scale: 0.95 }, visible: { opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 300, damping: 24 } } }} 
          whileHover={{ scale: 1.01, y: -2 }}
          className="card mb-0"
        >
          <div className="card-title">Currency Preference</div>
          <div className="mb-0">
            <select 
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="dark-input"
            >
              {availableCurrencies.map(c => (
                <option key={c} value={c}>
                  {c} ({getCurrencySymbol(c)})
                </option>
              ))}
            </select>
          </div>
        </motion.div>

        {/* System Settings */}
        <motion.div 
          variants={{ hidden: { opacity: 0, y: 30, scale: 0.95 }, visible: { opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 300, damping: 24 } } }} 
          whileHover={{ scale: 1.01, y: -2 }}
          className="card mb-0"
        >
          <div className="card-title">System Settings</div>
          <div className="mb-0">
            <label className="text-theme-text-muted text-[11px] mb-[6px] block tracking-[0.3px]">Daily Consumption Goal (kWh)</label>
            <input 
              type="number"
              step="0.1"
              value={goalInput}
              onChange={(e) => setGoalInput(e.target.value)}
              className="dark-input"
              placeholder="e.g. 15.0"
            />
          </div>
        </motion.div>

        {/* Notifications */}
        <motion.div 
          variants={{ hidden: { opacity: 0, y: 30, scale: 0.95 }, visible: { opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 300, damping: 24 } } }} 
          whileHover={{ scale: 1.01, y: -2 }}
          className="card mb-0"
        >
          <div className="card-title">Notifications</div>
          <div className="flex justify-between items-center py-[10px]">
            <span className="text-theme-text-muted text-[13px]">Alert on High Generation</span>
            <Toggle active={alertOnHighGeneration} onChange={() => setAlertOnHighGeneration(!alertOnHighGeneration)} />
          </div>
          <div className="flex justify-between items-center py-[10px] border-t border-theme-border">
            <span className="text-theme-text-muted text-[13px]">Alert on Rain Forecast</span>
            <Toggle active={alertOnRainForecast} onChange={() => setAlertOnRainForecast(!alertOnRainForecast)} />
          </div>
          <div className="flex justify-between items-center py-[10px] border-t border-theme-border">
            <span className="text-theme-text-muted text-[13px]">Alert on Consumption Goal</span>
            <Toggle active={alertOnConsumptionGoal} onChange={() => setAlertOnConsumptionGoal(!alertOnConsumptionGoal)} />
          </div>
          <div className="flex flex-col py-[10px] border-t border-theme-border">
            <div className="flex justify-between items-center mb-1">
              <span className="text-theme-text-muted text-[13px]">Email Notifications</span>
              <Toggle active={emailNotificationsEnabled} onChange={() => setEmailNotificationsEnabled(!emailNotificationsEnabled)} />
            </div>
            <span className="text-theme-text-muted text-[11px]">Send alerts to {vm.userProfile?.email || auth.currentUser?.email || 'your email'}</span>
          </div>
        </motion.div>

        {/* Location */}
        <motion.div 
          variants={{ hidden: { opacity: 0, y: 30, scale: 0.95 }, visible: { opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 300, damping: 24 } } }} 
          whileHover={{ scale: 1.01, y: -2 }}
          className="card mb-0"
        >
          <div className="card-title">Weather Location (Pincode/Area)</div>
          <div className="text-theme-accent text-[14px] font-bold mb-[8px] flex items-center gap-2">
            <span className="text-[18px]">📍</span> {locationName}
          </div>

          <div className="flex gap-2 mt-2">
            <input
              type="text"
              value={locationSearch}
              onChange={(e) => setLocationSearch(e.target.value)}
              className="dark-input py-2 text-[13px]"
              placeholder="Enter city or pincode..."
              onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), searchLocation())}
            />
            <button
              type="button"
              onClick={searchLocation}
              disabled={isSearching}
              className="bg-theme-surface-elevated border border-theme-border text-theme-text px-4 rounded-[12px] text-[12px] font-bold hover:bg-theme-border transition-colors disabled:opacity-50"
            >
              {isSearching ? '...' : 'Search'}
            </button>
          </div>
          <p className="text-theme-text-muted text-[10px] mt-2 italic">Setting this manually prevents the app from asking for your GPS location.</p>
        </motion.div>

        <button type="submit" className="btn-primary mt-[4px]">
          Save Settings
        </button>
      </form>

      {/* Manage Account */}
      <motion.div 
        variants={{ hidden: { opacity: 0, y: 30, scale: 0.95 }, visible: { opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 300, damping: 24 } } }} 
        whileHover={{ scale: 1.01, y: -2 }}
        className="card border-theme-red-dark mt-2"
      >
        <div className="card-title text-theme-red">Manage Account</div>
        <p className="text-theme-text-muted text-[11px] mb-[12px] leading-[1.6]">Sign out of your session or permanently delete your account and all data.</p>
        
        <button
          className="btn-secondary w-full border-theme-border text-theme-text-muted mb-[8px] hover:bg-theme-surface hover:text-theme-text flex items-center justify-center gap-2"
          onClick={() => signOut(auth)}
        >
          <LogOut size={16} /> Logout
        </button>

        <button
          className="btn-secondary w-full border-theme-red/50 text-theme-red hover:bg-theme-red-dark mt-2"
          onClick={() => setShowDeleteConfirm(true)}
        >
          Delete Account
        </button>
      </motion.div>

      {showDeleteConfirm && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-theme-bg/80 backdrop-blur-sm animate-fade-in sm:rounded-3xl pointer-events-auto">
          <div className="bg-theme-surface-elevated border border-theme-border rounded-[20px] p-6 max-w-[320px] w-full shadow-2xl relative">
            <h3 className="text-[18px] font-medium text-theme-text mb-2">Delete Account?</h3>
            <p className="text-theme-text-muted text-[13px] mb-6 leading-relaxed">
              Are you sure? This will delete all your settings, logged energy data, and your user account. This cannot be undone.
            </p>
            <div className="flex gap-3 mt-4">
              <button 
                onClick={() => setShowDeleteConfirm(false)} 
                disabled={isDeleting}
                className="flex-1 bg-transparent border border-theme-border text-theme-text rounded-[12px] py-3 text-[13px] font-medium transition-colors hover:bg-theme-surface-elevated disabled:opacity-50"
              >
                Cancel
              </button>
              <button 
                onClick={async () => {
                  try {
                    setIsDeleting(true);
                    await vm.deleteUserData();
                    if (auth.currentUser) {
                      await deleteUser(auth.currentUser);
                    }
                  } catch (e: any) {
                    alert('Error deleting account: ' + e?.message);
                    setIsDeleting(false);
                    setShowDeleteConfirm(false);
                  }
                }} 
                disabled={isDeleting}
                className="flex-1 bg-theme-red border border-theme-red text-[#FCFBF4] rounded-[12px] py-3 text-[13px] font-medium transition-colors hover:opacity-80 disabled:opacity-50 flex justify-center"
              >
                {isDeleting ? <span className="animate-fade-in">...</span> : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
}
