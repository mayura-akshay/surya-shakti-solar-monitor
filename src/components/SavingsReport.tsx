import React, { useState } from 'react';
import { useSolarViewModel } from '../hooks/useSolarViewModel';
import { AreaChart, Area, BarChart, Bar, Legend, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { format, parseISO, isAfter, isBefore, startOfDay, endOfDay, subDays } from 'date-fns';
import { Download, Loader2, RefreshCw } from 'lucide-react';
import { auth } from '../lib/firebase';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { motion, AnimatePresence } from 'motion/react';

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-theme-bg border border-theme-border p-3 rounded-xl shadow-lg min-w-[140px]">
        <p className="text-theme-text font-medium text-[13px] mb-2">{label}</p>
        <div className="flex flex-col gap-2">
          {payload.map((entry: any, index: number) => (
            <div key={index} className="flex items-center justify-between gap-4 text-[12px]">
              <span className="flex items-center gap-1.5 text-theme-text-muted">
                <div className="w-2 h-2 rounded-full shadow-sm" style={{ backgroundColor: entry.color }} />
                {entry.name}
              </span>
              <span className="font-semibold" style={{ color: entry.color }}>{Number(entry.value).toFixed(1)} kWh</span>
            </div>
          ))}
        </div>
      </div>
    );
  }
  return null;
};

