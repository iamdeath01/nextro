import React, { useState, useEffect } from 'react';
import { Save, Loader2, Key, Building2, Phone, FileText, CheckCircle, XCircle, ArrowLeft } from 'lucide-react';
import { supabaseDb } from '../services/supabaseService';
import { UserProfile } from '../types';
import { toast } from './Toast';

interface SettingsProps {
  onClose?: () => void;
}

const Settings: React.FC<SettingsProps> = ({ onClose }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [companyName, setCompanyName] = useState('');
  const [policy, setPolicy] = useState('');
  const [apiKeyStatus, setApiKeyStatus] = useState<'valid' | 'missing' | 'unknown'>('unknown');

  useEffect(() => {
    const loadUser = async () => {
      try {
        setLoading(true);
        const profile = await supabaseDb.refreshUserProfile();
        setUser(profile);
        if (profile) {
          setCompanyName(profile.companyName);
          setPolicy(profile.policy || '');
        }
      } catch (error) {
        console.error('Failed to load user profile:', error);
        toast.error('Failed to load settings');
      } finally {
        setLoading(false);
      }
    };

    loadUser();

    // Check API key status
    const apiKey = import.meta.env.VITE_GEMINI_API_KEY || '';
    if (apiKey) {
      setApiKeyStatus('valid');
    } else {
      setApiKeyStatus('missing');
    }
  }, []);

  const handleSave = async () => {
    if (!user) return;

    setSaving(true);
    try {
      const { data: { user: authUser } } = await supabaseDb.getCurrentUser();
      if (!authUser) throw new Error('Not authenticated');

      // Update company name
      const { supabase } = await import('../services/supabaseClient');
      const { error: nameError } = await supabase
        .from('user_profiles')
        .update({ company_name: companyName })
        .eq('id', authUser.id);

      if (nameError) throw nameError;

      // Update policy
      const { error: policyError } = await supabase
        .from('user_profiles')
        .update({ policy })
        .eq('id', authUser.id);

      if (policyError) throw policyError;

      await supabaseDb.refreshUserProfile();
      toast.success('Settings saved successfully');
    } catch (error: any) {
      console.error('Save error:', error);
      toast.error(error.message || 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 h-full flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 h-full flex flex-col">
      <div className="p-6 border-b border-slate-100 flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Settings</h2>
          <p className="text-sm text-slate-500 mt-1">Manage your account and configuration</p>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="flex items-center gap-2 px-4 py-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {/* API Key Status */}
        <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
          <div className="flex items-center gap-3 mb-2">
            <Key className="w-5 h-5 text-slate-600" />
            <h3 className="font-semibold text-slate-900">Gemini API Key</h3>
          </div>
          <div className="flex items-center gap-2 mt-2">
            {apiKeyStatus === 'valid' ? (
              <>
                <CheckCircle className="w-4 h-4 text-green-600" />
                <span className="text-sm text-green-700">API Key is configured</span>
              </>
            ) : (
              <>
                <XCircle className="w-4 h-4 text-red-600" />
                <span className="text-sm text-red-700">API Key is missing</span>
              </>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-2">
            Configure your API key in <code className="bg-slate-200 px-1 rounded">.env.local</code> as <code className="bg-slate-200 px-1 rounded">VITE_GEMINI_API_KEY</code>
          </p>
        </div>

        {/* Company Name */}
        <div>
          <div className="flex items-center gap-3 mb-3">
            <Building2 className="w-5 h-5 text-slate-600" />
            <h3 className="font-semibold text-slate-900">Company Name</h3>
          </div>
          <input
            type="text"
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
            placeholder="Enter company name"
          />
        </div>

        {/* Phone Number */}
        <div>
          <div className="flex items-center gap-3 mb-3">
            <Phone className="w-5 h-5 text-slate-600" />
            <h3 className="font-semibold text-slate-900">Assigned Phone Number</h3>
          </div>
          <div className="px-4 py-3 bg-slate-50 border border-slate-200 rounded-lg">
            <p className="text-slate-700 font-mono">{user?.assignedPhoneNumber || 'Not assigned'}</p>
            <p className="text-xs text-slate-500 mt-1">This is your AI agent's phone number</p>
          </div>
        </div>

        {/* Policy */}
        <div>
          <div className="flex items-center gap-3 mb-3">
            <FileText className="w-5 h-5 text-slate-600" />
            <h3 className="font-semibold text-slate-900">Refund Policy</h3>
          </div>
          <textarea
            value={policy}
            onChange={(e) => setPolicy(e.target.value)}
            className="w-full h-48 px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none font-mono text-sm"
            placeholder="Enter your refund policy here. This will be used to train your AI agent."
          />
          <p className="text-xs text-slate-500 mt-2">
            This policy is used as context for your AI agent during customer calls
          </p>
        </div>

        {/* Account Info */}
        <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
          <h3 className="font-semibold text-slate-900 mb-3">Account Information</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-600">Email:</span>
              <span className="text-slate-900 font-medium">{user?.email}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Coupon Code:</span>
              <span className="text-slate-900 font-medium">{user?.couponCode || 'N/A'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Onboarding Status:</span>
              <span className="text-slate-900 font-medium capitalize">{user?.onboardingStep?.toLowerCase().replace('_', ' ') || 'Unknown'}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="p-6 border-t border-slate-100 flex justify-end">
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2 rounded-lg font-medium transition-colors disabled:opacity-70 disabled:cursor-not-allowed"
        >
          {saving ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save className="w-4 h-4" />
              Save Changes
            </>
          )}
        </button>
      </div>
    </div>
  );
};

export default Settings;

