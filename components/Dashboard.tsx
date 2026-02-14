
import React, { useMemo, useState } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { db } from '../db';

const Dashboard: React.FC = () => {
  const allInvoices = useMemo(() => db.getInvoices(), []);
  const clients = useMemo(() => db.getClients(), []);
  const firms = useMemo(() => db.getProfiles(), []);
  const [selectedFirmId, setSelectedFirmId] = useState<string>('all');

  const filteredInvoices = useMemo(() => {
    return selectedFirmId === 'all' ? allInvoices : allInvoices.filter(i => i.firmId === selectedFirmId);
  }, [allInvoices, selectedFirmId]);

  const stats = useMemo(() => {
    const totalBilling = filteredInvoices.reduce((sum, inv) => sum + inv.grandTotal, 0);
    const totalTax = filteredInvoices.reduce((sum, inv) => sum + inv.totalTax, 0);
    return { billing: totalBilling, tax: totalTax, clientCount: clients.length };
  }, [filteredInvoices, clients]);

  const chartData = useMemo(() => {
    const months = ['Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar'];
    return months.map(m => {
        const matching = filteredInvoices.filter(inv => new Date(inv.date).toLocaleString('default', { month: 'short' }) === m);
        return { name: m, sales: matching.reduce((s, i) => s + i.totalTaxable, 0), gst: matching.reduce((s, i) => s + i.totalTax, 0) };
    });
  }, [filteredInvoices]);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center bg-white p-4 rounded-2xl border">
        <h4 className="font-black text-slate-800 text-xs uppercase tracking-widest">Analytics Dashboard</h4>
        <div className="flex items-center gap-3">
          <span className="text-[10px] font-black text-slate-400 uppercase">Filter Firm:</span>
          <select className="bg-slate-50 border rounded-lg p-1 text-xs font-bold" value={selectedFirmId} onChange={e => setSelectedFirmId(e.target.value)}>
            <option value="all">All Firms (Consolidated)</option>
            {firms.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-l-4 border-l-indigo-600">
          <p className="text-slate-500 text-[10px] font-black uppercase">Revenue ({selectedFirmId === 'all' ? 'All' : firms.find(f=>f.id===selectedFirmId)?.name})</p>
          <h3 className="text-2xl font-black mt-1">₹{stats.billing.toLocaleString()}</h3>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-l-4 border-l-emerald-600">
          <p className="text-slate-500 text-[10px] font-black uppercase">Total GST Collected</p>
          <h3 className="text-2xl font-black mt-1 text-emerald-600">₹{stats.tax.toLocaleString()}</h3>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-l-4 border-l-blue-600">
          <p className="text-slate-500 text-[10px] font-black uppercase">Active Clients</p>
          <h3 className="text-2xl font-black mt-1 text-blue-600">{stats.clientCount}</h3>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-2xl shadow-sm border"><h4 className="font-black text-slate-800 mb-6 uppercase text-xs">Revenue Trend</h4><div className="h-[300px]"><ResponsiveContainer width="100%" height="100%"><AreaChart data={chartData}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" axisLine={false} tickLine={false} /><YAxis axisLine={false} tickLine={false} /><Tooltip /><Area type="monotone" dataKey="sales" stroke="#4f46e5" fill="#4f46e520" strokeWidth={3} /></AreaChart></ResponsiveContainer></div></div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border"><h4 className="font-black text-slate-800 mb-6 uppercase text-xs">Recent History</h4><div className="h-[300px] overflow-y-auto"><table className="w-full text-left text-xs"><thead><tr><th className="py-2">Inv #</th><th>Client</th><th className="text-right">Firm</th><th className="text-right">Total</th></tr></thead><tbody className="divide-y">{filteredInvoices.slice(-10).reverse().map(inv=>(<tr key={inv.id}><td className="py-2 font-bold">{inv.invoiceNumber}</td><td>{inv.clientName}</td><td className="text-right italic">{inv.firmName}</td><td className="text-right font-black">₹{inv.grandTotal.toLocaleString()}</td></tr>))}</tbody></table></div></div>
      </div>
    </div>
  );
};

export default Dashboard;
