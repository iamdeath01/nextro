import React, { useState, useEffect } from 'react';
import { LayoutDashboard, Mic2, Users, FileBarChart, Settings as SettingsIcon, LogOut, Headphones, Phone, CheckCircle } from 'lucide-react';
import Dashboard from './components/Dashboard';
import LiveAgent from './components/LiveAgent';
import Customers from './components/Customers';
import Settings from './components/Settings';
import { Onboarding } from './components/Onboarding';
import { AppView, OnboardingStep } from './types';
import { generateDailyReport } from './services/geminiService';
import { supabaseDb } from './services/supabaseService';
import { supabase } from './services/supabaseClient';
import { ToastContainer, useToast } from './components/Toast';

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<AppView>(AppView.DASHBOARD);
  const [onboardingStep, setOnboardingStep] = useState<OnboardingStep>('SIGNUP');
  const [user, setUser] = useState(supabaseDb.getUserProfileSync());
  const [loading, setLoading] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const { toasts, removeToast } = useToast();
  
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY || '';

  useEffect(() => {
    // Check auth state
    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        const profile = await supabaseDb.refreshUserProfile();
        setUser(profile);
        if (profile) {
          setOnboardingStep(profile.onboardingStep);
        } else {
          setOnboardingStep('SIGNUP');
        }
      } else {
        setUser(null);
        setOnboardingStep('SIGNUP');
      }
      setLoading(false);
    };

    checkAuth();

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (session) {
        const profile = await supabaseDb.refreshUserProfile();
        setUser(profile);
        if (profile) {
          setOnboardingStep(profile.onboardingStep);
        }
      } else {
        setUser(null);
        setOnboardingStep('SIGNUP');
      }
    });

    // Subscribe to data changes
    const unsub = supabaseDb.subscribe(async () => {
      const profile = await supabaseDb.refreshUserProfile();
      setUser(profile);
    });

    return () => {
      subscription.unsubscribe();
      unsub();
    };
  }, []);

  const handleOnboardingComplete = (nextStep: OnboardingStep) => {
      setOnboardingStep(nextStep);
  };

  const handleTestCallComplete = async () => {
      // Transition from Test Call to Full Dashboard
      await supabaseDb.completeOnboarding();
      setOnboardingStep('COMPLETED');
  };

  const handleGenerateReport = async () => {
      if(!apiKey) {
          const { toast } = await import('./components/Toast');
          toast.error("Gemini API Key is missing. Please check your .env.local file.");
          return;
      }
      const button = document.getElementById('report-btn') as HTMLButtonElement;
      const originalContent = button?.innerHTML;
      if(button) {
          button.innerHTML = "Generating AI Report...";
          button.disabled = true;
      }
      try {
          const calls = await supabaseDb.getCalls();
          const callAnalyses = calls.map(c => c.analysis).filter(a => a !== null) as any[];
          const report = await generateDailyReport(apiKey, callAnalyses);
          
          const blob = new Blob([report], { type: 'text/html' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `Daily_Report_${new Date().toISOString().split('T')[0]}.html`;
          a.click();
          URL.revokeObjectURL(url);
          const { toast } = await import('./components/Toast');
          toast.success("Daily Intelligence Report generated and downloaded!");
      } catch (e) {
          console.error(e);
          const { toast } = await import('./components/Toast');
          toast.error("Failed to generate report. Please try again.");
      } finally {
          if(button && originalContent) {
              button.innerHTML = originalContent;
              button.disabled = false;
          }
      }
  };

  const handleSignOut = async () => {
    await supabaseDb.signOut();
    window.location.reload();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading...</div>
      </div>
    );
  }

  // --- VIEW: ONBOARDING WIZARD ---
  if (onboardingStep !== 'COMPLETED' && onboardingStep !== 'TEST_CALL') {
      return <Onboarding currentStep={onboardingStep} onStepComplete={handleOnboardingComplete} />;
  }

  // --- VIEW: TEST CALL (Special Mode) ---
  if (onboardingStep === 'TEST_CALL') {
      return (
          <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center p-8">
              <div className="max-w-4xl w-full">
                  <div className="flex justify-between items-center mb-6 text-white">
                      <div>
                          <h2 className="text-2xl font-bold">Step 6: Live System Test</h2>
                          <p className="text-slate-400">Interact with your newly configured AI agent.</p>
                      </div>
                      <button 
                          onClick={handleTestCallComplete}
                          className="bg-green-500 hover:bg-green-600 text-white px-6 py-2 rounded-lg font-bold flex items-center gap-2 transition-colors"
                      >
                          <CheckCircle className="w-5 h-5" /> Test Successful - Go to Dashboard
                      </button>
                  </div>
                  <div className="h-[600px] border-4 border-slate-700 rounded-xl overflow-hidden shadow-2xl">
                      <LiveAgent apiKey={apiKey} />
                  </div>
              </div>
          </div>
      );
  }

  // --- VIEW: MAIN APP (COMPLETED) ---

  const SidebarItem = ({ view, icon: Icon, label }: { view: AppView, icon: any, label: string }) => (
    <button
      onClick={() => setCurrentView(view)}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors mb-1
        ${currentView === view 
          ? 'bg-indigo-600 text-white shadow-md' 
          : 'text-slate-400 hover:bg-slate-800 hover:text-white'
        }`}
    >
      <Icon className="w-5 h-5" />
      {label}
    </button>
  );

  return (
    <div className="flex h-screen bg-slate-50 font-sans">
      {/* Sidebar */}
      <aside className="w-64 bg-slate-900 text-white flex flex-col shadow-xl z-10">
        <div className="p-6 flex items-center gap-3 border-b border-slate-800">
          <div className="w-8 h-8 bg-indigo-50 rounded-lg flex items-center justify-center">
            <Headphones className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-bold text-lg tracking-tight">RefundOps AI</h1>
            <p className="text-xs text-amber-500 font-bold tracking-wide">EARLY ACCESS</p>
          </div>
        </div>

        <nav className="flex-1 p-4">
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-4 px-2">Main Menu</div>
          <SidebarItem view={AppView.DASHBOARD} icon={LayoutDashboard} label="Dashboard" />
          <SidebarItem view={AppView.LIVE_AGENT} icon={Mic2} label="Live Voice Agent" />
          <SidebarItem view={AppView.CUSTOMERS} icon={Users} label="Customer DB" />
          
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-4 px-2 mt-8">Intelligence</div>
          <button 
            id="report-btn"
            onClick={handleGenerateReport}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
          >
            <FileBarChart className="w-5 h-5" />
            Daily Report
          </button>
        </nav>

        <div className="p-4 border-t border-slate-800">
            <div className="mb-4 px-2">
                <div className="text-xs text-slate-500 mb-1">AI Line Active</div>
                <div className="text-sm font-mono text-white flex items-center gap-2">
                    <Phone className="w-3 h-3 text-green-500" />
                    {user?.assignedPhoneNumber || 'Active'}
                </div>
            </div>
          <button 
            onClick={() => setShowSettings(true)}
            className="flex items-center gap-3 px-4 py-3 text-slate-400 hover:text-white w-full"
          >
            <SettingsIcon className="w-5 h-5" />
            <span className="text-sm">Settings</span>
          </button>
          <button 
            onClick={handleSignOut}
            className="flex items-center gap-3 px-4 py-3 text-slate-400 hover:text-white w-full"
          >
            <LogOut className="w-5 h-5" />
            <span className="text-sm">Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-hidden flex flex-col">
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-8">
            <div className="flex items-center gap-3">
                <h2 className="text-xl font-bold text-slate-800">
                    {currentView === AppView.DASHBOARD && 'Operations Overview'}
                    {currentView === AppView.LIVE_AGENT && 'Incoming Call Interface'}
                    {currentView === AppView.CUSTOMERS && 'Customer Records'}
                </h2>
            </div>
            <div className="flex items-center gap-4">
                <span className="flex items-center gap-2 text-xs font-bold px-3 py-1 bg-amber-100 text-amber-800 border border-amber-200 rounded-full">
                   Early Access Member #04
                </span>
                <span className="flex items-center gap-2 text-xs font-medium px-3 py-1 bg-green-100 text-green-700 rounded-full">
                    <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                    Live
                </span>
                <div className="w-8 h-8 bg-slate-200 rounded-full overflow-hidden border border-slate-300">
                   <div className="w-full h-full bg-indigo-600 flex items-center justify-center text-white font-bold">
                       {user?.companyName?.charAt(0) || 'A'}
                   </div>
                </div>
            </div>
        </header>

        <div className="flex-1 p-8 overflow-y-auto">
            {showSettings ? (
              <Settings onClose={() => setShowSettings(false)} />
            ) : (
              <>
                {currentView === AppView.DASHBOARD && <Dashboard />}
                {currentView === AppView.LIVE_AGENT && <LiveAgent apiKey={apiKey} />}
                {currentView === AppView.CUSTOMERS && <Customers />}
              </>
            )}
        </div>
      </main>
      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </div>
  );
};

export default App;