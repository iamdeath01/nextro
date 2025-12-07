import React, { useState } from 'react';
import { supabaseDb } from '../services/supabaseService';
import { OnboardingStep } from '../types';
import { ArrowRight, Check, Upload, Smartphone, Server, ShieldCheck, Lock, Loader2, PlayCircle } from 'lucide-react';

interface OnboardingProps {
    currentStep: OnboardingStep;
    onStepComplete: (nextStep: OnboardingStep) => void;
}

export const Onboarding: React.FC<OnboardingProps> = ({ currentStep, onStepComplete }) => {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    // --- STEP 1: SIGNUP ---
    if (currentStep === 'SIGNUP') {
        const [formData, setFormData] = useState({ company: '', email: '', password: '', code: '' });
        const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

        const validateEmail = (email: string): boolean => {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            return emailRegex.test(email);
        };

        const validatePassword = (password: string): string | null => {
            if (password.length < 8) {
                return 'Password must be at least 8 characters long';
            }
            return null;
        };

        const handleSubmit = async (e: React.FormEvent) => {
            e.preventDefault();
            setError('');
            setValidationErrors({});

            // Validation
            const errors: Record<string, string> = {};
            
            if (!formData.company.trim()) {
                errors.company = 'Company name is required';
            }

            if (!formData.email.trim()) {
                errors.email = 'Email is required';
            } else if (!validateEmail(formData.email)) {
                errors.email = 'Please enter a valid email address';
            }

            const passwordError = validatePassword(formData.password);
            if (passwordError) {
                errors.password = passwordError;
            }

            if (!formData.code.trim()) {
                errors.code = 'Invitation code is required';
            }

            if (Object.keys(errors).length > 0) {
                setValidationErrors(errors);
                return;
            }

            setLoading(true);

            try {
                await supabaseDb.registerUser(formData.company, formData.email, formData.password, formData.code);
                onStepComplete('UPLOAD_DB');
            } catch (err: any) {
                setError(err.message || 'Signup failed');
            } finally {
                setLoading(false);
            }
        };

        return (
            <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
                <div className="bg-white rounded-2xl shadow-2xl overflow-hidden max-w-md w-full">
                    <div className="bg-gradient-to-r from-indigo-600 to-purple-700 p-8 text-white text-center">
                        <h1 className="text-3xl font-bold tracking-tight mb-2">RefundOps AI</h1>
                        <p className="text-indigo-100 text-sm">Enterprise Voice Intelligence</p>
                    </div>
                    <div className="p-8">
                        <div className="flex items-center gap-2 justify-center mb-6 text-xs font-semibold text-amber-600 bg-amber-50 py-2 rounded border border-amber-100">
                             <Lock className="w-3 h-3" /> PRIVATE EARLY ACCESS ONLY
                        </div>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Company Name</label>
                                <input 
                                    type="text" 
                                    required
                                    className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none ${
                                        validationErrors.company ? 'border-red-300' : 'border-slate-300'
                                    }`}
                                    value={formData.company}
                                    onChange={e => {
                                        setFormData({...formData, company: e.target.value});
                                        if (validationErrors.company) {
                                            setValidationErrors({...validationErrors, company: ''});
                                        }
                                    }}
                                />
                                {validationErrors.company && (
                                    <p className="text-red-500 text-xs mt-1">{validationErrors.company}</p>
                                )}
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Business Email</label>
                                <input 
                                    type="email" 
                                    required
                                    className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none ${
                                        validationErrors.email ? 'border-red-300' : 'border-slate-300'
                                    }`}
                                    value={formData.email}
                                    onChange={e => {
                                        setFormData({...formData, email: e.target.value});
                                        if (validationErrors.email) {
                                            setValidationErrors({...validationErrors, email: ''});
                                        }
                                    }}
                                />
                                {validationErrors.email && (
                                    <p className="text-red-500 text-xs mt-1">{validationErrors.email}</p>
                                )}
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
                                <input 
                                    type="password" 
                                    required
                                    className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none ${
                                        validationErrors.password ? 'border-red-300' : 'border-slate-300'
                                    }`}
                                    value={formData.password}
                                    onChange={e => {
                                        setFormData({...formData, password: e.target.value});
                                        if (validationErrors.password) {
                                            setValidationErrors({...validationErrors, password: ''});
                                        }
                                    }}
                                />
                                {validationErrors.password && (
                                    <p className="text-red-500 text-xs mt-1">{validationErrors.password}</p>
                                )}
                                {!validationErrors.password && formData.password.length > 0 && formData.password.length < 8 && (
                                    <p className="text-amber-500 text-xs mt-1">Password must be at least 8 characters</p>
                                )}
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Invitation Code</label>
                                <input 
                                    type="text" 
                                    placeholder="XXXXX"
                                    required
                                    className={`w-full px-4 py-2 border-2 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none font-mono text-center tracking-widest uppercase ${
                                        validationErrors.code ? 'border-red-300' : 'border-slate-900'
                                    }`}
                                    value={formData.code}
                                    onChange={e => {
                                        setFormData({...formData, code: e.target.value.toUpperCase()});
                                        if (validationErrors.code) {
                                            setValidationErrors({...validationErrors, code: ''});
                                        }
                                    }}
                                />
                                {validationErrors.code && (
                                    <p className="text-red-500 text-xs mt-1">{validationErrors.code}</p>
                                )}
                            </div>
                            
                            {error && <p className="text-red-500 text-xs font-medium text-center">{error}</p>}

                            <button 
                                type="submit" 
                                disabled={loading}
                                className="w-full bg-slate-900 text-white py-3 rounded-lg font-bold hover:bg-slate-800 transition-colors flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
                            >
                                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <>Activate Account <ArrowRight className="w-4 h-4" /></>}
                            </button>
                            <p className="text-center text-xs text-slate-400 mt-4">
                                By entering NZT01, you unlock 1 month free.
                            </p>
                        </form>
                    </div>
                </div>
            </div>
        );
    }

    // --- SHARED LAYOUT ---
    const WizardLayout = ({ title, subtitle, children }: { title: string, subtitle: string, children: React.ReactNode }) => (
        <div className="min-h-screen bg-slate-50 flex flex-col items-center pt-20 p-4">
            <div className="max-w-2xl w-full">
                 <div className="flex justify-between items-center mb-8">
                    {['DB', 'Phone', 'Forward', 'Policy'].map((label, idx) => {
                         const stepMap = ['UPLOAD_DB', 'ASSIGN_PHONE', 'FORWARDING', 'POLICY'];
                         const currentIndex = stepMap.indexOf(currentStep);
                         const isCompleted = idx < currentIndex;
                         const isActive = idx === currentIndex;
                         return (
                             <div key={label} className="flex items-center gap-2">
                                 <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-500 ${
                                     isCompleted ? 'bg-green-500 text-white' : 
                                     isActive ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200' : 'bg-slate-200 text-slate-500'
                                 }`}>
                                     {isCompleted ? <Check className="w-4 h-4" /> : idx + 1}
                                 </div>
                                 <span className={`text-sm font-medium ${isActive ? 'text-slate-900' : 'text-slate-400'}`}>{label}</span>
                                 {idx < 3 && <div className="hidden sm:block w-12 h-0.5 bg-slate-200 mx-2" />}
                             </div>
                         );
                    })}
                 </div>

                 <div className="bg-white p-8 rounded-xl shadow-sm border border-slate-200 animate-[fadeIn_0.5s_ease-out]">
                    <h2 className="text-2xl font-bold text-slate-900 mb-2">{title}</h2>
                    <p className="text-slate-500 mb-8">{subtitle}</p>
                    {children}
                 </div>
            </div>
        </div>
    );

    // --- STEP 2: DB UPLOAD ---
    if (currentStep === 'UPLOAD_DB') {
        const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
            const file = e.target.files?.[0];
            if (!file) return;
            setLoading(true);
            setError('');

            const reader = new FileReader();
            reader.onload = async (event) => {
                const text = event.target?.result as string;
                if (!text) {
                    setLoading(false);
                    setError('File is empty');
                    return;
                }
                
                try {
                    await supabaseDb.uploadCustomerDatabase(text);
                    setLoading(false);
                    onStepComplete('ASSIGN_PHONE');
                } catch (err: any) {
                    setLoading(false);
                    setError(err.message || 'Failed to upload CSV file');
                }
            };
            reader.onerror = () => {
                setLoading(false);
                setError('Failed to read file');
            };
            reader.readAsText(file);
        };

        const handleSkip = async () => {
             setLoading(true);
             setError('');
             try {
                 // Simulate uploading default data
                 await supabaseDb.uploadCustomerDatabase("Name,Phone,Email,Order ID,Product,Refund Status\nAlice,555,alice@test.com,ORD-1,Chair,None");
                 setLoading(false);
                 onStepComplete('ASSIGN_PHONE');
             } catch (err: any) {
                 setLoading(false);
                 setError(err.message || 'Failed to upload mock data');
             }
        }

        return (
            <WizardLayout title="Connect Customer Database" subtitle="Upload your customer CSV so the AI can identify callers.">
                <div className="border-2 border-dashed border-slate-300 rounded-xl p-12 flex flex-col items-center justify-center text-center hover:bg-slate-50 transition-colors relative">
                    <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-full flex items-center justify-center mb-4">
                        {loading ? <Loader2 className="w-8 h-8 animate-spin" /> : <Upload className="w-8 h-8" />}
                    </div>
                    <h3 className="font-semibold text-slate-900">{loading ? 'Processing & Validating...' : 'Upload CSV File'}</h3>
                    <p className="text-sm text-slate-500 mt-2 max-w-sm">
                        Required columns: Name, Phone, Email, Order ID, Product, Refund Status.
                    </p>
                    {!loading && (
                        <input 
                            type="file" 
                            accept=".csv" 
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                            onChange={handleFileUpload}
                        />
                    )}
                </div>
                {error && (
                    <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                        <p className="text-sm text-red-600">{error}</p>
                    </div>
                )}
                <div className="mt-6 flex justify-end">
                    <button onClick={handleSkip} disabled={loading} className="text-sm text-slate-400 hover:text-slate-600 disabled:opacity-50">
                        use mock data for now (Demo)
                    </button>
                </div>
            </WizardLayout>
        );
    }

    // --- STEP 3: ASSIGN PHONE ---
    if (currentStep === 'ASSIGN_PHONE') {
        const handleAssign = async () => {
            setLoading(true);
            await supabaseDb.provisionPhoneNumber();
            setLoading(false);
            onStepComplete('FORWARDING');
        };

        return (
            <WizardLayout title="Provisioning AI Line" subtitle="We are securing a dedicated voice line for your agent.">
                 <div className="flex flex-col items-center py-8">
                     <div className="relative w-24 h-24 mb-6">
                        <div className="absolute inset-0 border-4 border-slate-100 rounded-full"></div>
                        {loading && <div className="absolute inset-0 border-4 border-indigo-600 rounded-full border-t-transparent animate-spin"></div>}
                        <Smartphone className="absolute inset-0 m-auto w-8 h-8 text-indigo-600" />
                     </div>
                     <p className="text-slate-900 font-medium mb-8">
                         {loading ? 'Talking to Twilio API...' : 'Ready to allocate high-throughput line'}
                     </p>
                     <button 
                        onClick={handleAssign}
                        disabled={loading}
                        className="bg-indigo-600 text-white px-8 py-3 rounded-lg font-bold hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-200 disabled:opacity-70 flex items-center gap-2"
                    >
                        {loading ? 'Provisioning...' : 'Confirm Allocation'}
                    </button>
                 </div>
            </WizardLayout>
        );
    }

    // --- STEP 4: FORWARDING ---
    if (currentStep === 'FORWARDING') {
        const ForwardingStep = () => {
            const [aiNumber, setAiNumber] = useState('...');
            const [stepLoading, setStepLoading] = useState(false);

            React.useEffect(() => {
                const loadUser = async () => {
                    const user = await supabaseDb.refreshUserProfile();
                    setAiNumber(user?.assignedPhoneNumber || '...');
                };
                loadUser();
            }, []);

            const handleVerify = async () => {
                setStepLoading(true);
                await supabaseDb.verifyCallForwarding();
                setStepLoading(false);
                onStepComplete('POLICY');
            };

            return (
                <WizardLayout title="Call Forwarding Setup" subtitle="Connect your existing business line to the AI agent.">
                    <div className="bg-slate-50 p-6 rounded-lg border border-slate-200 mb-6">
                        <p className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-2">Your AI Number</p>
                        <div className="text-3xl font-mono font-bold text-slate-900 tracking-tight">{aiNumber}</div>
                    </div>

                    <div className="space-y-4 mb-8">
                        <h4 className="font-semibold text-slate-900">Instructions:</h4>
                        <div className="flex gap-4 items-start">
                            <div className="w-6 h-6 rounded-full bg-slate-200 flex items-center justify-center text-xs font-bold mt-0.5">1</div>
                            <p className="text-sm text-slate-600">Dial <span className="font-mono bg-slate-100 px-1 py-0.5 rounded text-slate-900 font-bold">**21*{aiNumber.replace(/\D/g,'')}#</span> on your business mobile phone.</p>
                        </div>
                        <div className="flex gap-4 items-start">
                             <div className="w-6 h-6 rounded-full bg-slate-200 flex items-center justify-center text-xs font-bold mt-0.5">2</div>
                            <p className="text-sm text-slate-600">Wait for the carrier confirmation message.</p>
                        </div>
                        <div className="flex gap-4 items-start">
                            <div className="w-6 h-6 rounded-full bg-slate-200 flex items-center justify-center text-xs font-bold mt-0.5">3</div>
                            <p className="text-sm text-slate-600">Tap the button below. We will send a silent test packet.</p>
                        </div>
                    </div>

                    <button 
                        onClick={handleVerify}
                        disabled={stepLoading}
                        className="w-full bg-slate-900 text-white py-3 rounded-lg font-bold hover:bg-slate-800 transition-colors flex items-center justify-center gap-2 disabled:opacity-70"
                    >
                        {stepLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Server className="w-4 h-4" />}
                        {stepLoading ? 'Verifying connectivity...' : 'Verify & Continue'}
                    </button>
                </WizardLayout>
            );
        };

        return <ForwardingStep />;
    }

    // --- STEP 5: POLICY ---
    if (currentStep === 'POLICY') {
        const [policyText, setPolicyText] = useState(`Refund Policy:
- Items can be returned within 30 days.
- Full refund for damaged items.
- Store credit for "changed mind".

Shipping:
- Standard shipping takes 3-5 days.
- Returns are free.`);

        const handleSave = async () => {
            setLoading(true);
            await supabaseDb.savePolicy(policyText);
            setLoading(false);
            onStepComplete('TEST_CALL');
        };

        return (
            <WizardLayout title="Train Your Agent" subtitle="Paste your refund policy. The AI creates a custom LoRA adapter immediately.">
                <textarea 
                    className="w-full h-48 p-4 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none font-mono text-sm"
                    value={policyText}
                    onChange={e => setPolicyText(e.target.value)}
                    disabled={loading}
                />
                <div className="mt-4 flex items-center gap-2 text-xs text-green-600 font-medium">
                    <ShieldCheck className="w-4 h-4" />
                    Secure Isolation: This data is private to your company.
                </div>
                <div className="mt-8">
                     <button 
                        onClick={handleSave}
                        disabled={loading}
                        className="w-full bg-indigo-600 text-white py-3 rounded-lg font-bold hover:bg-indigo-700 transition-colors flex items-center justify-center gap-2 disabled:opacity-70"
                    >
                        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <PlayCircle className="w-4 h-4" />}
                        {loading ? 'Generating LoRA Adapter...' : 'Save Adapter & Start Test Call'}
                    </button>
                </div>
            </WizardLayout>
        );
    }

    return null;
};