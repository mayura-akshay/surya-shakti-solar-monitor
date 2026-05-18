import React, { useState, useEffect } from 'react';
import { Info } from 'lucide-react';
import { useSolarViewModel } from '../hooks/useSolarViewModel';
import { motion, AnimatePresence } from 'motion/react';

export default function InputForm({ vm }: { vm: ReturnType<typeof useSolarViewModel> }) {
  const today = vm.getTodayLog();
  const [genInput, setGenInput] = useState(parseFloat(today.generationKwh.toString()) || 0);
  const [consInput, setConsInput] = useState(parseFloat(today.consumptionKwh.toString()) || 0);
  const [notesInput, setNotesInput] = useState(today.notes || '');
  const [showSaved, setShowSaved] = useState(false);
  const [saveTimeout, setSaveTimeout] = useState<NodeJS.Timeout | null>(null);

  useEffect(() => {
    setGenInput(parseFloat(today.generationKwh.toString()) || 0);
    setConsInput(parseFloat(today.consumptionKwh.toString()) || 0);
    setNotesInput(today.notes || '');
  }, [today.generationKwh, today.consumptionKwh, today.notes]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      console.log("Submitting log...");
      await vm.addManualLog(genInput, consInput, notesInput);

      console.log("Log saved successfully");
      setShowSaved(false);
      if (saveTimeout) clearTimeout(saveTimeout);

      setTimeout(() => {
        setShowSaved(true);
        const timeout = setTimeout(() => setShowSaved(false), 3500);
        setSaveTimeout(timeout);
      }, 10);
    } catch (err: any) {
      console.error("Failed to save log:", err);
      alert("Failed to save entry: " + (err.message || "Unknown error"));
    }
  };

  const net = (genInput - consInput).toFixed(1);

  return (
    <motion.div 
      initial="hidden"
      animate="visible"
      variants={{
        hidden: { opacity: 0 },
        visible: { opacity: 1, transition: { staggerChildren: 0.1, delayChildren: 0.1 } }
      }}
      className="w-full flex-1 flex flex-col pb-24"
    >
      
      <form onSubmit={handleSubmit} className="flex flex-col gap-[12px] w-full">
        {/* Solar Slider */}
        <motion.div 
          variants={{ hidden: { opacity: 0, y: 30, scale: 0.95 }, visible: { opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 300, damping: 24 } } }}
          whileHover={{ scale: 1.01, y: -2 }}
          className="card relative overflow-hidden"
        >
          {vm.userProfile?.solarAppConnected && (
            <div className="absolute top-2 right-3 px-2 py-1 bg-theme-success/10 text-theme-success text-[10px] font-bold rounded-full border border-theme-success/20">
              ENPHASE SYNCED
            </div>
          )}
          <div className="card-title flex items-center gap-2">
            Solar Generated (kWh)
            <div className="relative group cursor-help z-20">
              <Info size={14} className="text-theme-text-muted hover:text-theme-text transition-colors" />
              <div className="absolute left-1/2 -translate-x-1/2 bottom-[calc(100%+8px)] w-[200px] bg-theme-surface-elevated/95 backdrop-blur-sm border border-theme-border p-2 rounded-lg text-xs text-theme-text-muted shadow-[0_10px_30px_rgba(0,0,0,0.2)] opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-300 z-10 pointer-events-none text-center transform group-hover:-translate-y-1">
                Total energy produced by your solar panels today. A typical 5kW setup generates 15-20 kWh on a sunny day.
              </div>
            </div>
          </div>
          <div className="text-theme-accent text-[32px] font-medium text-center py-2 font-mono tracking-tighter">
            {genInput.toFixed(1)}
          </div>
          <div className="my-2 relative px-2">
            <input 
              type="range" min="0" max="15" step="0.1" 
              value={genInput} 
              onChange={(e) => setGenInput(parseFloat(e.target.value))} 
              disabled={vm.userProfile?.solarAppConnected}
              className={`w-full h-1.5 bg-theme-border rounded-full appearance-none outline-none ${vm.userProfile?.solarAppConnected ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer [&::-webkit-slider-thumb]:hover:scale-110'} [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-6 [&::-webkit-slider-thumb]:h-6 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-theme-accent [&::-webkit-slider-thumb]:shadow-[0_0_10px_rgba(255,215,0,0.5)] [&::-webkit-slider-thumb]:transition-transform`}
            />
          </div>
          <div className="flex justify-between text-theme-text-tertiary text-[10px] font-mono mt-2 px-1">
            <span>0 kWh</span><span>15 kWh</span>
          </div>
        </motion.div>

        {/* Consumed Slider */}
        <motion.div 
          variants={{ hidden: { opacity: 0, y: 30, scale: 0.95 }, visible: { opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 300, damping: 24 } } }}
          whileHover={{ scale: 1.01, y: -2 }}
          className="card relative overflow-hidden"
        >
          {vm.userProfile?.bescomConnected && (
            <div className="absolute top-2 right-3 px-2 py-1 bg-blue-500/10 text-blue-400 text-[10px] font-bold rounded-full border border-blue-500/20">
              BESCOM SYNCED
            </div>
          )}
          <div className="card-title flex items-center gap-2">
            Home Consumed (kWh)
            <div className="relative group cursor-help z-20">
              <Info size={14} className="text-theme-text-muted hover:text-theme-text transition-colors" />
              <div className="absolute left-1/2 -translate-x-1/2 bottom-[calc(100%+8px)] w-[200px] bg-theme-surface-elevated/95 backdrop-blur-sm border border-theme-border p-2 rounded-lg text-xs text-theme-text-muted shadow-[0_10px_30px_rgba(0,0,0,0.2)] opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-300 z-10 pointer-events-none text-center transform group-hover:-translate-y-1">
                Total energy your house used today. An average home consumes 10-30 kWh daily depending on appliances.
              </div>
            </div>
          </div>
          <div className="text-theme-blue text-[32px] font-medium text-center py-2 font-mono tracking-tighter">
            {consInput.toFixed(1)}
          </div>
          <div className="my-2 relative px-2">
            <input 
              type="range" min="0" max="20" step="0.1" 
              value={consInput} 
              onChange={(e) => setConsInput(parseFloat(e.target.value))} 
              disabled={vm.userProfile?.bescomConnected}
              className={`w-full h-1.5 bg-theme-border rounded-full appearance-none outline-none ${vm.userProfile?.bescomConnected ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer [&::-webkit-slider-thumb]:hover:scale-110'} [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-6 [&::-webkit-slider-thumb]:h-6 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-theme-blue [&::-webkit-slider-thumb]:shadow-[0_0_10px_rgba(59,130,246,0.5)] [&::-webkit-slider-thumb]:transition-transform`}
            />
          </div>
          <div className="flex justify-between text-theme-text-tertiary text-[10px] font-mono mt-2 px-1">
            <span>0 kWh</span><span>20 kWh</span>
          </div>
          {vm.userProfile?.bescomConnected && (
            <div className="mt-3 text-center text-[11px] text-theme-text-muted">
              Tariff: {vm.userProfile.currency === 'INR' ? '₹' : '$'}{vm.userProfile.energyTariff}/kWh (Live from BESCOM)
            </div>
          )}
        </motion.div>

        {/* Notes Input */}
        <motion.div 
          variants={{ hidden: { opacity: 0, y: 30, scale: 0.95 }, visible: { opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 300, damping: 24 } } }}
          whileHover={{ scale: 1.01, y: -2 }}
          className="card"
        >
          <div className="card-title">Daily Notes (Optional)</div>
          <textarea
            value={notesInput}
            onChange={(e) => setNotesInput(e.target.value)}
            placeholder="e.g., Cleaned panels today, really cloudy morning..."
            className="w-full mt-2 bg-theme-bg border border-theme-border rounded-[12px] p-3 text-[16px] sm:text-[13px] text-theme-text focus:outline-none focus:border-theme-accent resize-none placeholder:text-theme-text-muted/50"
            rows={2}
          ></textarea>
        </motion.div>

        <AnimatePresence>
          {showSaved && (
            <motion.div 
              initial={{ opacity: 0, height: 0, marginBottom: 0 }}
              animate={{ opacity: 1, height: 'auto', marginBottom: 8 }}
              exit={{ opacity: 0, height: 0, marginBottom: 0 }}
              className="text-center text-theme-success text-[13px] p-[12px] bg-theme-green-dark border border-[#166534] rounded-[12px] font-medium flex items-center justify-center gap-2 overflow-hidden"
            >
              <div className="w-5 h-5 rounded-full bg-theme-success/20 flex items-center justify-center">
                <div className="w-2 h-2 rounded-full bg-theme-success animate-pulse"></div>
              </div>
              <span>Entry saved successfully! Net total: <strong className="font-mono">{parseFloat(net) > 0 ? `+${net}` : net}</strong> kWh</span>
            </motion.div>
          )}
        </AnimatePresence>

        <motion.button 
          variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } }}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          type="submit" 
          className={`mt-2 py-4 px-6 rounded-[14px] font-bold uppercase tracking-widest text-[14px] transition-all duration-300 ${
            showSaved 
              ? 'bg-theme-success text-theme-accent-text shadow-[0_0_20px_rgba(74,222,128,0.3)]' 
              : 'bg-gradient-to-r from-theme-accent to-[#FDE68A] text-[#2d1b00] shadow-[0_0_20px_rgba(255,215,0,0.2)] hover:shadow-[0_0_30px_rgba(255,215,0,0.4)]'
          }`}
        >
          {showSaved ? '✓ Saved!' : 'Save Energy Log'}
        </motion.button>
      </form>
    </motion.div>
  );
}
