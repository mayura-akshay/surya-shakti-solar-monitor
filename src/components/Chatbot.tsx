import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'motion/react';
import { Send, Bot, User, Loader2 } from 'lucide-react';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  quickReplies?: string[];
}

export default function Chatbot({ vm, onNavigateToReport }: { vm: any, onNavigateToReport: () => void }) {
  const [messages, setMessages] = useState<ChatMessage[]>([{
    id: 'welcome',
    role: 'model',
    text: `Hi there! I'm your SuryaShakti AI assistant. ☀️

Here are a few ways I can help you manage your solar energy:
* **📈 Analyze Trends:** Ask me to review your recent energy flow and spot patterns.
* **💰 Estimate Savings:** I can calculate your cost savings based on your local tariff.
* **📝 Log Data:** Just tell me your generation and consumption to add a new entry.
* **💡 Get Tips:** Need advice on reducing consumption? Let's brainstorm!

What would you like to do today?`,
    quickReplies: [
      "Analyze my recent trends",
      "Calculate my estimated savings",
      "Log today's energy data",
      "Give me energy saving tips"
    ]
  }]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleSubmit = async (e?: React.FormEvent, directText?: string) => {
    if (e) e.preventDefault();
    const userMsg = directText || input.trim();

    if (!userMsg || isLoading) return;

    setInput('');
    setMessages(prev => [...prev, { id: Date.now().toString(), role: 'user', text: userMsg }]);
    setIsLoading(true);

    try {
      const apiKey = "AIzaSyA4SvYE2n6Lk54g-f3nBbrqWdzbirbQWHo";

      const { GoogleGenAI } = await import("@google/genai");
      const genAI = new GoogleGenAI(apiKey);
      const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

      const prof = vm.userProfile;
      const recentLogsStr = vm.logs.slice(0, 10).map((l: any) =>
        `Date: ${l.date}, Generated: ${l.generationKwh}kWh, Consumed: ${l.consumptionKwh}kWh, Weather: ${l.weatherStr}`
      ).join('\n') || "No logs available.";

      const systemPrompt = `
You are SuryaShakti AI, an expert solar energy assistant.
User Context:
- System Size: ${prof?.systemSizeKw || 0} kW
- Energy Tariff: ${prof?.energyTariff || 0} per kWh
- Consumption Goal: ${prof?.consumptionGoalKwh || 0} kWh
- Current Weather: ${vm.currentWeather}

Recent Energy Logs:
${recentLogsStr}

Instructions:
- Provide insights and tips to save energy.
- Use rich Markdown formatting.
- If asked to log data, ensure values for generation and consumption are provided.
- If asked to export, offer CSV or PDF.
- Always return a JSON response with 'message' and 'quickReplies'.
`;

      const result = await model.generateContent({
        contents: [
          { role: "user", parts: [{ text: systemPrompt }] },
          ...messages.map(m => ({
            role: m.role === 'user' ? 'user' : 'model',
            parts: [{ text: m.text }]
          })),
          { role: "user", parts: [{ text: userMsg }] }
        ],
        generationConfig: {
          responseMimeType: "application/json",
          // @ts-ignore
          responseSchema: {
            type: "object",
            properties: {
              message: { type: "string" },
              quickReplies: { type: "array", items: { type: "string" } },
              actionCall: {
                type: "object",
                properties: {
                  action: { type: "string" },
                  generationKwh: { type: "number" },
                  consumptionKwh: { type: "number" }
                }
              }
            },
            required: ["message"]
          }
        }
      });

      const responseText = result.response.text();
      const parsed = JSON.parse(responseText);
      const aiText = parsed.message || "I'm sorry, I couldn't figure that out.";
      const quickReplies = parsed.quickReplies || [];

      if (parsed.actionCall?.action === 'log_energy') {
        if (parsed.actionCall.generationKwh != null && parsed.actionCall.consumptionKwh != null) {
          try {
            await vm.addManualLog(parsed.actionCall.generationKwh, parsed.actionCall.consumptionKwh, "Logged via Chatbot");
          } catch (err: any) {
             console.error("Error logging manual log from chatbot:", err);
          }
        }
      } else if (parsed.actionCall?.action === 'export_csv') {
        const headers = ['Date', 'Generation (kWh)', 'Consumption (kWh)', 'Weather', 'Notes'];
        const csvContent = vm.logs.map((log: any) => 
          `${log.date},${log.generationKwh},${log.consumptionKwh},${log.weatherStr || 'N/A'},${log.notes || ''}`
        );
        const csvString = [headers.join(','), ...csvContent].join('\n');
        const base64 = btoa(unescape(encodeURIComponent(csvString)));
        const url = `data:text/csv;base64,${base64}`;

        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', 'energy_report_all.csv');
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } else if (parsed.actionCall?.action === 'export_pdf') {
        try {
          const jsPDF = (await import('jspdf')).default;
          const autoTable = (await import('jspdf-autotable')).default;
          
          const doc = new jsPDF();
          doc.setFontSize(18);
          doc.text('Solar Energy Savings Report', 14, 22);

          doc.setFontSize(11);
          doc.setTextColor(100);
          doc.text('Date Range: All Historical Data', 14, 32);

          let rangeGen = 0;
          let rangeCons = 0;
          let rangeExported = 0;
          vm.logs.forEach((l: any) => {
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
          const tableRows = vm.logs.map((log: any) => [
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

          const pdfDataUri = doc.output('datauristring');
          const link = document.createElement('a');
          link.href = pdfDataUri;
          link.setAttribute('download', 'energy_report_all.pdf');
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
        } catch (e) {
          console.error("PDF generation failed", e);
        }
      }

      setMessages(prev => [...prev, { 
        id: Date.now().toString(), 
        role: 'model', 
        text: aiText,
        quickReplies 
      }]);
    } catch (error: any) {
      console.error(error);
      setMessages(prev => [...prev, { 
        id: Date.now().toString(), 
        role: 'model', 
        text: `Sorry, I encountered an error: ${error.message}` 
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-theme-bg rounded-[24px] border border-theme-border overflow-hidden">
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map(msg => (
          <motion.div 
            key={msg.id}
            initial={{ opacity: 0, y: 30, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: "spring", bounce: 0.5, duration: 0.8 }}
            className={`flex items-start gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
          >
            <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 border ${
              msg.role === 'user' 
                ? 'bg-theme-accent/20 border-theme-accent text-theme-accent'
                : 'bg-theme-surface-elevated border-theme-border text-theme-text-muted'
            }`}>
              {msg.role === 'user' ? <User size={16} /> : <Bot size={16} />}
            </div>
            
            <div className={`p-3 rounded-[16px] max-w-[90%] text-[14px] leading-relaxed flex flex-col gap-2 ${
              msg.role === 'user'
                ? 'bg-theme-accent text-theme-accent-text rounded-tr-none'
                : 'bg-theme-surface border border-theme-border text-theme-text rounded-tl-none prose prose-sm max-w-none'
            }`}>
              {msg.role === 'model' ? (
                <Markdown remarkPlugins={[remarkGfm]}>{msg.text}</Markdown>
              ) : (
                <div className="whitespace-pre-wrap">{msg.text}</div>
              )}
              
              {msg.quickReplies && msg.quickReplies.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-3 pt-3 border-t border-theme-border/50">
                  {msg.quickReplies.map((reply, idx) => (
                    <button 
                      key={idx}
                      onClick={() => !isLoading && handleSubmit(undefined, reply)}
                      disabled={isLoading}
                      className="text-left bg-theme-surface hover:bg-theme-accent hover:text-black border border-theme-accent/30 text-theme-accent text-[12px] font-medium py-1.5 px-3 rounded-full transition-colors"
                    >
                      {reply}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        ))}
        {isLoading && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-start gap-3"
          >
            <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 bg-theme-surface-elevated border border-theme-border text-theme-text-muted">
              <Bot size={16} />
            </div>
            <div className="p-4 rounded-[16px] rounded-tl-none bg-theme-surface border border-theme-border flex items-center justify-center">
              <Loader2 className="w-5 h-5 text-theme-accent animate-spin" />
            </div>
          </motion.div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="p-3 border-t border-theme-border bg-theme-surface flex gap-2 w-full mx-auto pb-[10px]">
        <input 
          type="text" 
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleSubmit(e as any);
          }}
          placeholder="Ask me anything..."
          className="flex-1 bg-theme-bg/40 border border-theme-border rounded-[20px] px-4 py-3 text-[14px] text-theme-text focus:outline-none focus:border-theme-accent transition-colors mb-0"
          disabled={isLoading}
        />
        <button 
          onClick={handleSubmit}
          disabled={!input.trim() || isLoading}
          className="w-[46px] shrink-0 bg-theme-accent text-black rounded-full flex items-center justify-center disabled:opacity-50 transition-opacity mb-0"
        >
          <Send size={18} />
        </button>
      </div>
    </div>
  );
}
