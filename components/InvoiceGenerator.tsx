
import React, { useState, useEffect, useMemo } from 'react';
import { db } from '../db';
import { InvoiceItem, Client, Service, Invoice, FirmProfile } from '../types';

const numToWords = (num: number): string => {
  const a = ['', 'One ', 'Two ', 'Three ', 'Four ', 'Five ', 'Six ', 'Seven ', 'Eight ', 'Nine ', 'Ten ', 'Eleven ', 'Twelve ', 'Thirteen ', 'Fourteen ', 'Fifteen ', 'Sixteen ', 'Seventeen ', 'Eighteen ', 'Nineteen '];
  const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  const inWords = (n: number): string => {
    if (n < 20) return a[n];
    const s = n.toString();
    return b[parseInt(s[0])] + ' ' + a[parseInt(s[1])];
  };

  if (num === 0) return 'Zero';
  
  const n = Math.floor(num);
  let str = '';
  
  const crores = Math.floor(n / 10000000);
  if (crores > 0) str += inWords(crores) + 'Crore ';
  
  const lakhs = Math.floor((n % 10000000) / 100000);
  if (lakhs > 0) str += inWords(lakhs) + 'Lakh ';
  
  const thousands = Math.floor((n % 100000) / 1000);
  if (thousands > 0) str += inWords(thousands) + 'Thousand ';
  
  const hundreds = Math.floor((n % 1000) / 100);
  if (hundreds > 0) str += inWords(hundreds) + 'Hundred ';
  
  const rem = n % 100;
  if (rem > 0) {
    if (str !== '') str += 'and ';
    str += inWords(rem);
  }
  
  return str.trim() + ' Only';
};

