import React, { useState, useEffect } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell 
} from 'recharts';
import { Phone, AlertTriangle, CheckCircle, Clock, TrendingUp, Crown, Calendar } from 'lucide-react';
import { supabaseDb } from '../services/supabaseService';
import { CallLog } from '../types';

const Dashboard: React.FC = () => {
  const [calls, setCalls] = useState<CallLog[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    // Initial Load
    const loadCalls = async () => {
      const loadedCalls = await supabaseDb.getCalls();
      setCalls(loadedCalls);
    };
    loadCalls();

    // Subscribe to DB updates
    const unsubscribe = supabaseDb.subscribe(async () => {
        const loadedCalls = await supabaseDb.getCalls();
        setCalls(loadedCalls);
    });
    return unsubscribe;
  }, []);

  const totalCalls = calls.length;
  const angryCalls = calls.filter(c => (c.analysis?.anger_score || 0) > 5).length;
  const refundCalls = calls.filter(c => c.analysis?.intent === 'refund').length;
  
  // Prepare Chart Data
  const intentData = [
    { name: 'Refund', value: calls.filter(c => c.analysis?.intent === 'refund').length },
    { name: 'Complaint', value: calls.filter(c => c.analysis?.intent === 'complaint').length },
    { name: 'Delivery', value: calls.filter(c => c.analysis?.intent === 'delivery_issue').length },
    { name: 'Product', value: calls.filter(c => c.analysis?.intent === 'product_issue').length },
  ];

  const angerData = calls.map((c, i) => ({
    name: `Call ${i+1}`,
    score: c.analysis?.anger_score || 0,
    urgency: c.analysis?.urgency_score || 0
  })).slice(0, 10); 
  const angerChartData = [...angerData].reverse();

  // Pagination for call logs
  const totalPages = Math.ceil(calls.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedCalls = calls.slice(startIndex, startIndex + itemsPerPage);

  const COLORS = ['#6366f1', '#f43f5e', '#f59e0b', '#10b981'];

  // Calculate billing date (30 days from now)
  const billingDate = new Date();
  billingDate.setDate(billingDate.getDate() + 30);
  const billingDateStr = billingDate.toLocaleDateString();

  return (
    <div className="space-y-6 pb-10">
      
      {/* Early Access Banner */}
      <div className="bg-gradient-to-r from-slate-900 to-slate-800 text-white p-4 rounded-xl shadow-md flex justify-between items-center">
          <div className="flex items-center gap-3">
              <div className="bg-amber-500/20 p-2 rounded-lg text-amber-400">
                  <Crown className="w-6 h-6" />
              </div>
              <div>
                  <h3 className="font-bold">Premium Early Access Active</h3>
                  <p className="text-xs text-slate-300">Code <span className="font-mono text-amber-400">NZT01</span> applied. Your first month is free.</p>
              </div>
          </div>
          <div className="text-right">
              <div className="text-xs text-slate-400 flex items-center justify-end gap-1">
                  <Calendar className="w-3 h-3" /> Next Billing Date
              </div>
              <div className="font-bold">{billingDateStr}</div>
              <div className="text-xs text-green-400">₹0.00 due now</div>
          </div>
      </div>

      {/* Top Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-medium text-slate-500">Total Calls Today</p>
              <h3 className="text-3xl font-bold text-slate-900 mt-2">{totalCalls}</h3>
            </div>
            <div className="p-2 bg-indigo-50 rounded-lg text-indigo-600">
              <Phone className="w-5 h-5" />
            </div>
          </div>
          <p className="text-xs text-green-600 mt-2 flex items-center font-medium">
            <TrendingUp className="w-3 h-3 mr-1" /> Real-time
          </p>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-medium text-slate-500">High Anger Cases</p>
              <h3 className="text-3xl font-bold text-slate-900 mt-2">{angryCalls}</h3>
            </div>
            <div className="p-2 bg-red-50 rounded-lg text-red-600">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
          <p className="text-xs text-red-600 mt-2 font-medium">Requires attention</p>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-medium text-slate-500">Refund Requests</p>
              <h3 className="text-3xl font-bold text-slate-900 mt-2">{refundCalls}</h3>
            </div>
            <div className="p-2 bg-amber-50 rounded-lg text-amber-600">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <p className="text-xs text-slate-400 mt-2">Est. Value: ${(refundCalls * 45).toFixed(2)}</p>
        </div>

         <div className="bg-gradient-to-br from-indigo-600 to-purple-700 p-6 rounded-xl shadow-lg text-white">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-medium text-indigo-100">AI Efficiency</p>
              <h3 className="text-3xl font-bold mt-2">94%</h3>
            </div>
            <div className="p-2 bg-white/10 rounded-lg">
              <CheckCircle className="w-5 h-5" />
            </div>
          </div>
          <p className="text-xs text-indigo-100 mt-2">Intent recognition accuracy</p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 h-80">
          <h4 className="text-lg font-bold text-slate-800 mb-4">Sentiment Analysis (Last 10 Calls)</h4>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={angerChartData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
              <XAxis dataKey="name" hide />
              <YAxis />
              <Tooltip cursor={{fill: '#f1f5f9'}} />
              <Bar dataKey="score" name="Anger Score" fill="#f43f5e" radius={[4, 4, 0, 0]} />
              <Bar dataKey="urgency" name="Urgency Score" fill="#6366f1" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 h-80">
          <h4 className="text-lg font-bold text-slate-800 mb-4">Call Intent Distribution</h4>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={intentData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={80}
                paddingAngle={5}
                dataKey="value"
              >
                {intentData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
          <div className="flex justify-center gap-4 text-xs mt-2">
            {intentData.map((entry, index) => (
                <div key={index} className="flex items-center gap-1">
                    <div className="w-2 h-2 rounded-full" style={{backgroundColor: COLORS[index % COLORS.length]}}></div>
                    <span>{entry.name}</span>
                </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Calls Table */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-6 border-b border-slate-100">
          <h4 className="text-lg font-bold text-slate-800">Recent Call Intelligence</h4>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="bg-slate-50 text-slate-900 font-medium">
              <tr>
                <th className="p-4">Time</th>
                <th className="p-4">Customer / Order</th>
                <th className="p-4">Intent</th>
                <th className="p-4">Reason</th>
                <th className="p-4">Sentiment</th>
                <th className="p-4">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedCalls.length === 0 && (
                  <tr><td colSpan={6} className="p-8 text-center text-slate-400">No calls recorded yet.</td></tr>
              )}
              {paginatedCalls.map((call) => (
                <tr key={call.id} className="hover:bg-slate-50 transition-colors">
                  <td className="p-4 text-slate-500 whitespace-nowrap">
                    {new Date(call.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                  </td>
                  <td className="p-4">
                    <div className="font-medium text-slate-900">{call.analysis?.caller_name || 'Unknown'}</div>
                    <div className="text-xs text-slate-400">{call.analysis?.order_id || 'N/A'}</div>
                  </td>
                  <td className="p-4">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium capitalize
                        ${call.analysis?.intent === 'refund' ? 'bg-amber-100 text-amber-700' : 
                          call.analysis?.intent === 'complaint' ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'}
                    `}>
                        {call.analysis?.intent?.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="p-4 max-w-xs truncate" title={call.analysis?.reason}>
                    {call.analysis?.reason}
                  </td>
                  <td className="p-4">
                    <div className="flex items-center gap-2">
                        <div className="w-16 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                            <div 
                                className={`h-full ${
                                    (call.analysis?.anger_score || 0) > 7 ? 'bg-red-500' : 
                                    (call.analysis?.anger_score || 0) > 4 ? 'bg-amber-500' : 'bg-green-500'
                                }`} 
                                style={{width: `${((call.analysis?.anger_score || 0) / 10) * 100}%`}}
                            ></div>
                        </div>
                        <span className="text-xs font-medium">{call.analysis?.anger_score}/10</span>
                    </div>
                  </td>
                  <td className="p-4 capitalize text-slate-700 font-medium">
                    {call.analysis?.action}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {totalPages > 1 && (
            <div className="p-4 border-t border-slate-200 flex items-center justify-between">
              <div className="text-sm text-slate-600">
                Showing {startIndex + 1} to {Math.min(startIndex + itemsPerPage, calls.length)} of {calls.length} calls
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="px-3 py-1 border border-slate-300 rounded text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-50"
                >
                  Previous
                </button>
                <span className="px-3 py-1 text-sm text-slate-600">
                  Page {currentPage} of {totalPages}
                </span>
                <button
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="px-3 py-1 border border-slate-300 rounded text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-50"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;