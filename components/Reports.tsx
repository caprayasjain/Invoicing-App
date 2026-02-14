
import React, { useState, useEffect, useMemo } from 'react';
import { ReportSubSection, Invoice, FirmProfile } from '../types';
import { db } from '../db';

interface ReportsProps {
  initialSub?: ReportSubSection;
}

const Reports: React.FC<ReportsProps> = ({ initialSub }) => {
  const [activeSub, setActiveSub] = useState<ReportSubSection>(initialSub || 'sales');
  const [selectedFirmId, setSelectedFirmId] = useState<string>('all');
  
  const allInvoices = useMemo(() => db.getInvoices(), []);
  const firms = useMemo(() => db.getProfiles(), []);

  useEffect(() => {
    if (initialSub) setActiveSub(initialSub);
  }, [initialSub]);

  const filteredInvoices = useMemo(() => {
    return selectedFirmId === 'all' ? allInvoices : allInvoices.filter(inv => inv.firmId === selectedFirmId);
  }, [allInvoices, selectedFirmId]);

  const renderSalesRegister = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold text-slate-800">Sales Register</h2>
        <div className="flex items-center gap-3 bg-white p-2 rounded-xl border">
          <span className="text-[10px] font-black text-slate-400 uppercase">Filter By Firm:</span>
          <select className="bg-slate-50 border rounded-lg px-3 py-1 text-xs font-bold outline-none" value={selectedFirmId} onChange={e => setSelectedFirmId(e.target.value)}>
            <option value="all">Consolidated (All Firms)</option>
            {firms.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
          </select>
        </div>
      </div>
      <div className="bg-white rounded-2xl border shadow-sm overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-slate-900 text-white text-[10px] font-black uppercase">
            <tr>
              <th className="px-6 py-4">Invoice No</th>
              <th className="px-6 py-4">Date</th>
              <th className="px-6 py-4">Firm</th>
              <th className="px-6 py-4">Client</th>
              <th className="px-6 py-4 text-right">Taxable</th>
              <th className="px-6 py-4 text-right">GST</th>
              <th className="px-6 py-4 text-right">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y text-sm">
            {filteredInvoices.map(inv => (
              <tr key={inv.id} className="hover:bg-slate-50 transition-colors">
                <td className="px-6 py-4 font-bold">{inv.invoiceNumber}</td>
                <td className="px-6 py-4 text-slate-500">{inv.date}</td>
                <td className="px-6 py-4 text-xs italic text-slate-400">{inv.firmName}</td>
                <td className="px-6 py-4">{inv.clientName}</td>
                <td className="px-6 py-4 text-right">₹{inv.totalTaxable.toLocaleString()}</td>
                <td className="px-6 py-4 text-right">₹{inv.totalTax.toLocaleString()}</td>
                <td className="px-6 py-4 text-right font-black text-indigo-600">₹{inv.grandTotal.toLocaleString()}</td>
              </tr>
            ))}
            {filteredInvoices.length === 0 && (
              <tr><td colSpan={7} className="p-10 text-center text-slate-400 italic">No records matching the filter.</td></tr>
            )}
          </tbody>
          {filteredInvoices.length > 0 && (
            <tfoot className="bg-slate-50 font-black border-t-2">
              <tr>
                <td colSpan={4} className="px-6 py-4 text-right text-xs uppercase text-slate-500 tracking-widest">Total:</td>
                <td className="px-6 py-4 text-right text-slate-800">₹{filteredInvoices.reduce((s,i)=>s+i.totalTaxable,0).toLocaleString()}</td>
                <td className="px-6 py-4 text-right text-emerald-600">₹{filteredInvoices.reduce((s,i)=>s+i.totalTax,0).toLocaleString()}</td>
                <td className="px-6 py-4 text-right text-indigo-600">₹{filteredInvoices.reduce((s,i)=>s+i.grandTotal,0).toLocaleString()}</td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );

  const renderGSTSummary = () => {
    const totalTax = filteredInvoices.reduce((sum, i) => sum + i.totalTax, 0);
    return (
      <div className="space-y-6">
         <div className="flex justify-between items-center">
           <h2 className="text-xl font-bold">GST Liability Summary</h2>
           <select className="bg-white border rounded-lg px-3 py-1 text-xs font-bold outline-none" value={selectedFirmId} onChange={e => setSelectedFirmId(e.target.value)}>
             <option value="all">Consolidated View</option>
             {firms.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
           </select>
         </div>
         <div className="bg-indigo-600 text-white p-10 rounded-3xl shadow-xl shadow-indigo-100 flex flex-col items-center text-center">
            <p className="text-indigo-200 text-xs font-black uppercase tracking-widest mb-2">Estimated Output Liability</p>
            <h3 className="text-5xl font-black">₹{totalTax.toLocaleString()}</h3>
            <p className="mt-4 text-[10px] text-indigo-300 font-bold uppercase tracking-widest">Calculated from {filteredInvoices.length} invoices</p>
         </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex border-b mb-8 space-x-8">
        <button onClick={() => setActiveSub('sales')} className={`pb-4 px-2 text-xs font-black uppercase tracking-widest transition-all ${activeSub === 'sales' ? 'border-b-4 border-indigo-600 text-indigo-600' : 'text-slate-400 hover:text-slate-600'}`}>Sales Register</button>
        <button onClick={() => setActiveSub('gst')} className={`pb-4 px-2 text-xs font-black uppercase tracking-widest transition-all ${activeSub === 'gst' ? 'border-b-4 border-indigo-600 text-indigo-600' : 'text-slate-400 hover:text-slate-600'}`}>GST Summary</button>
      </div>
      <div className="flex-1">
        {activeSub === 'sales' && renderSalesRegister()}
        {activeSub === 'gst' && renderGSTSummary()}
      </div>
    </div>
  );
};

export default Reports;