export default function SavingsReport({ vm }: { vm: ReturnType<typeof useSolarViewModel> }) {
  const report = vm.getSavingsReport();

  // Prepare 30-day logs
  const thirtyDaysAgo = subDays(new Date(), 30);
  const recentLogs = vm.logs.filter(
    (log) => isAfter(parseISO(log.date), thirtyDaysAgo) || log.date === format(new Date(), 'yyyy-MM-dd')
  );

  // Prepare chart data
  const chartData = recentLogs.map(log => ({
    date: format(parseISO(log.date), 'MMM dd'),
    Generation: log.generationKwh,
    Consumption: log.consumptionKwh,
  }));

  // Prepare 7-day logs
  const sevenDaysAgo = subDays(new Date(), 7);
  const recent7Logs = vm.logs.filter(
    (log) => isAfter(parseISO(log.date), sevenDaysAgo) || log.date === format(new Date(), 'yyyy-MM-dd')
  );

  const chartData7 = recent7Logs.map(log => ({
    date: format(parseISO(log.date), 'eee'), // Day of week
    Generation: log.generationKwh,
    Consumption: log.consumptionKwh,
  }));

  // Export state
  const [exportRange, setExportRange] = useState<'7days' | '30days' | 'all' | 'custom'>('30days');
  const [exportStartDate, setExportStartDate] = useState(format(thirtyDaysAgo, 'yyyy-MM-dd'));
  const [exportEndDate, setExportEndDate] = useState(format(new Date(), 'yyyy-MM-dd'));

  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [exportType, setExportType] = useState<'csv' | 'pdf' | 'mail' | null>(null);
  
  const [isSendingMail, setIsSendingMail] = useState(false);
  const [mailStatus, setMailStatus] = useState<string | null>(null);

  const confirmExport = (type: 'csv' | 'pdf' | 'mail') => {
    setExportType(type);
    setShowConfirmDialog(true);
  };

  const processExport = () => {
    if (exportType === 'csv') handleExportCSV();
    if (exportType === 'pdf') handleExportPDF();
    if (exportType === 'mail') handleExportMail();
    setShowConfirmDialog(false);
    setExportType(null);
  };

  const cancelExport = () => {
    setShowConfirmDialog(false);
    setExportType(null);
  };

  const handleExportCSV = () => {
    let logsToExport = vm.logs;

    if (exportRange !== 'all') {
      const start = startOfDay(parseISO(exportStartDate));
      const end = endOfDay(parseISO(exportEndDate));
      
      logsToExport = vm.logs.filter(log => {
        const logDate = parseISO(log.date);
        return !isBefore(logDate, start) && !isAfter(logDate, end);
      });
    }

    const headers = ['Date', 'Generation (kWh)', 'Consumption (kWh)', 'Weather'];
    const csvContent = logsToExport.map(log => 
      `${log.date},${log.generationKwh},${log.consumptionKwh},${log.weatherStr || 'N/A'}`
    );
    
    const csvString = [headers.join(','), ...csvContent].join('\n');
    const base64 = btoa(unescape(encodeURIComponent(csvString)));
    const url = `data:text/csv;base64,${base64}`;
    
    const link = document.createElement('a');
    link.href = url;
    const filename = exportRange === 'all' ? 'energy_report_all.csv' : `energy_report_${exportStartDate}_to_${exportEndDate}.csv`;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    
    document.body.removeChild(link);
  };

  const handleExportPDF = () => {
    let logsToExport = vm.logs;

    if (exportRange !== 'all') {
      const start = startOfDay(parseISO(exportStartDate));
      const end = endOfDay(parseISO(exportEndDate));
      
      logsToExport = vm.logs.filter(log => {
        const logDate = parseISO(log.date);
        return !isBefore(logDate, start) && !isAfter(logDate, end);
      });
    }

    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.text('Solar Energy Savings Report', 14, 22);

    doc.setFontSize(11);
    doc.setTextColor(100);
    const dateRangeStr = exportRange === 'all' 
      ? 'Date Range: All Historical Data'
      : `Date Range: ${exportStartDate} to ${exportEndDate}`;
    doc.text(dateRangeStr, 14, 32);

    // Calculate totals for the export range
    let rangeGen = 0;
    let rangeCons = 0;
    let rangeExported = 0;
    logsToExport.forEach(l => {
      rangeGen += l.generationKwh;
      rangeCons += l.consumptionKwh;
      if (l.generationKwh > l.consumptionKwh) {
        rangeExported += (l.generationKwh - l.consumptionKwh);
      }
    });

    const netDifference = Math.max(0, rangeCons - rangeGen);

    doc.setFontSize(12);
    doc.setTextColor(20);
    doc.text('Summary Metrics', 14, 45);
    
    doc.setFontSize(10);
    doc.setTextColor(60);
    doc.text(`Total Generation: ${rangeGen.toFixed(1)} kWh`, 14, 53);
    doc.text(`Total Consumption: ${rangeCons.toFixed(1)} kWh`, 14, 59);
    doc.text(`Energy Exported to Grid: ${rangeExported.toFixed(1)} kWh`, 14, 65);
    doc.text(`Net Energy from Grid: ${netDifference.toFixed(1)} kWh`, 14, 71);
    doc.text(`Estimated CO2 Saved: ${(rangeGen * 0.5).toFixed(1)} kg`, 14, 77);

    const tableColumn = ["Date", "Generation (kWh)", "Consumption (kWh)", "Condition"];
    const tableRows = logsToExport.map(log => [
      log.date, 
      log.generationKwh.toFixed(1), 
      log.consumptionKwh.toFixed(1),
      log.weatherStr || 'N/A'
    ]);

    autoTable(doc, {
      head: [tableColumn],
      body: tableRows,
      startY: 85,
      styles: { fontSize: 10, cellPadding: 3 },
      headStyles: { fillColor: [234, 179, 8] },
    });

    const filename = exportRange === 'all' ? 'energy_report_all.pdf' : `energy_report_${exportStartDate}_to_${exportEndDate}.pdf`;
    const pdfDataUri = doc.output('datauristring');

    const link = document.createElement('a');
    link.href = pdfDataUri;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportMail = async () => {
    let logsToExport = vm.logs;

    if (exportRange !== 'all') {
      const start = startOfDay(parseISO(exportStartDate));
      const end = endOfDay(parseISO(exportEndDate));

      logsToExport = vm.logs.filter(log => {
        const logDate = parseISO(log.date);
        return logDate >= start && logDate <= end;
      });
    }

    let rangeGen = 0;
    let rangeCons = 0;
    let rangeExported = 0;
    logsToExport.forEach(l => {
      rangeGen += l.generationKwh;
      rangeCons += l.consumptionKwh;
      if (l.generationKwh > l.consumptionKwh) {
        rangeExported += (l.generationKwh - l.consumptionKwh);
      }
    });

    const dateRangeStr = exportRange === 'all' 
      ? 'All Time'
      : `${exportStartDate} to ${exportEndDate}`;

    let body = `Energy Savings Report\n\nDate Range: ${dateRangeStr}\n\n`;
    body += `Total Generation: ${rangeGen.toFixed(1)} kWh\n`;
    body += `Total Consumption: ${rangeCons.toFixed(1)} kWh\n`;
    body += `Total Exported: ${rangeExported.toFixed(1)} kWh\n\n`;
    body += `Generated for you by AI Studio.\n`;

    const subject = `Energy Report: ${dateRangeStr}`;
    const userEmail = vm.userProfile?.email || auth.currentUser?.email || '';
    
    if (!userEmail) {
      setMailStatus('Please check if you are logged in with an email.');
      return;
    }

    setIsSendingMail(true);
    setMailStatus(null);
    try {
      const response = await fetch('/api/send-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          toEmail: userEmail,
          subject,
          body
        })
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to send');
      }
      setMailStatus('Report sent successfully!');
    } catch (err: any) {
      setMailStatus(`Error sending email: ${err.message}`);
    } finally {
      setIsSendingMail(false);
    }
  };

  return (
    <motion.div 
      initial="hidden"
      animate="visible"
      variants={{
        hidden: { opacity: 0 },
        visible: { opacity: 1, transition: { staggerChildren: 0.1, delayChildren: 0.1 } }
      }}
      className="w-full flex flex-col font-sans text-theme-text pb-24"
    >
      
      {/* Stats Row */}
      <motion.div variants={{ hidden: { opacity: 0, y: 30, scale: 0.95 }, visible: { opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 300, damping: 24 } } }} className="stat-row">
        <div className="stat-card">
          <div className="stat-label">💰 Total Saved</div>
          <div className="stat-value text-theme-success">{report.currencySymbol}{report.totalSavings.toFixed(2)}</div>
          <div className="mt-[5px] text-[10px] text-theme-text-muted">vs grid-only</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">⚡ Solar Used</div>
          <div className="stat-value">{report.totalGeneration.toFixed(1)}<span className="stat-unit"> kWh</span></div>
          <div className="mt-[5px] text-[10px] text-theme-text-muted">total</div>
        </div>
      </motion.div>

      <motion.div variants={{ hidden: { opacity: 0, y: 30, scale: 0.95 }, visible: { opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 300, damping: 24 } } }} className="stat-row">
        <div className="stat-card">
          <div className="stat-label">📤 Exported</div>
          <div className="stat-value text-theme-accent">{report.exportedEnergy.toFixed(1)}<span className="stat-unit"> kWh</span></div>
          <div className="mt-[5px]"><span className="badge bg-theme-green-dark border-theme-green-dark text-theme-success">Over-gen</span></div>
        </div>
        <div className="stat-card">
          <div className="stat-label">🌿 CO₂ Saved</div>
          <div className="stat-value text-theme-success">{(report.totalGeneration * 0.5).toFixed(1)}<span className="stat-unit"> kg</span></div>
          <div className="mt-[5px] text-[10px] text-theme-text-muted">≈ {Math.round(report.totalGeneration * 0.5 / 20)} trees/year</div>
        </div>
      </motion.div>

      <motion.div 
        variants={{ hidden: { opacity: 0, y: 30, scale: 0.95 }, visible: { opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 300, damping: 24 } } }} 
        whileHover={{ scale: 1.01, y: -2 }}
        className="card"
      >
        <div className="card-title">Recent Logs</div>
        <div className="flex flex-col">
          {recentLogs.slice(0, 5).map((log, i) => {
            const net = (log.generationKwh - log.consumptionKwh).toFixed(1);
            const pos = parseFloat(net) >= 0;
            return (
              <div key={i} className="flex items-center gap-[12px] py-[12px] border-b border-[#1a1a24] last:border-b-0">
                <div className={`w-[9px] h-[9px] rounded-full shrink-0 ${pos ? 'bg-theme-accent' : 'bg-theme-red'}`}></div>
                <div className="flex-1">
                  <div className="text-theme-text-muted text-[10px] font-mono mb-[2px]">{format(parseISO(log.date), 'dd MMM HH:mm')}</div>
                  <div className="text-theme-text-muted text-[12px]">⚡ {log.generationKwh.toFixed(1)} kWh &nbsp; 🏠 {log.consumptionKwh.toFixed(1)} kWh</div>
                </div>
                <div className={`text-[13px] font-semibold font-mono ${pos ? 'text-theme-success' : 'text-theme-red'}`}>
                  {pos ? '+' : ''}{net}
                </div>
              </div>
            );
          })}
        </div>
      </motion.div>

      <motion.div 
        variants={{ hidden: { opacity: 0, y: 30, scale: 0.95 }, visible: { opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 300, damping: 24 } } }} 
        whileHover={{ scale: 1.01, y: -2 }}
        className="card"
      >
        <div className="card-title flex justify-between items-center">
          <span>AI Insights</span>
          <button
            onClick={() => vm.generateAiInsights()}
            disabled={vm.aiInsights.loading}
            className="p-1.5 rounded-full hover:bg-theme-bg transition-colors disabled:opacity-50"
          >
            <RefreshCw size={14} className={`${vm.aiInsights.loading ? 'animate-spin' : ''} text-theme-accent`} />
          </button>
        </div>
        
        {vm.aiInsights.tips.length > 0 ? (
          <div className="animate-fade-in flex flex-col gap-[10px]">
            {vm.aiInsights.tips.map((tip, idx) => (
              <div key={idx} className="tip-card mb-0">
                <div className="flex items-center gap-2 mb-[7px]">
                  <span className="text-[15px]">🤖</span>
                  <span className="text-theme-success text-[12px] font-medium">Tip {idx + 1}</span>
                </div>
                <div className="text-theme-text-muted text-[12px] leading-[1.65]">{tip}</div>
              </div>
            ))}
            
            {vm.aiInsights.projection && (
              <div className="tip-card mt-0 border-theme-accent bg-theme-yellow-dark border-opacity-30">
                <div className="flex items-center gap-2 mb-[12px]">
                  <span className="text-[15px]">📈</span>
                  <span className="text-theme-accent text-[12px] font-medium">Projection</span>
                </div>
                <div className="text-theme-text text-[12px] leading-[1.65] mb-[12px]">
                  {vm.aiInsights.projection}
                </div>
                
                {(vm.aiInsights.nextMonthSavings !== null || vm.aiInsights.nextYearSavings !== null) && (
                  <div className="grid grid-cols-2 gap-[10px] mt-[10px]">
                    {vm.aiInsights.nextMonthSavings !== null && (
                      <div className="bg-theme-surface-elevated border border-theme-border rounded-[10px] p-[10px]">
                        <div className="text-theme-text-muted text-[10px] uppercase tracking-wider mb-[4px]">Next Month</div>
                        <div className="text-theme-success font-mono font-semibold text-[14px]">{report.currencySymbol}{vm.aiInsights.nextMonthSavings.toLocaleString()}</div>
                      </div>
                    )}
                    {vm.aiInsights.nextYearSavings !== null && (
                      <div className="bg-theme-surface-elevated border border-theme-border rounded-[10px] p-[10px]">
                        <div className="text-theme-text-muted text-[10px] uppercase tracking-wider mb-[4px]">Next Year</div>
                        <div className="text-theme-success font-mono font-semibold text-[14px]">{report.currencySymbol}{vm.aiInsights.nextYearSavings.toLocaleString()}</div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
            
            <button
              onClick={() => vm.generateAiInsights()}
              disabled={vm.aiInsights.loading}
              className="btn-secondary mt-[12px] flex items-center justify-center gap-2"
            >
              {vm.aiInsights.loading ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Analyzing...
                </>
              ) : (
                'Refresh Insights ↗'
              )}
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
             <div className="text-theme-text-muted text-[12px] leading-[1.65]">
               Get personalized insights based on your recent 30-day energy trends, consumption patterns, and <strong>{vm.currentWeather}</strong> weather conditions.
             </div>
             <button
               onClick={() => vm.generateAiInsights()}
               disabled={vm.aiInsights.loading}
               className="btn-secondary mt-1 flex items-center justify-center gap-2"
             >
               {vm.aiInsights.loading ? (
                 <>
                   <Loader2 size={16} className="animate-spin" />
                   Analyzing...
                 </>
               ) : (
                 'Refresh Insights ↗'
               )}
             </button>
          </div>
        )}
      </motion.div>

      {/* 30-Day Area Chart */}
      <motion.div 
        variants={{ hidden: { opacity: 0, y: 30, scale: 0.95 }, visible: { opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 300, damping: 24 } } }} 
        whileHover={{ scale: 1.01, y: -2 }}
        className="card"
      >
        <div className="card-title">30-Day Activity</div>
        <div className="h-[140px] pt-[10px]">
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorGen" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--color-theme-accent)" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="var(--color-theme-accent)" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorCons" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#222" opacity={0.5} />
                <XAxis dataKey="date" stroke="#888" fontSize={10} tickLine={false} axisLine={false} minTickGap={20} />
                <YAxis stroke="#888" fontSize={10} tickLine={false} axisLine={false} tickFormatter={(val) => `${val}`} />
                <Tooltip content={<CustomTooltip />} cursor={{ stroke: '#333', strokeWidth: 1, strokeDasharray: '4 4' }} />
                <Area type="monotone" dataKey="Generation" stroke="var(--color-theme-accent)" fillOpacity={1} fill="url(#colorGen)" strokeWidth={3} activeDot={{ r: 4, strokeWidth: 0 }} />
                <Area type="monotone" dataKey="Consumption" stroke="#3b82f6" fillOpacity={1} fill="url(#colorCons)" strokeWidth={3} activeDot={{ r: 4, strokeWidth: 0 }} />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
             <div className="flex items-center justify-center h-full text-[#888] text-xs">No 30-day data available</div>
          )}
        </div>
        <div className="flex gap-[14px] mt-[10px]">
          <div className="flex items-center gap-[6px] text-[11px] text-theme-text-muted"><div className="w-[8px] h-[8px] rounded-full shadow-[0_0_8px_var(--color-theme-accent)] bg-theme-accent"></div>Solar</div>
          <div className="flex items-center gap-[6px] text-[11px] text-theme-text-muted"><div className="w-[8px] h-[8px] rounded-full shadow-[0_0_8px_#3b82f6] bg-[#3b82f6]"></div>Grid</div>
        </div>
      </motion.div>

      {/* 7-Day Chart */}
      <motion.div 
        variants={{ hidden: { opacity: 0, y: 30, scale: 0.95 }, visible: { opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 300, damping: 24 } } }} 
        whileHover={{ scale: 1.01, y: -2 }}
        className="card"
      >
        <div className="card-title flex justify-between items-center">
          <span>7-Day History</span>
        </div>
        <div className="h-[140px] pt-[10px]">
          {chartData7.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData7} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="barColorGen" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--color-theme-accent)" stopOpacity={1}/>
                    <stop offset="100%" stopColor="var(--color-theme-accent)" stopOpacity={0.6}/>
                  </linearGradient>
                  <linearGradient id="barColorCons" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3b82f6" stopOpacity={1}/>
                    <stop offset="100%" stopColor="#3b82f6" stopOpacity={0.6}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#222" opacity={0.5} />
                <XAxis dataKey="date" stroke="#888" fontSize={10} tickLine={false} axisLine={false} />
                <YAxis stroke="#888" fontSize={10} tickLine={false} axisLine={false} />
                <Tooltip cursor={{ fill: 'rgba(255,255,255,0.05)' }} content={<CustomTooltip />} />
                <Bar dataKey="Generation" fill="url(#barColorGen)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Consumption" fill="url(#barColorCons)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
             <div className="flex items-center justify-center h-full text-[#888] text-xs">No data</div>
          )}
        </div>
        <div className="flex gap-[14px] mt-[10px]">
          <div className="flex items-center gap-[6px] text-[11px] text-theme-text-muted"><div className="w-[8px] h-[8px] rounded-full shadow-[0_0_8px_var(--color-theme-accent)] bg-theme-accent"></div>Solar</div>
          <div className="flex items-center gap-[6px] text-[11px] text-theme-text-muted"><div className="w-[8px] h-[8px] rounded-full shadow-[0_0_8px_#3b82f6] bg-[#3b82f6]"></div>Grid</div>
        </div>
      </motion.div>

      {/* Export Section */}
      <motion.div 
        variants={{ hidden: { opacity: 0, y: 30, scale: 0.95 }, visible: { opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 300, damping: 24 } } }} 
        whileHover={{ scale: 1.01, y: -2 }}
        className="card"
      >
        <div className="card-title mb-4">Export Data</div>
        
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <label className="text-[12px] text-theme-text-muted">Date Range</label>
            <div className="relative">
              <select 
                value={exportRange}
                onChange={(e) => {
                  const val = e.target.value as any;
                  setExportRange(val);
                  if (val === '7days') {
                    setExportStartDate(format(subDays(new Date(), 7), 'yyyy-MM-dd'));
                    setExportEndDate(format(new Date(), 'yyyy-MM-dd'));
                  } else if (val === '30days') {
                    setExportStartDate(format(subDays(new Date(), 30), 'yyyy-MM-dd'));
                    setExportEndDate(format(new Date(), 'yyyy-MM-dd'));
                  }
                }}
                className="w-full bg-theme-bg border border-theme-border rounded-[10px] text-theme-text text-[16px] sm:text-[13px] px-3 py-2.5 outline-none focus:border-theme-accent appearance-none shadow-sm"
              >
                <option value="7days">Last 7 Days</option>
                <option value="30days">Last 30 Days</option>
                <option value="all">All Time</option>
                <option value="custom">Custom Range...</option>
              </select>
              <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-theme-text-muted">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>
              </div>
            </div>
          </div>

          {exportRange === 'custom' && (
            <div className="flex gap-3 animate-fade-in">
              <div className="flex-1 flex flex-col">
                <label className="text-[10px] text-theme-text-muted mb-1 uppercase tracking-wider">Start</label>
                <input 
                  type="date" 
                  value={exportStartDate}
                  onChange={(e) => setExportStartDate(e.target.value)}
                  className="bg-theme-bg border border-theme-border rounded-[8px] text-theme-text text-[12px] px-3 py-2 focus:outline-none focus:border-theme-accent w-full"
                />
              </div>
              <div className="flex-1 flex flex-col">
                <label className="text-[10px] text-theme-text-muted mb-1 uppercase tracking-wider">End</label>
                <input 
                  type="date" 
                  value={exportEndDate}
                  onChange={(e) => setExportEndDate(e.target.value)}
                  className="bg-theme-bg border border-theme-border rounded-[8px] text-theme-text text-[12px] px-3 py-2 focus:outline-none focus:border-theme-accent w-full"
                />
              </div>
            </div>
          )}

          <div className="flex flex-col gap-2">
            <label className="text-[12px] text-theme-text-muted">Format</label>
            <div className="flex gap-2 w-full">
              <button onClick={() => confirmExport('csv')} className="flex-1 bg-theme-surface-elevated text-theme-text border border-theme-border hover:border-theme-accent hover:text-theme-accent transition-colors rounded-[10px] py-2.5 text-[13px] font-medium text-center shadow-sm">CSV</button>
              <button onClick={() => confirmExport('pdf')} className="flex-1 bg-theme-surface-elevated text-theme-text border border-theme-border hover:border-theme-accent hover:text-theme-accent transition-colors rounded-[10px] py-2.5 text-[13px] font-medium text-center shadow-sm">PDF</button>
              <button onClick={() => confirmExport('mail')} disabled={isSendingMail} className="flex-1 bg-theme-surface-elevated text-theme-text border border-theme-border hover:border-theme-accent hover:text-theme-accent transition-colors rounded-[10px] py-2.5 text-[13px] font-medium text-center shadow-sm whitespace-nowrap px-1 disabled:opacity-50">
                {isSendingMail ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : 'Mail'}
              </button>
            </div>
            {mailStatus && (
              <div className={`text-[12px] p-2 mt-2 rounded-[8px] ${mailStatus.includes('success') ? 'bg-theme-success/10 text-theme-success' : 'bg-theme-red/10 text-theme-red'}`}>
                {mailStatus}
              </div>
            )}
          </div>
        </div>
      </motion.div>

      <AnimatePresence>
        {showConfirmDialog && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-theme-bg/80 backdrop-blur-sm sm:rounded-3xl pointer-events-auto"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="bg-theme-surface border border-theme-border rounded-[20px] p-6 max-w-sm w-full shadow-2xl relative"
            >
            <h3 className="text-[18px] font-medium text-theme-text mb-2">Confirm Export</h3>
            <div className="text-theme-text-muted text-[13px] mb-4">
              You are about to export data in <span className="font-bold text-theme-text">{exportType?.toUpperCase()}</span> format.
            </div>
            <div className="bg-theme-bg p-3 rounded-xl border border-theme-border mb-6">
              <div className="flex justify-between mb-1">
                <span className="text-theme-text-muted text-[12px]">Date Range:</span>
                <span className="text-theme-text text-[12px]">{exportRange === 'all' ? 'All Time' : `${exportStartDate} to ${exportEndDate}`}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-theme-text-muted text-[12px]">Total Records:</span>
                <span className="text-theme-text text-[12px]">
                  {exportRange === 'all' 
                    ? vm.logs.length 
                    : vm.logs.filter(log => {
                        const start = startOfDay(parseISO(exportStartDate));
                        const end = endOfDay(parseISO(exportEndDate));
                        const logDate = parseISO(log.date);
                        return !isBefore(logDate, start) && !isAfter(logDate, end);
                      }).length
                  }
                </span>
              </div>
            </div>
            <div className="flex gap-3">
              <button 
                onClick={cancelExport} 
                className="flex-1 bg-transparent border border-theme-border text-theme-text rounded-[12px] py-3 text-[13px] font-medium transition-colors hover:bg-theme-surface-elevated"
              >
                Cancel
              </button>
              <button 
                onClick={processExport} 
                className="flex-1 bg-theme-accent text-theme-accent-text border-none rounded-[12px] py-3 text-[13px] font-medium transition-colors hover:bg-theme-accent-dark"
              >
                Confirm
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
      </AnimatePresence>

    </motion.div>
  );
}