const InvoiceGenerator: React.FC = () => {
  const [firms, setFirms] = useState<FirmProfile[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [selectedFirm, setSelectedFirm] = useState<FirmProfile | null>(null);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().split('T')[0]);
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [refNo, setRefNo] = useState('');
  const [items, setItems] = useState<InvoiceItem[]>([]);
  const [isFirmSelected, setIsFirmSelected] = useState(false);
  const [isPreviewMode, setIsPreviewMode] = useState(false);

  useEffect(() => {
    setFirms(db.getProfiles());
    setClients(db.getClients());
    setServices(db.getServices());
  }, []);

  const startInvoice = (firm: FirmProfile) => {
    setSelectedFirm(firm);
    const now = new Date();
    const yearPart = firm.addYearInBill ? `${now.getFullYear()}/` : '';
    const monthPart = firm.addMonthInBill ? `${(now.getMonth() + 1).toString().padStart(2, '0')}/` : '';
    const nextNumValue = firm.lastInvoiceNumber + 1;
    const paddedNum = nextNumValue.toString().padStart(firm.invoiceWidth, '0');
    
    setInvoiceNumber(`${firm.invoicePrefix}${yearPart}${monthPart}${paddedNum}${firm.invoiceSuffix}`);
    setIsFirmSelected(true);
    setItems([]);
    setRefNo('');
    setIsPreviewMode(false);
  };

  const addItem = () => {
    setItems([...items, { 
      id: Math.random().toString(36).substr(2, 9), 
      serviceId: '', 
      description: '', 
      customFieldValues: {}, 
      sacCode: '', 
      quantity: 1, 
      rate: 0, 
      taxableValue: 0, 
      gstRate: 0, 
      cgst: 0, 
      sgst: 0, 
      igst: 0, 
      total: 0 
    }]);
  };

  const updateItem = (index: number, field: keyof InvoiceItem, value: any) => {
    const newItems = [...items];
    const item = { ...newItems[index], [field]: value };
    item.taxableValue = (item.rate || 0) * (item.quantity || 0);
    
    if (selectedFirm?.isGstRegistered) {
      const taxAmount = (item.taxableValue * item.gstRate) / 100;
      if (selectedClient && selectedClient.state === selectedFirm.state) { 
        item.cgst = taxAmount / 2; 
        item.sgst = taxAmount / 2; 
        item.igst = 0; 
      } else { 
        item.cgst = 0; 
        item.sgst = 0; 
        item.igst = taxAmount; 
      }
    } else {
      item.cgst = 0;
      item.sgst = 0;
      item.igst = 0;
    }
    
    item.total = item.taxableValue + item.cgst + item.sgst + item.igst;
    newItems[index] = item;
    setItems(newItems);
  };

  const updateCustomField = (index: number, questionId: string, value: string) => {
    const newItems = [...items];
    const item = { ...newItems[index] };
    item.customFieldValues = { ...item.customFieldValues, [questionId]: value };
    
    const service = services.find(s => s.id === item.serviceId);
    if (service) {
      const details = service.questions
        .filter(q => item.customFieldValues[q.id])
        .map(q => `${q.label}: ${item.customFieldValues[q.id]}`)
        .join(', ');
      item.description = details ? `${service.name} (${details})` : service.name;
    }
    
    newItems[index] = item;
    setItems(newItems);
  };

  const totalStats = useMemo(() => {
    const taxable = items.reduce((s, i) => s + i.taxableValue, 0);
    const cgst = items.reduce((s, i) => s + i.cgst, 0);
    const sgst = items.reduce((s, i) => s + i.sgst, 0);
    const igst = items.reduce((s, i) => s + i.igst, 0);
    const total = items.reduce((s, i) => s + i.total, 0);
    return { taxable, cgst, sgst, igst, total };
  }, [items]);

  const handleFinalize = (shouldPrint = false) => {
    if (!selectedClient) return alert('Please select a client.');
    if (items.length === 0) return alert('Please add at least one service item.');
    if (items.some(i => !i.serviceId)) return alert('Please select services for all items.');

    const newInvoice: Invoice = { 
      id: '', 
      invoiceNumber, 
      refNo,
      date: invoiceDate, 
      clientId: selectedClient.id, 
      clientName: selectedClient.name, 
      clientGstin: selectedClient.gstin, 
      firmId: selectedFirm!.id, 
      firmName: selectedFirm!.name, 
      items, 
      totalTaxable: totalStats.taxable, 
      totalTax: totalStats.cgst + totalStats.sgst + totalStats.igst, 
      grandTotal: totalStats.total, 
      status: 'sent' 
    };
    
    db.saveInvoice(newInvoice);
    
    if (shouldPrint) {
      setTimeout(() => window.print(), 500);
    } else {
      alert('Invoice Recorded Successfully!');
    }
    
    setIsFirmSelected(false);
    window.location.reload();
  };

  if (!isFirmSelected) {
    return (
      <div className="max-w-4xl mx-auto py-12 px-4">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-black text-slate-800 tracking-tight">Generate New Invoice</h2>
          <p className="text-slate-500 mt-2 font-medium">Select a firm profile to begin billing</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {firms.map(f => (
            <button 
              key={f.id} 
              onClick={() => startInvoice(f)} 
              className="p-8 bg-white border-2 border-slate-200 rounded-3xl hover:border-indigo-600 hover:shadow-2xl transition-all text-left group relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-50 rounded-bl-full -mr-10 -mt-10 group-hover:bg-indigo-100 transition-colors"></div>
              <p className="font-black text-xl text-slate-800 group-hover:text-indigo-600 transition-colors">{f.name}</p>
              <div className="mt-4 space-y-1">
                <p className="text-xs text-slate-400 font-bold uppercase tracking-widest">Address</p>
                <p className="text-sm text-slate-600 line-clamp-1">{f.address}, {f.city}</p>
              </div>
              <div className="mt-6 flex items-center justify-between">
                <div className={`text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full border ${f.isGstRegistered ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 'bg-slate-50 text-slate-400 border-slate-200'}`}>
                  {f.isGstRegistered ? 'GST Enabled' : 'Non-GST'}
                </div>
                <div className="text-indigo-600 font-black text-xs group-hover:translate-x-1 transition-transform">
                  Begin <i className="fas fa-arrow-right ml-1"></i>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-20 animate-fadeIn">
      {/* Action Bar */}
      <div className="flex justify-between items-center bg-white p-4 rounded-2xl shadow-sm border print:hidden">
        <button 
          onClick={() => setIsFirmSelected(false)} 
          className="text-xs font-black text-slate-400 uppercase hover:text-indigo-600 transition-colors"
        >
          <i className="fas fa-chevron-left mr-2"></i> Change Firm
        </button>
        <div className="flex gap-4">
          {!isPreviewMode ? (
            <button 
              onClick={() => setIsPreviewMode(true)}
              disabled={items.length === 0 || !selectedClient}
              className={`px-8 py-2.5 rounded-xl font-black uppercase tracking-widest text-xs transition-all shadow-lg ${
                items.length > 0 && selectedClient 
                ? 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-indigo-100' 
                : 'bg-slate-100 text-slate-400 cursor-not-allowed'
              }`}
            >
              <i className="fas fa-eye mr-2"></i> Preview Invoice
            </button>
          ) : (
            <>
              <button 
                onClick={() => setIsPreviewMode(false)}
                className="px-8 py-2.5 bg-slate-100 text-slate-600 rounded-xl font-black uppercase tracking-widest text-xs hover:bg-slate-200 transition-all"
              >
                <i className="fas fa-edit mr-2"></i> Back to Edit
              </button>
              <button 
                onClick={() => handleFinalize(true)}
                className="px-8 py-2.5 bg-indigo-600 text-white rounded-xl font-black uppercase tracking-widest text-xs hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100"
              >
                <i className="fas fa-file-pdf mr-2"></i> Confirm & Print
              </button>
            </>
          )}
        </div>
      </div>

      {/* Invoice Document Card */}
      <div className={`bg-white p-10 rounded-[2.5rem] border border-slate-100 transition-all duration-500 ${isPreviewMode ? 'shadow-2xl' : 'shadow-xl'} print:shadow-none print:border-none print:p-0`}>
        
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start gap-8 mb-12">
          <div className="space-y-4 max-w-lg">
            <h2 className="text-4xl font-black text-indigo-600 uppercase tracking-tighter leading-none">Tax Invoice</h2>
            <div className="space-y-1">
              <p className="text-2xl font-black text-slate-800 leading-tight">{selectedFirm?.name}</p>
              <p className="text-xs text-slate-500 font-medium">{selectedFirm?.address}</p>
              <p className="text-xs text-slate-500 font-medium">{selectedFirm?.city}, {selectedFirm?.state} - {selectedFirm?.pincode}</p>
              <div className="flex flex-wrap gap-x-6 gap-y-1 mt-3">
                {selectedFirm?.isGstRegistered && (
                  <p className="text-[10px] font-black text-slate-400 uppercase">GSTIN: <span className="text-slate-800">{selectedFirm.gstin}</span></p>
                )}
                <p className="text-[10px] font-black text-slate-400 uppercase">PAN: <span className="text-slate-800">{selectedFirm?.pan}</span></p>
                {selectedFirm?.frn && <p className="text-[10px] font-black text-slate-400 uppercase">FRN: <span className="text-slate-800">{selectedFirm.frn}</span></p>}
              </div>
            </div>
          </div>
          
          <div className={`w-full md:w-auto p-6 rounded-3xl border transition-colors ${isPreviewMode ? 'bg-white border-slate-200' : 'bg-slate-50 border-slate-200'} grid grid-cols-2 gap-x-8 gap-y-4`}>
            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Invoice Number</label>
              <p className="text-lg font-black text-slate-800 font-mono tracking-tight">{invoiceNumber}</p>
            </div>
            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Invoice Date</label>
              {!isPreviewMode ? (
                <input 
                  type="date" 
                  value={invoiceDate} 
                  onChange={e => setInvoiceDate(e.target.value)} 
                  className="bg-transparent font-black text-slate-800 outline-none border-b border-dashed border-slate-300 focus:border-indigo-500 transition-colors" 
                />
              ) : (
                <p className="font-black text-slate-800">{new Date(invoiceDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</p>
              )}
            </div>
            <div className="col-span-2">
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Your Reference</label>
              {!isPreviewMode ? (
                <input 
                  type="text" 
                  value={refNo} 
                  onChange={e => setRefNo(e.target.value)} 
                  placeholder="e.g. PO Number, Client Case ID..."
                  className="w-full bg-transparent font-bold text-slate-700 outline-none border-b border-dashed border-slate-300 focus:border-indigo-500 transition-colors text-sm" 
                />
              ) : (
                <p className="font-bold text-slate-800">{refNo || '--'}</p>
              )}
            </div>
          </div>
        </div>

        {/* Client Section */}
        <div className="mb-12">
          {!isPreviewMode && <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Bill To (Client Information)</label>}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
            {!isPreviewMode && (
              <div className="md:col-span-5">
                <select 
                  className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all text-sm"
                  value={selectedClient?.id || ''}
                  onChange={e => setSelectedClient(clients.find(c => c.id === e.target.value) || null)}
                >
                  <option value="">Search Client Database...</option>
                  {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
            )}
            {selectedClient && (
              <div className={`${isPreviewMode ? 'md:col-span-12' : 'md:col-span-7'}`}>
                <div className={`p-6 rounded-3xl border flex justify-between items-center ${isPreviewMode ? 'bg-white border-slate-200' : 'bg-indigo-50/50 border-indigo-100'}`}>
                  <div>
                    {isPreviewMode && <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Bill To:</label>}
                    <p className="font-black text-slate-800 text-xl">{selectedClient.name}</p>
                    <p className="text-xs text-slate-500 mt-1 max-w-md">{selectedClient.address}, {selectedClient.city}</p>
                  </div>
                  <div className="text-right space-y-1">
                    <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Client Statutory</p>
                    <p className="text-xs font-bold text-slate-800">GST: {selectedClient.isGstRegistered ? selectedClient.gstin : 'Unregistered'}</p>
                    <p className="text-xs font-bold text-slate-800">PAN: {selectedClient.pan}</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Services Table */}
        <div className="space-y-6">
          <div className="flex bg-slate-100 px-6 py-3 rounded-2xl text-[10px] font-black text-slate-500 uppercase tracking-widest">
            <div className="flex-1">Professional Service Details</div>
            <div className="w-32 text-right">Rate (₹)</div>
            <div className="w-20 text-center">Qty</div>
            <div className="w-32 text-right">Taxable Value</div>
            {!isPreviewMode && <div className="w-12"></div>}
          </div>

          <div className="space-y-4">
            {items.map((item, idx) => {
              const currentService = services.find(s => s.id === item.serviceId);
              return (
                <div key={item.id} className={`p-8 border rounded-[2rem] transition-all space-y-6 ${isPreviewMode ? 'border-transparent bg-white p-6' : 'border-slate-100 bg-white hover:border-indigo-100 hover:shadow-lg'}`}>
                  <div className="flex flex-col md:flex-row gap-6">
                    <div className="flex-1 space-y-4">
                      {!isPreviewMode ? (
                        <select 
                          className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-black text-slate-800 outline-none focus:bg-white focus:border-indigo-400 transition-all"
                          value={item.serviceId}
                          onChange={e => {
                            const s = services.find(srv => srv.id === e.target.value);
                            if (s) {
                              const news = [...items];
                              news[idx].serviceId = s.id;
                              news[idx].sacCode = s.sacCode;
                              news[idx].rate = s.baseRate;
                              news[idx].gstRate = selectedFirm?.isGstRegistered ? s.gstRate : 0;
                              news[idx].description = s.name;
                              news[idx].customFieldValues = {};
                              setItems(news);
                              updateItem(idx, 'serviceId', s.id);
                            }
                          }}
                        >
                          <option value="">Select Service from Master...</option>
                          {services.map(s => <option key={s.id} value={s.id}>{s.name} (SAC: {s.sacCode})</option>)}
                        </select>
                      ) : (
                        <div>
                          <p className="font-black text-slate-800 uppercase text-lg leading-tight">{item.description}</p>
                          <p className="text-[10px] text-slate-400 font-bold uppercase mt-1">SAC: {item.sacCode}</p>
                        </div>
                      )}

                      {/* Custom Questions */}
                      {currentService && currentService.questions && currentService.questions.length > 0 && (
                        <div className={`grid grid-cols-1 md:grid-cols-2 gap-4 rounded-2xl border border-dashed p-5 ${isPreviewMode ? 'border-transparent bg-slate-50/50' : 'border-indigo-100 bg-indigo-50/30'}`}>
                          {currentService.questions.map(q => (
                            <div key={q.id} className="space-y-1">
                              <label className="text-[9px] font-black text-indigo-400 uppercase tracking-widest">{q.label}</label>
                              {!isPreviewMode ? (
                                q.type === 'dropdown' ? (
                                  <select 
                                    className="w-full p-2 bg-white border border-slate-200 rounded-xl text-xs font-bold outline-none"
                                    value={item.customFieldValues[q.id] || ''}
                                    onChange={e => updateCustomField(idx, q.id, e.target.value)}
                                  >
                                    <option value="">Choose...</option>
                                    {q.options.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                                  </select>
                                ) : (
                                  <input 
                                    type={q.type === 'number' ? 'number' : q.type === 'date' ? 'date' : 'text'}
                                    className="w-full p-2 bg-white border border-slate-200 rounded-xl text-xs font-bold outline-none"
                                    value={item.customFieldValues[q.id] || ''}
                                    onChange={e => updateCustomField(idx, q.id, e.target.value)}
                                  />
                                )
                              ) : (
                                <p className="font-bold text-slate-700 text-sm">{item.customFieldValues[q.id] || '--'}</p>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col md:flex-row gap-6 md:items-start pt-2">
                      <div className="w-full md:w-32 text-right">
                        {!isPreviewMode ? (
                          <>
                            <label className="md:hidden text-[9px] font-black text-slate-400 uppercase block mb-1">Fees</label>
                            <input 
                              type="number" 
                              className="w-full p-3 border-b-2 border-slate-100 rounded-xl text-right font-black text-slate-800 bg-slate-50 focus:bg-white focus:border-indigo-500 outline-none transition-all" 
                              value={item.rate} 
                              onChange={e => updateItem(idx, 'rate', parseFloat(e.target.value) || 0)} 
                            />
                          </>
                        ) : (
                          <p className="font-bold text-slate-800">₹{item.rate.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
                        )}
                      </div>
                      <div className="w-full md:w-20 text-center">
                        {!isPreviewMode ? (
                          <>
                            <label className="md:hidden text-[9px] font-black text-slate-400 uppercase block mb-1">Qty</label>
                            <input 
                              type="number" 
                              className="w-full p-3 border-b-2 border-slate-100 rounded-xl text-center font-black text-slate-800 bg-slate-50 focus:bg-white focus:border-indigo-500 outline-none transition-all" 
                              value={item.quantity} 
                              onChange={e => updateItem(idx, 'quantity', parseInt(e.target.value) || 1)} 
                            />
                          </>
                        ) : (
                          <p className="font-bold text-slate-800">{item.quantity}</p>
                        )}
                      </div>
                      <div className="w-full md:w-32 text-right">
                        {!isPreviewMode && <label className="md:hidden text-[9px] font-black text-slate-400 uppercase block mb-1">Taxable</label>}
                        <p className={`font-black text-lg text-slate-800 ${isPreviewMode ? 'pt-0 text-base' : 'pt-3'}`}>₹{item.taxableValue.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
                      </div>
                      {!isPreviewMode && (
                        <div className="pt-3">
                          <button onClick={() => setItems(items.filter((_, i) => i !== idx))} className="text-slate-300 hover:text-rose-500 p-2"><i className="fas fa-trash-alt"></i></button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {!isPreviewMode && (
            <button 
              onClick={addItem}
              className="w-full py-8 border-2 border-dashed border-slate-200 rounded-[2rem] text-slate-400 font-black uppercase text-xs tracking-widest hover:border-indigo-300 hover:text-indigo-600 hover:bg-indigo-50/30 transition-all flex flex-col items-center gap-2"
            >
              <i className="fas fa-plus-circle text-xl"></i> Add Professional Service
            </button>
          )}
        </div>

        {/* Footer: Payment & Totals */}
        <div className="mt-16 pt-12 border-t border-slate-100 flex flex-col lg:flex-row justify-between gap-12">
          <div className="flex-1 space-y-8">
            <div className={`p-6 rounded-3xl border ${isPreviewMode ? 'bg-white border-slate-200' : 'bg-slate-50 border-slate-200'}`}>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Amount in Words</label>
              <p className="text-sm font-black text-slate-700 italic">Rupees {numToWords(totalStats.total)}</p>
            </div>

            <div className="space-y-6">
                <div className="flex gap-8">
                    <div className="flex-1 space-y-4">
                        <label className="block text-[10px] font-black text-indigo-400 uppercase tracking-widest">Payment Information</label>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {selectedFirm?.bankAccounts.map(acc => (
                                <div key={acc.id} className="p-4 bg-white border border-slate-100 rounded-2xl space-y-1 text-[10px]">
                                    <p className="font-black text-slate-800 uppercase leading-none mb-1">{acc.bankName}</p>
                                    <p className="text-slate-500 font-bold">A/c: <span className="text-indigo-600 font-black">{acc.accountNo}</span></p>
                                    <p className="text-slate-500 font-bold">IFSC: <span className="text-indigo-600 font-black">{acc.ifsc}</span></p>
                                    <p className="text-[9px] text-slate-400 italic mt-1 truncate">Holder: {acc.holderName}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                    {selectedFirm?.upiQrCode && (
                        <div className="w-32">
                            <label className="block text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-2">UPI QR</label>
                            <div className="bg-white border rounded-2xl overflow-hidden aspect-square">
                                <img src={selectedFirm.upiQrCode} alt="UPI QR" className="w-full h-full object-contain p-2" />
                            </div>
                        </div>
                    )}
                </div>
            </div>

            <div className="text-[10px] text-slate-400 leading-relaxed font-medium max-w-lg">
              <p className="font-black uppercase text-[9px] mb-2 text-slate-500">Declaration:</p>
              I/We hereby certify that my/our registration certificate under the GST Act is in force on the date on which the sale of services specified in this tax invoice is made by me/us. Authorized signatory for {selectedFirm?.name}.
            </div>
          </div>

          <div className="w-full lg:w-[400px] space-y-6">
            <div className={`p-8 rounded-[2.5rem] space-y-4 relative overflow-hidden transition-all duration-500 ${isPreviewMode ? 'bg-slate-50 border border-slate-200' : 'bg-slate-900 text-white shadow-2xl'}`}>
              {!isPreviewMode && <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-indigo-500 to-emerald-500"></div>}
              
              <div className="flex justify-between items-center text-xs font-bold uppercase tracking-widest">
                <span className={isPreviewMode ? 'text-slate-400' : 'text-slate-400'}>Sub Total</span>
                <span className={isPreviewMode ? 'text-slate-800' : ''}>₹{totalStats.taxable.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
              </div>

              {selectedFirm?.isGstRegistered && (
                <div className={`space-y-3 pt-3 border-t ${isPreviewMode ? 'border-slate-200' : 'border-slate-800'}`}>
                  {totalStats.cgst > 0 && (
                    <div className="flex justify-between items-center text-xs font-bold uppercase tracking-widest">
                      <span className="text-slate-400">CGST</span>
                      <span className={isPreviewMode ? 'text-slate-800' : ''}>₹{totalStats.cgst.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                    </div>
                  )}
                  {totalStats.sgst > 0 && (
                    <div className="flex justify-between items-center text-xs font-bold uppercase tracking-widest">
                      <span className="text-slate-400">SGST</span>
                      <span className={isPreviewMode ? 'text-slate-800' : ''}>₹{totalStats.sgst.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                    </div>
                  )}
                  {totalStats.igst > 0 && (
                    <div className="flex justify-between items-center text-xs font-bold uppercase tracking-widest">
                      <span className="text-slate-400">IGST</span>
                      <span className={isPreviewMode ? 'text-slate-800' : ''}>₹{totalStats.igst.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                    </div>
                  )}
                </div>
              )}

              <div className={`flex justify-between items-center pt-5 border-t ${isPreviewMode ? 'border-slate-800' : 'border-slate-800'}`}>
                <span className={`text-sm font-black uppercase tracking-tighter ${isPreviewMode ? 'text-indigo-600' : 'text-indigo-400'}`}>Total Amount</span>
                <span className={`text-4xl font-black tabular-nums ${isPreviewMode ? 'text-slate-900' : ''}`}>₹{totalStats.total.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InvoiceGenerator;
