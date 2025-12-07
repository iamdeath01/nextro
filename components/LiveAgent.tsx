import React, { useState, useEffect, useRef } from 'react';
import { Mic, PhoneOff, User, ShoppingBag, FileText, Activity } from 'lucide-react';
import { LiveAgentSession, analyzeCallTranscript } from '../services/geminiService';
import { supabaseDb } from '../services/supabaseService';
import { CallLog, Customer } from '../types';
import { toast } from './Toast';

interface LiveAgentProps {
  apiKey: string;
}

const LiveAgent: React.FC<LiveAgentProps> = ({ apiKey }) => {
  const [isActive, setIsActive] = useState(false);
  const [transcript, setTranscript] = useState("Waiting for call...");
  const [session, setSession] = useState<LiveAgentSession | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [policyText, setPolicyText] = useState('Standard Refund Policy');
  const [callStartTime, setCallStartTime] = useState<Date | null>(null);
  const transcriptEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Auto-scroll transcript
    transcriptEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [transcript]);

  useEffect(() => {
    const loadData = async () => {
      const user = await supabaseDb.refreshUserProfile();
      setPolicyText(user?.policy || 'Standard Refund Policy');
      
      const loadedCustomers = await supabaseDb.getCustomers();
      setCustomers(loadedCustomers);
    };
    loadData();

    const unsubscribe = supabaseDb.subscribe(async () => {
      const loadedCustomers = await supabaseDb.getCustomers();
      setCustomers(loadedCustomers);
    });
    return unsubscribe;
  }, []);

  const handleStartCall = async () => {
    if (!apiKey) {
      toast.error("Gemini API Key is missing. Please check your .env.local file.");
      return;
    }
    try {
      setIsActive(true);
      setCallStartTime(new Date());
      setTranscript("Connecting to RefundOps AI...");
      const newSession = new LiveAgentSession(apiKey, policyText, (text) => {
        setTranscript(text);
      });
      setSession(newSession);
      toast.success("Call session started");
    } catch (e) {
      console.error(e);
      toast.error("Failed to start voice session. Please check your browser console for details.");
      setIsActive(false);
      setCallStartTime(null);
    }
  };

  const handleEndCall = async () => {
    if (session) {
      await session.stop();
      const finalTranscript = session.getTranscript();
      const endTime = new Date();
      const durationSeconds = callStartTime 
        ? Math.floor((endTime.getTime() - callStartTime.getTime()) / 1000)
        : 0;
      
      setIsActive(false);
      setSession(null);
      setCallStartTime(null);
      setAnalyzing(true);

      // Post-call processing
      try {
        const analysis = await analyzeCallTranscript(apiKey, finalTranscript);
        
        const newLog: CallLog = {
            id: `call-${Date.now()}`,
            timestamp: new Date().toISOString(),
            durationSeconds: durationSeconds,
            transcript: finalTranscript,
            analysis: analysis,
            status: 'completed'
        };
        
        // Async add
        await supabaseDb.addCallLog(newLog);
        toast.success(`Call Analysis Complete & Saved to Dashboard (Duration: ${Math.floor(durationSeconds / 60)}m ${durationSeconds % 60}s)`);
      } catch (err) {
        console.error("Analysis failed", err);
        toast.error("Call ended, but analysis failed. The transcript was saved.");
      } finally {
        setAnalyzing(false);
      }
    }
  };

  return (
    <div className="flex flex-col h-full bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
      {/* Header */}
      <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
        <div>
          <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <Mic className={`w-5 h-5 ${isActive ? 'text-red-500 animate-pulse' : 'text-slate-400'}`} />
            Live Voice Agent
          </h2>
          <p className="text-sm text-slate-500 mt-1">WebRTC • Gemini 2.5 Flash Native Audio • Low Latency</p>
        </div>
        <div className="flex gap-2">
            {!isActive && !analyzing && (
                <button 
                    onClick={handleStartCall}
                    className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2 rounded-full font-medium transition-colors"
                >
                    <Mic className="w-4 h-4" /> Start Call
                </button>
            )}
            {isActive && (
                <button 
                    onClick={handleEndCall}
                    className="flex items-center gap-2 bg-red-500 hover:bg-red-600 text-white px-6 py-2 rounded-full font-medium transition-colors"
                >
                    <PhoneOff className="w-4 h-4" /> End Call
                </button>
            )}
            {analyzing && (
                <div className="flex items-center gap-2 text-indigo-600 px-6 py-2 font-medium">
                    <Activity className="w-4 h-4 animate-spin" /> Analyzing...
                </div>
            )}
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Left: Context / Simulation Info */}
        <div className="w-1/3 bg-slate-50 border-r border-slate-200 p-6 overflow-y-auto">
            <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-4">Active Adapter Context</h3>
            
            <div className="mb-6">
                <div className="text-sm font-medium text-slate-700 mb-2 flex items-center gap-2">
                    <ShoppingBag className="w-4 h-4" /> Store Policies (LoRA)
                </div>
                <div className="text-xs text-slate-600 bg-white p-3 rounded border border-slate-200 leading-relaxed whitespace-pre-wrap">
                   {policyText}
                </div>
            </div>

            <div>
                <div className="text-sm font-medium text-slate-700 mb-2 flex items-center gap-2">
                    <User className="w-4 h-4" /> Mock Customers (Try asking for these)
                </div>
                <div className="space-y-2">
                    {customers.slice(0, 5).map(c => (
                        <div key={c.id} className="text-xs p-2 bg-white rounded border border-slate-200">
                            <span className="font-semibold">{c.name}</span> <br/>
                            ID: {c.orderId} • {c.productName}
                        </div>
                    ))}
                    {customers.length > 5 && (
                        <div className="text-xs text-slate-400 text-center italic">
                            + {customers.length - 5} more customers
                        </div>
                    )}
                </div>
            </div>
        </div>

        {/* Right: Transcript */}
        <div className="w-2/3 flex flex-col bg-white relative">
            {isActive && (
                <div className="absolute top-0 left-0 w-full h-1 bg-indigo-100 overflow-hidden">
                    <div className="h-full bg-indigo-500 w-1/3 animate-[loading_1s_ease-in-out_infinite]"></div>
                </div>
            )}
            
            <div className="flex-1 p-6 overflow-y-auto space-y-4">
                {transcript.split('\n').map((line, i) => {
                    if (!line.trim()) return null;
                    const isAI = line.startsWith('AI:');
                    return (
                        <div key={i} className={`flex ${isAI ? 'justify-start' : 'justify-end'}`}>
                            <div className={`max-w-[80%] p-3 rounded-lg text-sm ${
                                isAI 
                                ? 'bg-slate-100 text-slate-800 rounded-tl-none' 
                                : 'bg-indigo-600 text-white rounded-tr-none shadow-md'
                            }`}>
                                {line.replace(/^(AI:|Customer:)/, '').trim()}
                            </div>
                        </div>
                    );
                })}
                <div ref={transcriptEndRef} />
            </div>

            <div className="p-4 border-t border-slate-100 bg-slate-50 text-xs text-center text-slate-400">
                <FileText className="w-3 h-3 inline mr-1" />
                Transcript is generated in real-time. Analysis occurs after call termination.
            </div>
        </div>
      </div>
    </div>
  );
};

export default LiveAgent;