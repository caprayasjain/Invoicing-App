
import React, { useState, useEffect, useRef } from 'react';
import { MasterSubSection, Client, Service, ServiceQuestion, FirmProfile, AttributeType, RestartCycle, BankAccount } from '../types';
import { INDIAN_STATES } from '../constants';
import { db } from '../db';

const VALIDATION = {
  GSTIN: /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/,
  PAN: /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/,
  UDYAM: /^UDYAM-[A-Z]{2}-[0-9]{2}-[0-9]{7}$/,
  EMAIL: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  MOBILE: /^[6-9]\d{9}$/
};

interface MastersProps {
  initialSub?: MasterSubSection | 'database';
}

const Masters: React.FC<MastersProps> = ({ initialSub }) => {
  const [activeSub, setActiveSub] = useState<MasterSubSection | 'database'>(initialSub || 'clients');
  const [clients, setClients] = useState<Client[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [profiles, setProfiles] = useState<FirmProfile[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const qrInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (initialSub) setActiveSub(initialSub);
    setClients(db.getClients());
    setServices(db.getServices());
    setProfiles(db.getProfiles());
  }, [initialSub]);

  const [isClientModalOpen, setIsClientModalOpen] = useState(false);
  const [isServiceModalOpen, setIsServiceModalOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [editingService, setEditingService] = useState<Service | null>(null);
  const [editingProfile, setEditingProfile] = useState<FirmProfile | null>(null);

  // --- DB MANAGEMENT ---
  const handleExport = () => {
    const data = db.exportDatabase();
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `FinVantage_Backup_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const content = event.target?.result as string;
        if (db.importDatabase(content)) {
          alert("Database Restored Successfully! Refreshing...");
          window.location.reload();
        } else {
          alert("Invalid backup file.");
        }
      };
      reader.readAsText(file);
    }
  };

  // --- CLIENT LOGIC ---
  const validateClient = (client: Client) => {
    const errs: Record<string, string> = {};
    if (!client.name.trim()) errs.name = "Name is required";
    if (!client.address.trim()) errs.address = "Address is required";
    if (!client.city.trim()) errs.city = "City is required";
    if (!client.pincode.trim()) errs.pincode = "Pin code is required";
    if (client.pan && !VALIDATION.PAN.test(client.pan)) errs.pan = "Invalid PAN (e.g. ABCDE1234F)";
    if (client.isGstRegistered && !VALIDATION.GSTIN.test(client.gstin)) errs.gstin = "Invalid GSTIN format";
    if (client.isUdyamRegistered && !VALIDATION.UDYAM.test(client.udyamNo)) errs.udyamNo = "Invalid Udyam (UDYAM-XX-00-0000000)";
    client.emails.forEach((e, i) => { if (e && !VALIDATION.EMAIL.test(e)) errs[`email_${i}`] = "Invalid Email"; });
    client.phones.forEach((p, i) => { if (p && !VALIDATION.MOBILE.test(p)) errs[`phone_${i}`] = "Invalid Mobile (10 digits)"; });
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSaveClient = () => {
    if (editingClient && validateClient(editingClient)) {
      setClients(db.saveClient(editingClient));
      setIsClientModalOpen(false);
    }
  };

  const addField = (target: 'client' | 'profile', field: 'emails' | 'phones') => {
    if (target === 'client' && editingClient && editingClient[field].length < 3) {
      setEditingClient({ ...editingClient, [field]: [...editingClient[field], ''] });
    } else if (target === 'profile' && editingProfile && editingProfile[field].length < 3) {
      setEditingProfile({ ...editingProfile, [field]: [...editingProfile[field], ''] });
    }
  };

  const removeField = (target: 'client' | 'profile', field: 'emails' | 'phones', index: number) => {
    if (target === 'client' && editingClient && editingClient[field].length > 1) {
      setEditingClient({ ...editingClient, [field]: editingClient[field].filter((_, i) => i !== index) });
    } else if (target === 'profile' && editingProfile && editingProfile[field].length > 1) {
      setEditingProfile({ ...editingProfile, [field]: editingProfile[field].filter((_, i) => i !== index) });
    }
  };

  const updateField = (target: 'client' | 'profile', field: 'emails' | 'phones', index: number, value: string) => {
    if (target === 'client' && editingClient) {
      const newList = [...editingClient[field]];
      newList[index] = value;
      setEditingClient({ ...editingClient, [field]: newList });
    } else if (target === 'profile' && editingProfile) {
      const newList = [...editingProfile[field]];
      newList[index] = value;
      setEditingProfile({ ...editingProfile, [field]: newList });
    }
  };

  // --- SERVICE LOGIC ---
  const handleAddService = () => {
    setEditingService({ id: '', name: '', sacCode: '', baseRate: 0, gstRate: 18, questions: [] });
    setIsServiceModalOpen(true);
  };

  const handleSaveService = () => {
    if (editingService && editingService.name.trim()) {
      setServices(db.saveService(editingService));
      setIsServiceModalOpen(false);
    }
  };

  const addServiceQuestion = () => {
    if (editingService && editingService.questions.length < 10) {
      const newQuestion: ServiceQuestion = { id: Math.random().toString(36).substr(2, 9), label: '', type: 'text', options: [] };
      setEditingService({ ...editingService, questions: [...editingService.questions, newQuestion] });
    }
  };

  const removeServiceQuestion = (id: string) => {
    if (editingService) setEditingService({ ...editingService, questions: editingService.questions.filter(q => q.id !== id) });
  };

  const updateServiceQuestion = (id: string, updates: Partial<ServiceQuestion>) => {
    if (editingService) setEditingService({ ...editingService, questions: editingService.questions.map(q => q.id === id ? { ...q, ...updates } : q) });
  };

  // --- PROFILE BANK LOGIC ---
  const addBankAccount = () => {
    if (editingProfile && editingProfile.bankAccounts.length < 3) {
      const newAcc: BankAccount = {
        id: Math.random().toString(36).substr(2, 9),
        bankName: '',
        holderName: editingProfile.name,
        branch: '',
        ifsc: '',
        accountNo: '',
        accountType: 'Current'
      };
      setEditingProfile({ ...editingProfile, bankAccounts: [...editingProfile.bankAccounts, newAcc] });
    }
  };

  const removeBankAccount = (id: string) => {
    if (editingProfile) {
      setEditingProfile({ ...editingProfile, bankAccounts: editingProfile.bankAccounts.filter(b => b.id !== id) });
    }
  };

  const updateBankAccount = (id: string, updates: Partial<BankAccount>) => {
    if (editingProfile) {
      setEditingProfile({
        ...editingProfile,
        bankAccounts: editingProfile.bankAccounts.map(b => b.id === id ? { ...b, ...updates } : b)
      });
    }
  };

  const handleQrUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && editingProfile) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setEditingProfile({ ...editingProfile, upiQrCode: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  // --- PROFILE LOGIC ---
  const validateProfile = (profile: FirmProfile) => {
    const errs: Record<string, string> = {};
    if (!profile.name.trim()) errs.name = "Company Name is required";
    if (!profile.address.trim()) errs.address = "Address is required";
    if (!profile.city.trim()) errs.city = "City is required";
    if (!profile.pincode.trim()) errs.pincode = "Pin code is required";
    if (profile.pan && !VALIDATION.PAN.test(profile.pan)) errs.pan = "Invalid PAN (e.g. ABCDE1234F)";
    if (profile.isGstRegistered && !VALIDATION.GSTIN.test(profile.gstin)) errs.gstin = "Invalid GSTIN format";
    
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSaveProfile = () => {
    if (editingProfile && validateProfile(editingProfile)) {
      setProfiles(db.saveProfile(editingProfile));
      setIsProfileModalOpen(false);
    }
  };

  const renderDatabase = () => (
    <div className="max-w-2xl mx-auto space-y-8 py-10 animate-fadeIn">
      <div className="text-center">
        <div className="w-20 h-20 bg-indigo-100 rounded-full flex items-center justify-center mx-auto mb-6 text-indigo-600">
          <i className="fas fa-server text-3xl"></i>
        </div>
        <h2 className="text-2xl font-black text-slate-800 uppercase tracking-tight">Database Management</h2>
        <p className="text-slate-500 mt-2">Manage your app data, backups, and portability.</p>
      </div>

      <div className="grid grid-cols-1 gap-4">
        <button onClick={handleExport} className="p-8 bg-white border-2 border-slate-100 rounded-[2rem] flex items-center justify-between hover:border-indigo-500 hover:shadow-xl transition-all group">
          <div className="flex items-center gap-6">
            <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center text-xl group-hover:bg-emerald-600 group-hover:text-white transition-colors">
              <i className="fas fa-file-export"></i>
            </div>
            <div className="text-left">
              <p className="font-black text-slate-800 uppercase text-xs tracking-widest">Backup Database</p>
              <p className="text-xs text-slate-400 mt-1">Download all your records as a secure JSON file.</p>
            </div>
          </div>
          <i className="fas fa-chevron-right text-slate-300 group-hover:translate-x-1 transition-transform"></i>
        </button>

        <button onClick={() => fileInputRef.current?.click()} className="p-8 bg-white border-2 border-slate-100 rounded-[2rem] flex items-center justify-between hover:border-indigo-500 hover:shadow-xl transition-all group">
          <div className="flex items-center gap-6">
            <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center text-xl group-hover:bg-blue-600 group-hover:text-white transition-colors">
              <i className="fas fa-file-import"></i>
            </div>
            <div className="text-left">
              <p className="font-black text-slate-800 uppercase text-xs tracking-widest">Restore Database</p>
              <p className="text-xs text-slate-400 mt-1">Upload a previously saved JSON backup file.</p>
            </div>
          </div>
          <i className="fas fa-chevron-right text-slate-300 group-hover:translate-x-1 transition-transform"></i>
          <input type="file" ref={fileInputRef} hidden accept=".json" onChange={handleImport} />
        </button>

        <button onClick={() => confirm("WARNING: This will delete ALL data and reset the app. Are you sure?") && db.clearDatabase()} className="p-8 bg-rose-50 border-2 border-rose-100 rounded-[2rem] flex items-center justify-between hover:border-rose-500 hover:shadow-xl transition-all group">
          <div className="flex items-center gap-6">
            <div className="w-12 h-12 bg-rose-100 text-rose-600 rounded-2xl flex items-center justify-center text-xl group-hover:bg-rose-600 group-hover:text-white transition-colors">
              <i className="fas fa-trash-alt"></i>
            </div>
            <div className="text-left">
              <p className="font-black text-rose-800 uppercase text-xs tracking-widest">Factory Reset</p>
              <p className="text-xs text-rose-400 mt-1">Clear all local storage and start fresh.</p>
            </div>
          </div>
          <i className="fas fa-chevron-right text-rose-300 group-hover:translate-x-1 transition-transform"></i>
        </button>
      </div>
    </div>
  );

  const renderClients = () => (
    <div className="space-y-4 animate-fadeIn">
      <div className="flex justify-between items-center mb-6">
        <div><h2 className="text-xl font-bold text-slate-800">Client Directory</h2><p className="text-sm text-slate-500">Manage client master data.</p></div>
        <button onClick={() => { setEditingClient({ id: '', name: '', address: '', landmark: '', city: '', state: 'Maharashtra', pincode: '', emails: [''], phones: [''], pan: '', isGstRegistered: false, gstin: '', isUdyamRegistered: false, udyamNo: '' }); setErrors({}); setIsClientModalOpen(true); }} className="bg-indigo-600 text-white px-5 py-2.5 rounded-xl font-bold shadow-lg shadow-indigo-100"><i className="fas fa-plus mr-2"></i> Add Client</button>
      </div>
      <div className="bg-white rounded-2xl shadow-sm border overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-slate-50 border-b">
            <tr><th className="px-6 py-4 text-xs font-black text-slate-500 uppercase">Client Name</th><th className="px-6 py-4 text-xs font-black text-slate-500 uppercase">Statutory</th><th className="px-6 py-4 text-right text-xs font-black text-slate-500 uppercase">Actions</th></tr>
          </thead>
          <tbody className="divide-y">
            {clients.map(c => (
              <tr key={c.id} className="hover:bg-slate-50/50">
                <td className="px-6 py-4"><p className="font-bold text-slate-800">{c.name}</p><p className="text-xs text-slate-400">{c.city}, {c.state}</p></td>
                <td className="px-6 py-4"><div className="flex gap-2"><span className={`text-[9px] font-black px-2 py-0.5 rounded border ${c.isGstRegistered ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-50 text-slate-400'}`}>GST: {c.isGstRegistered ? 'YES' : 'NO'}</span><span className={`text-[9px] font-black px-2 py-0.5 rounded border ${c.isUdyamRegistered ? 'bg-blue-50 text-blue-700' : 'bg-slate-50 text-slate-400'}`}>MSME: {c.isUdyamRegistered ? 'YES' : 'NO'}</span></div></td>
                <td className="px-6 py-4 text-right"><button onClick={() => { setEditingClient({...c}); setErrors({}); setIsClientModalOpen(true); }} className="text-indigo-600 hover:text-indigo-900 mx-2"><i className="fas fa-edit"></i></button><button onClick={() => confirm('Delete client?') && setClients(db.deleteClient(c.id))} className="text-rose-400 hover:text-rose-600"><i className="fas fa-trash"></i></button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderServices = () => (
    <div className="space-y-4 animate-fadeIn">
      <div className="flex justify-between items-center mb-6">
        <div><h2 className="text-xl font-bold text-slate-800">Service Master</h2><p className="text-sm text-slate-500">Define your professional services.</p></div>
        <button onClick={handleAddService} className="bg-indigo-600 text-white px-5 py-2.5 rounded-xl font-bold shadow-lg shadow-indigo-100"><i className="fas fa-plus mr-2"></i> Add Service</button>
      </div>
      <div className="bg-white rounded-2xl shadow-sm border overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-slate-50 border-b">
            <tr><th className="px-6 py-4 text-xs font-black text-slate-500 uppercase">Service Name</th><th className="px-6 py-4 text-xs font-black text-slate-500 uppercase">SAC Code</th><th className="px-6 py-4 text-right text-xs font-black text-slate-500 uppercase">Actions</th></tr>
          </thead>
          <tbody className="divide-y">
            {services.map(s => (
              <tr key={s.id} className="hover:bg-slate-50/50">
                <td className="px-6 py-4 font-bold text-slate-800">{s.name}</td>
                <td className="px-6 py-4 text-slate-600 font-mono text-xs">{s.sacCode}</td>
                <td className="px-6 py-4 text-right"><button onClick={() => { setEditingService({...s, questions: s.questions || []}); setIsServiceModalOpen(true); }} className="text-indigo-600 hover:text-indigo-900 mx-2"><i className="fas fa-edit"></i></button><button onClick={() => confirm('Delete service?') && setServices(db.deleteService(s.id))} className="text-rose-400 hover:text-rose-600"><i className="fas fa-trash"></i></button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderProfile = () => (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex justify-between items-center">
        <div><h2 className="text-xl font-bold text-slate-800">Company Master</h2><p className="text-sm text-slate-500">Configure your professional firms.</p></div>
        <button onClick={() => { setEditingProfile({ id: '', name: '', frn: '', address: '', landmark: '', city: '', pincode: '', state: 'Maharashtra', country: 'India', phones: [''], emails: [''], website: '', pan: '', isUdyamRegistered: false, udyamNo: '', isGstRegistered: true, gstin: '', bankAccounts: [], upiQrCode: '', isDefault: false, invoicePrefix: '', invoiceSuffix: '', invoiceWidth: 3, restartCycle: 'yearly', lastInvoiceNumber: 0, addYearInBill: false, addMonthInBill: false }); setErrors({}); setIsProfileModalOpen(true); }} className="bg-indigo-600 text-white px-5 py-2.5 rounded-xl font-bold">Add Company</button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {profiles.map(p => (
          <div key={p.id} className="p-6 rounded-3xl border-2 border-slate-200 bg-white shadow-sm hover:border-indigo-200 transition-all">
            <h3 className="text-lg font-black text-slate-800">{p.name}</h3>
            <div className="mt-4 text-xs space-y-2">
              <p className="text-slate-500"><i className="fas fa-map-marker-alt mr-2 text-indigo-500"></i>{p.city}, {p.state}</p>
              <p className="text-slate-500"><i className="fas fa-barcode mr-2 text-indigo-500"></i>Series: <span className="font-mono text-indigo-600 font-bold">{p.invoicePrefix}{p.addYearInBill ? '2025/' : ''}{p.addMonthInBill ? '05/' : ''}[NUM]{p.invoiceSuffix}</span></p>
              <div className="flex gap-2 pt-2">
                <span className={`text-[9px] font-black px-2 py-0.5 rounded border ${p.isGstRegistered ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-50 text-slate-400'}`}>GST: {p.isGstRegistered ? 'YES' : 'NO'}</span>
                <span className={`text-[9px] font-black px-2 py-0.5 rounded border ${p.isUdyamRegistered ? 'bg-blue-50 text-blue-700' : 'bg-slate-50 text-slate-400'}`}>MSME: {p.isUdyamRegistered ? 'YES' : 'NO'}</span>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3"><button onClick={() => {setEditingProfile({...p, bankAccounts: p.bankAccounts || []}); setErrors({}); setIsProfileModalOpen(true);}} className="text-xs font-black text-indigo-600 hover:underline">Edit Company Details</button></div>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="flex flex-col h-full">
      <div className="flex border-b border-slate-200 mb-8 space-x-8">
        <button onClick={() => setActiveSub('clients')} className={`pb-4 px-2 text-xs font-black uppercase tracking-widest transition-all ${activeSub === 'clients' ? 'border-b-4 border-indigo-600 text-indigo-600' : 'text-slate-400 hover:text-slate-600'}`}>Clients</button>
        <button onClick={() => setActiveSub('services')} className={`pb-4 px-2 text-xs font-black uppercase tracking-widest transition-all ${activeSub === 'services' ? 'border-b-4 border-indigo-600 text-indigo-600' : 'text-slate-400 hover:text-slate-600'}`}>Services</button>
        <button onClick={() => setActiveSub('profile')} className={`pb-4 px-2 text-xs font-black uppercase tracking-widest transition-all ${activeSub === 'profile' ? 'border-b-4 border-indigo-600 text-indigo-600' : 'text-slate-400 hover:text-slate-600'}`}>My Companies</button>
        <button onClick={() => setActiveSub('database')} className={`pb-4 px-2 text-xs font-black uppercase tracking-widest transition-all ${activeSub === 'database' ? 'border-b-4 border-indigo-600 text-indigo-600' : 'text-slate-400 hover:text-slate-600'}`}>Database Management</button>
      </div>
      <div className="flex-1">
        {activeSub === 'clients' && renderClients()}
        {activeSub === 'services' && renderServices()}
        {activeSub === 'profile' && renderProfile()}
        {activeSub === 'database' && renderDatabase()}
      </div>

      {/* Client Modal */}
      {isClientModalOpen && editingClient && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-4xl max-h-[90vh] overflow-hidden shadow-2xl flex flex-col">
            <div className="px-8 py-6 border-b flex justify-between items-center bg-slate-50"><h3 className="text-xl font-black text-slate-800">Client Entry</h3><button onClick={() => setIsClientModalOpen(false)}><i className="fas fa-times"></i></button></div>
            <div className="flex-1 overflow-y-auto p-8 space-y-8">
              <div className="space-y-4">
                <h4 className="text-xs font-black uppercase text-indigo-600 tracking-widest border-b pb-2">Primary Details</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="col-span-2"><label className="text-[10px] font-black text-slate-400 uppercase">Client Name</label><input type="text" className={`w-full p-2 border rounded-xl bg-slate-50 ${errors.name ? 'border-rose-500' : ''}`} value={editingClient.name} onChange={e => setEditingClient({...editingClient, name: e.target.value})} />{errors.name && <p className="text-rose-500 text-[9px] mt-1 font-bold">{errors.name}</p>}</div>
                </div>
              </div>
              <div className="space-y-4">
                <h4 className="text-xs font-black uppercase text-indigo-600 tracking-widest border-b pb-2">Location Details</h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="col-span-2"><label className="text-[10px] font-black text-slate-400 uppercase">Address</label><input type="text" className={`w-full p-2 border rounded-xl ${errors.address ? 'border-rose-500' : ''}`} value={editingClient.address} onChange={e => setEditingClient({...editingClient, address: e.target.value})} />{errors.address && <p className="text-rose-500 text-[9px] mt-1 font-bold">{errors.address}</p>}</div>
                  <div><label className="text-[10px] font-black text-slate-400 uppercase">Landmark</label><input type="text" className="w-full p-2 border rounded-xl" value={editingClient.landmark} onChange={e => setEditingClient({...editingClient, landmark: e.target.value})} /></div>
                  <div><label className="text-[10px] font-black text-slate-400 uppercase">City</label><input type="text" className={`w-full p-2 border rounded-xl ${errors.city ? 'border-rose-500' : ''}`} value={editingClient.city} onChange={e => setEditingClient({...editingClient, city: e.target.value})} />{errors.city && <p className="text-rose-500 text-[9px] mt-1 font-bold">{errors.city}</p>}</div>
                  <div><label className="text-[10px] font-black text-slate-400 uppercase">State</label><select className="w-full p-2 border rounded-xl bg-white" value={editingClient.state} onChange={e => setEditingClient({...editingClient, state: e.target.value})}>{INDIAN_STATES.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
                  <div><label className="text-[10px] font-black text-slate-400 uppercase">Pin code</label><input type="text" maxLength={6} className={`w-full p-2 border rounded-xl ${errors.pincode ? 'border-rose-500' : ''}`} value={editingClient.pincode} onChange={e => setEditingClient({...editingClient, pincode: e.target.value.replace(/\D/g,'')})} />{errors.pincode && <p className="text-rose-500 text-[9px] mt-1 font-bold">{errors.pincode}</p>}</div>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                <div className="space-y-4">
                  <div className="flex justify-between items-center border-b pb-2"><h4 className="text-xs font-black uppercase text-indigo-600 tracking-widest">Email IDs (Max 3)</h4>{editingClient.emails.length < 3 && <button onClick={() => addField('client', 'emails')} className="text-[10px] font-black text-indigo-600 underline uppercase tracking-widest">+ Add</button>}</div>
                  {editingClient.emails.map((email, idx) => (
                    <div key={idx} className="flex gap-2 items-center"><div className="flex-1"><input type="email" placeholder={`Email ${idx + 1}`} className={`w-full p-2 border rounded-xl ${errors[`email_${idx}`] ? 'border-rose-500' : ''}`} value={email} onChange={e => updateField('client', 'emails', idx, e.target.value)} />{errors[`email_${idx}`] && <p className="text-rose-500 text-[9px] mt-1 font-bold">{errors[`email_${idx}`]}</p>}</div>{editingClient.emails.length > 1 && <button onClick={() => removeField('client', 'emails', idx)} className="text-rose-400 hover:text-rose-600"><i className="fas fa-minus-circle"></i></button>}</div>
                  ))}
                </div>
                <div className="space-y-4">
                  <div className="flex justify-between items-center border-b pb-2"><h4 className="text-xs font-black uppercase text-indigo-600 tracking-widest">Contact Nos (Max 3)</h4>{editingClient.phones.length < 3 && <button onClick={() => addField('client', 'phones')} className="text-[10px] font-black text-indigo-600 underline uppercase tracking-widest">+ Add</button>}</div>
                  {editingClient.phones.map((phone, idx) => (
                    <div key={idx} className="flex gap-2 items-center"><div className="flex-1"><input type="text" maxLength={10} placeholder={`Mobile ${idx + 1}`} className={`w-full p-2 border rounded-xl ${errors[`phone_${idx}`] ? 'border-rose-500' : ''}`} value={phone} onChange={e => updateField('client', 'phones', idx, e.target.value.replace(/\D/g,''))} />{errors[`phone_${idx}`] && <p className="text-rose-500 text-[9px] mt-1 font-bold">{errors[`phone_${idx}`]}</p>}</div>{editingClient.phones.length > 1 && <button onClick={() => removeField('client', 'phones', idx)} className="text-rose-400 hover:text-rose-600"><i className="fas fa-minus-circle"></i></button>}</div>
                  ))}
                </div>
              </div>
              <div className="space-y-4">
                <h4 className="text-xs font-black uppercase text-indigo-600 tracking-widest border-b pb-2">Statutory</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div><label className="text-[10px] font-black text-slate-400 uppercase">PAN No.</label><input type="text" maxLength={10} className={`w-full p-2 border rounded-xl font-mono ${errors.pan ? 'border-rose-500' : ''}`} value={editingClient.pan} onChange={e => setEditingClient({...editingClient, pan: e.target.value.toUpperCase()})} />{errors.pan && <p className="text-rose-500 text-[9px] mt-1 font-bold">{errors.pan}</p>}</div>
                  <div><label className="text-[10px] font-black text-slate-400 uppercase">GST Registered</label><select className="w-full p-2 border rounded-xl" value={editingClient.isGstRegistered ? 'yes' : 'no'} onChange={e => setEditingClient({...editingClient, isGstRegistered: e.target.value === 'yes'})}><option value="no">No</option><option value="yes">Yes</option></select></div>
                  {editingClient.isGstRegistered && (<div className="col-span-2"><label className="text-[10px] font-black text-slate-400 uppercase">GSTIN / UIN</label><input type="text" maxLength={15} className={`w-full p-2 border rounded-xl font-mono ${errors.gstin ? 'border-rose-500' : ''}`} value={editingClient.gstin} onChange={e => setEditingClient({...editingClient, gstin: e.target.value.toUpperCase()})} />{errors.gstin && <p className="text-rose-500 text-[9px] mt-1 font-bold">{errors.gstin}</p>}</div>)}
                  <div><label className="text-[10px] font-black text-slate-400 uppercase">Udyam Registered</label><select className="w-full p-2 border rounded-xl" value={editingClient.isUdyamRegistered ? 'yes' : 'no'} onChange={e => setEditingClient({...editingClient, isUdyamRegistered: e.target.value === 'yes'})}><option value="no">No</option><option value="yes">Yes</option></select></div>
                  {editingClient.isUdyamRegistered && (<div><label className="text-[10px] font-black text-slate-400 uppercase">Udyam No.</label><input type="text" className={`w-full p-2 border rounded-xl ${errors.udyamNo ? 'border-rose-500' : ''}`} value={editingClient.udyamNo} onChange={e => setEditingClient({...editingClient, udyamNo: e.target.value.toUpperCase()})} />{errors.udyamNo && <p className="text-rose-500 text-[9px] mt-1 font-bold">{errors.udyamNo}</p>}</div>)}
                </div>
              </div>
            </div>
            <div className="px-8 py-6 border-t bg-slate-50 flex justify-end gap-4"><button onClick={() => setIsClientModalOpen(false)} className="px-6 py-2 rounded-xl font-bold text-slate-500">Cancel</button><button onClick={handleSaveClient} className="px-10 py-2 bg-indigo-600 text-white rounded-xl font-black uppercase shadow-lg">Save Client</button></div>
          </div>
        </div>
      )}

      {/* Service Modal */}
      {isServiceModalOpen && editingService && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-4xl max-h-[90vh] overflow-hidden shadow-2xl flex flex-col">
            <div className="px-8 py-6 border-b flex justify-between items-center bg-slate-50">
              <h3 className="text-xl font-black text-slate-800">Professional Service Master</h3>
              <button onClick={() => setIsServiceModalOpen(false)} className="text-slate-400 hover:text-slate-600"><i className="fas fa-times text-xl"></i></button>
            </div>
            <div className="flex-1 overflow-y-auto p-8 space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="md:col-span-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase">Service Name</label>
                  <input type="text" className="w-full p-2 border rounded-xl bg-slate-50 font-bold" value={editingService.name} onChange={e => setEditingService({ ...editingService, name: e.target.value })} />
                </div>
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase">SAC Code</label>
                  <input type="text" className="w-full p-2 border rounded-xl bg-slate-50 font-mono" value={editingService.sacCode} onChange={e => setEditingService({ ...editingService, sacCode: e.target.value })} />
                </div>
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase">GST Rate %</label>
                  <select className="w-full p-2 border rounded-xl bg-white" value={editingService.gstRate} onChange={e => setEditingService({ ...editingService, gstRate: Number(e.target.value) })}>
                    <option value="0">0% (Exempt)</option>
                    <option value="5">5%</option>
                    <option value="12">12%</option>
                    <option value="18">18%</option>
                    <option value="28">28%</option>
                  </select>
                </div>
              </div>
              <div className="space-y-4">
                <div className="flex justify-between items-center border-b pb-2">
                  <h4 className="text-xs font-black uppercase text-indigo-600 tracking-widest">Description Questions (Max 10)</h4>
                  {editingService.questions.length < 10 && (
                    <button onClick={addServiceQuestion} className="text-[10px] font-black text-indigo-600 underline uppercase tracking-widest">+ Add Question</button>
                  )}
                </div>
                {editingService.questions.length === 0 ? (
                  <p className="text-sm text-slate-400 italic py-4">No custom description fields defined.</p>
                ) : (
                  <div className="space-y-4">
                    {editingService.questions.map((q) => (
                      <div key={q.id} className="p-4 bg-slate-50 border rounded-2xl border-slate-200 grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
                        <div className="md:col-span-5"><label className="text-[9px] font-black text-slate-400 uppercase">Question / Label</label><input type="text" placeholder="e.g. Financial Year" className="w-full p-2 border rounded-lg text-sm bg-white" value={q.label} onChange={e => updateServiceQuestion(q.id, { label: e.target.value })} /></div>
                        <div className="md:col-span-2"><label className="text-[9px] font-black text-slate-400 uppercase">Field Type</label><select className="w-full p-2 border rounded-lg text-sm bg-white" value={q.type} onChange={e => updateServiceQuestion(q.id, { type: e.target.value as AttributeType })}><option value="text">Text Box</option><option value="number">Numeric</option><option value="date">Date Picker</option><option value="dropdown">Drop Down</option></select></div>
                        <div className="md:col-span-4">{q.type === 'dropdown' ? (<div><label className="text-[9px] font-black text-slate-400 uppercase">Options (Comma separated)</label><input type="text" placeholder="e.g. 2024-25, 2025-26" className="w-full p-2 border rounded-lg text-sm bg-white" value={q.options.join(', ')} onChange={e => updateServiceQuestion(q.id, { options: e.target.value.split(',').map(o => o.trim()) })} /></div>) : (<div className="h-full flex items-center"><span className="text-[9px] text-slate-400 font-bold uppercase italic">Standard input field</span></div>)}</div>
                        <div className="md:col-span-1 text-right"><button onClick={() => removeServiceQuestion(q.id)} className="text-rose-400 hover:text-rose-600"><i className="fas fa-trash-alt"></i></button></div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <div className="px-8 py-6 border-t bg-slate-50 flex justify-end gap-4"><button onClick={() => setIsServiceModalOpen(false)} className="px-6 py-2 rounded-xl font-bold text-slate-500">Cancel</button><button onClick={handleSaveService} className="px-10 py-2 bg-indigo-600 text-white rounded-xl font-black uppercase shadow-lg">Save Service Master</button></div>
          </div>
        </div>
      )}

      {/* Profile/Company Modal */}
      {isProfileModalOpen && editingProfile && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-5xl max-h-[90vh] overflow-hidden shadow-2xl flex flex-col animate-fadeIn">
            <div className="px-8 py-6 bg-slate-50 border-b flex justify-between items-center"><h3 className="text-xl font-black text-slate-800">Company Master Configuration</h3><button onClick={() => setIsProfileModalOpen(false)}><i className="fas fa-times text-xl text-slate-400 hover:text-slate-600"></i></button></div>
            <div className="flex-1 overflow-y-auto p-8 space-y-10">
               
               {/* 1. Basic Info */}
               <section className="space-y-6">
                 <h4 className="text-xs font-black uppercase text-indigo-600 tracking-widest border-b pb-2 flex items-center gap-2"><i className="fas fa-building"></i> Basic Company Information</h4>
                 <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    <div className="md:col-span-2 lg:col-span-2"><label className="text-[10px] font-black text-slate-400 uppercase">Company Name</label><input type="text" className={`w-full p-2 border rounded-xl bg-slate-50 font-bold ${errors.name ? 'border-rose-500' : ''}`} value={editingProfile.name} onChange={e => setEditingProfile({...editingProfile, name: e.target.value})} />{errors.name && <p className="text-rose-500 text-[9px] mt-1 font-bold">{errors.name}</p>}</div>
                    <div><label className="text-[10px] font-black text-slate-400 uppercase">Website</label><input type="text" placeholder="www.example.com" className="w-full p-2 border rounded-xl bg-slate-50" value={editingProfile.website} onChange={e => setEditingProfile({...editingProfile, website: e.target.value})} /></div>
                    <div className="md:col-span-2"><label className="text-[10px] font-black text-slate-400 uppercase">Address</label><input type="text" className={`w-full p-2 border rounded-xl bg-slate-50 ${errors.address ? 'border-rose-500' : ''}`} value={editingProfile.address} onChange={e => setEditingProfile({...editingProfile, address: e.target.value})} />{errors.address && <p className="text-rose-500 text-[9px] mt-1 font-bold">{errors.address}</p>}</div>
                    <div><label className="text-[10px] font-black text-slate-400 uppercase">Landmark</label><input type="text" className="w-full p-2 border rounded-xl bg-slate-50" value={editingProfile.landmark} onChange={e => setEditingProfile({...editingProfile, landmark: e.target.value})} /></div>
                    <div><label className="text-[10px] font-black text-slate-400 uppercase">City</label><input type="text" className={`w-full p-2 border rounded-xl bg-slate-50 ${errors.city ? 'border-rose-500' : ''}`} value={editingProfile.city} onChange={e => setEditingProfile({...editingProfile, city: e.target.value})} />{errors.city && <p className="text-rose-500 text-[9px] mt-1 font-bold">{errors.city}</p>}</div>
                    <div><label className="text-[10px] font-black text-slate-400 uppercase">Pin Code</label><input type="text" maxLength={6} className={`w-full p-2 border rounded-xl bg-slate-50 ${errors.pincode ? 'border-rose-500' : ''}`} value={editingProfile.pincode} onChange={e => setEditingProfile({...editingProfile, pincode: e.target.value.replace(/\D/g,'')})} />{errors.pincode && <p className="text-rose-500 text-[9px] mt-1 font-bold">{errors.pincode}</p>}</div>
                    <div><label className="text-[10px] font-black text-slate-400 uppercase">State</label><select className="w-full p-2 border rounded-xl bg-white" value={editingProfile.state} onChange={e => setEditingProfile({...editingProfile, state: e.target.value})}>{INDIAN_STATES.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
                    <div><label className="text-[10px] font-black text-slate-400 uppercase">Country</label><input type="text" className="w-full p-2 border rounded-xl bg-slate-50" value={editingProfile.country} onChange={e => setEditingProfile({...editingProfile, country: e.target.value})} /></div>
                 </div>
               </section>

               {/* 2. Communication & UPI */}
               <section className="grid grid-cols-1 lg:grid-cols-12 gap-12">
                 <div className="lg:col-span-8 space-y-10">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      <div className="space-y-4">
                        <div className="flex justify-between items-center border-b pb-2"><h4 className="text-xs font-black uppercase text-indigo-600 tracking-widest flex items-center gap-2"><i className="fas fa-envelope"></i> Email IDs (Max 3)</h4>{editingProfile.emails.length < 3 && <button onClick={() => addField('profile', 'emails')} className="text-[10px] font-black text-indigo-600 underline uppercase tracking-widest">+ Add</button>}</div>
                        {editingProfile.emails.map((email, idx) => (
                          <div key={idx} className="flex gap-2 items-center"><div className="flex-1"><input type="email" placeholder={`Email ID ${idx + 1}`} className={`w-full p-2 border rounded-xl bg-slate-50 ${errors[`p_email_${idx}`] ? 'border-rose-500' : ''}`} value={email} onChange={e => updateField('profile', 'emails', idx, e.target.value)} />{errors[`p_email_${idx}`] && <p className="text-rose-500 text-[9px] mt-1 font-bold">{errors[`p_email_${idx}`]}</p>}</div>{editingProfile.emails.length > 1 && <button onClick={() => removeField('profile', 'emails', idx)} className="text-rose-400 hover:text-rose-600"><i className="fas fa-minus-circle"></i></button>}</div>
                        ))}
                      </div>
                      <div className="space-y-4">
                        <div className="flex justify-between items-center border-b pb-2"><h4 className="text-xs font-black uppercase text-indigo-600 tracking-widest flex items-center gap-2"><i className="fas fa-phone"></i> Contact Details (Max 3)</h4>{editingProfile.phones.length < 3 && <button onClick={() => addField('profile', 'phones')} className="text-[10px] font-black text-indigo-600 underline uppercase tracking-widest">+ Add</button>}</div>
                        {editingProfile.phones.map((phone, idx) => (
                          <div key={idx} className="flex gap-2 items-center"><div className="flex-1"><input type="text" maxLength={10} placeholder={`Mobile No ${idx + 1}`} className={`w-full p-2 border rounded-xl bg-slate-50 ${errors[`p_phone_${idx}`] ? 'border-rose-500' : ''}`} value={phone} onChange={e => updateField('profile', 'phones', idx, e.target.value.replace(/\D/g,''))} />{errors[`p_phone_${idx}`] && <p className="text-rose-500 text-[9px] mt-1 font-bold">{errors[`p_phone_${idx}`]}</p>}</div>{editingProfile.phones.length > 1 && <button onClick={() => removeField('profile', 'phones', idx)} className="text-rose-400 hover:text-rose-600"><i className="fas fa-minus-circle"></i></button>}</div>
                        ))}
                      </div>
                    </div>
                 </div>
                 <div className="lg:col-span-4 bg-slate-50 p-6 rounded-3xl border border-slate-200">
                    <h4 className="text-xs font-black uppercase text-slate-400 tracking-widest mb-4 flex items-center gap-2"><i className="fas fa-qrcode"></i> UPI Payment QR Code</h4>
                    <div className="aspect-square bg-white border-2 border-dashed border-slate-300 rounded-2xl flex items-center justify-center overflow-hidden relative group">
                      {editingProfile.upiQrCode ? (
                        <>
                          <img src={editingProfile.upiQrCode} alt="UPI QR" className="w-full h-full object-contain p-4" />
                          <button onClick={() => setEditingProfile({...editingProfile, upiQrCode: ''})} className="absolute top-2 right-2 bg-rose-500 text-white w-8 h-8 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"><i className="fas fa-trash-alt"></i></button>
                        </>
                      ) : (
                        <button onClick={() => qrInputRef.current?.click()} className="flex flex-col items-center gap-2 text-slate-400 hover:text-indigo-600 transition-colors">
                          <i className="fas fa-cloud-upload-alt text-3xl"></i>
                          <span className="text-[10px] font-black uppercase tracking-widest">Upload QR Image</span>
                        </button>
                      )}
                      <input type="file" hidden ref={qrInputRef} accept="image/*" onChange={handleQrUpload} />
                    </div>
                 </div>
               </section>

               {/* 3. Statutory */}
               <section className="space-y-6 bg-slate-50 p-6 rounded-3xl border border-dashed border-slate-200">
                 <h4 className="text-xs font-black uppercase text-indigo-600 tracking-widest flex items-center gap-2"><i className="fas fa-gavel"></i> Statutory & Regulatory Details</h4>
                 <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    <div><label className="text-[10px] font-black text-slate-400 uppercase">PAN No.</label><input type="text" maxLength={10} className={`w-full p-2 border rounded-xl font-mono bg-white ${errors.pan ? 'border-rose-500' : ''}`} value={editingProfile.pan} onChange={e => setEditingProfile({...editingProfile, pan: e.target.value.toUpperCase()})} />{errors.pan && <p className="text-rose-500 text-[9px] mt-1 font-bold">{errors.pan}</p>}</div>
                    <div><label className="text-[10px] font-black text-slate-400 uppercase">MSME Udyam Registered?</label><select className="w-full p-2 border rounded-xl bg-white font-bold" value={editingProfile.isUdyamRegistered ? 'yes' : 'no'} onChange={e => setEditingProfile({...editingProfile, isUdyamRegistered: e.target.value === 'yes'})}><option value="no">No</option><option value="yes">Yes</option></select></div>
                    {editingProfile.isUdyamRegistered && (<div><label className="text-[10px] font-black text-slate-400 uppercase">Udyam No.</label><input type="text" placeholder="UDYAM-XX-00-0000000" className={`w-full p-2 border rounded-xl bg-white font-mono ${errors.udyamNo ? 'border-rose-500' : ''}`} value={editingProfile.udyamNo} onChange={e => setEditingProfile({...editingProfile, udyamNo: e.target.value.toUpperCase()})} />{errors.udyamNo && <p className="text-rose-500 text-[9px] mt-1 font-bold">{errors.udyamNo}</p>}</div>)}
                    <div><label className="text-[10px] font-black text-slate-400 uppercase">GSTIN Registered?</label><select className="w-full p-2 border rounded-xl bg-white font-bold" value={editingProfile.isGstRegistered ? 'yes' : 'no'} onChange={e => setEditingProfile({...editingProfile, isGstRegistered: e.target.value === 'yes'})}><option value="no">No</option><option value="yes">Yes</option></select></div>
                    {editingProfile.isGstRegistered && (<div><label className="text-[10px] font-black text-slate-400 uppercase">GSTIN / UIN</label><input type="text" maxLength={15} className={`w-full p-2 border rounded-xl bg-white font-mono ${errors.gstin ? 'border-rose-500' : ''}`} value={editingProfile.gstin} onChange={e => setEditingProfile({...editingProfile, gstin: e.target.value.toUpperCase()})} />{errors.gstin && <p className="text-rose-500 text-[9px] mt-1 font-bold">{errors.gstin}</p>}</div>)}
                 </div>
               </section>

               {/* 4. Bank Accounts */}
               <section className="space-y-6">
                 <div className="flex justify-between items-center border-b pb-2">
                    <h4 className="text-xs font-black uppercase text-indigo-600 tracking-widest flex items-center gap-2"><i className="fas fa-university"></i> Bank Account Details (Max 3)</h4>
                    {editingProfile.bankAccounts.length < 3 && (
                        <button onClick={addBankAccount} className="text-[10px] font-black text-indigo-600 underline uppercase tracking-widest">+ Add Bank Account</button>
                    )}
                 </div>
                 <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                    {editingProfile.bankAccounts.map((acc, idx) => (
                        <div key={acc.id} className="p-6 bg-white border-2 border-slate-200 rounded-3xl relative group">
                            <button onClick={() => removeBankAccount(acc.id)} className="absolute -top-2 -right-2 bg-rose-500 text-white w-8 h-8 rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-opacity"><i className="fas fa-times"></i></button>
                            <div className="space-y-4">
                                <div><label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Bank Name</label><input type="text" className="w-full p-2 border-b font-bold outline-none focus:border-indigo-600 bg-transparent" value={acc.bankName} onChange={e => updateBankAccount(acc.id, { bankName: e.target.value })} /></div>
                                <div><label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Account Holder Name</label><input type="text" className="w-full p-2 border-b font-bold outline-none focus:border-indigo-600 bg-transparent" value={acc.holderName} onChange={e => updateBankAccount(acc.id, { holderName: e.target.value })} /></div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div><label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Branch</label><input type="text" className="w-full p-2 border-b font-bold outline-none focus:border-indigo-600 bg-transparent" value={acc.branch} onChange={e => updateBankAccount(acc.id, { branch: e.target.value })} /></div>
                                    <div><label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">IFSC Code</label><input type="text" className="w-full p-2 border-b font-mono font-bold outline-none focus:border-indigo-600 bg-transparent" value={acc.ifsc} onChange={e => updateBankAccount(acc.id, { ifsc: e.target.value.toUpperCase() })} /></div>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div><label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Account No.</label><input type="text" className="w-full p-2 border-b font-mono font-bold outline-none focus:border-indigo-600 bg-transparent" value={acc.accountNo} onChange={e => updateBankAccount(acc.id, { accountNo: e.target.value })} /></div>
                                    <div><label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Type</label><select className="w-full p-2 border-b font-bold outline-none focus:border-indigo-600 bg-transparent" value={acc.accountType} onChange={e => updateBankAccount(acc.id, { accountType: e.target.value as any })}>
                                        <option value="Savings">Savings</option><option value="Current">Current</option><option value="OD">OD</option><option value="CC">CC</option>
                                    </select></div>
                                </div>
                            </div>
                        </div>
                    ))}
                 </div>
               </section>

               {/* 5. Invoice Config */}
               <section className="space-y-6">
                 <h4 className="text-xs font-black uppercase text-indigo-600 tracking-widest border-b pb-2 flex items-center gap-2"><i className="fas fa-cog"></i> Bill Number Series Configuration</h4>
                 <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    <div className="lg:col-span-2"><label className="text-[10px] font-black text-slate-400 uppercase">Prefix</label><input type="text" placeholder="e.g. RKA/" className="w-full p-2 border rounded-xl bg-slate-50 font-mono" value={editingProfile.invoicePrefix} onChange={e => setEditingProfile({...editingProfile, invoicePrefix: e.target.value})} /></div>
                    <div><label className="text-[10px] font-black text-slate-400 uppercase">Suffix</label><input type="text" placeholder="e.g. /TAX" className="w-full p-2 border rounded-xl bg-slate-50 font-mono" value={editingProfile.invoiceSuffix} onChange={e => setEditingProfile({...editingProfile, invoiceSuffix: e.target.value})} /></div>
                    <div><label className="text-[10px] font-black text-slate-400 uppercase">Numerical Part Width</label><input type="number" min={1} max={10} className="w-full p-2 border rounded-xl bg-slate-50 font-bold" value={editingProfile.invoiceWidth} onChange={e => setEditingProfile({...editingProfile, invoiceWidth: parseInt(e.target.value) || 1})} /></div>
                    <div><label className="text-[10px] font-black text-slate-400 uppercase">Restart Cycle</label><select className="w-full p-2 border rounded-xl bg-white font-bold" value={editingProfile.restartCycle} onChange={e => setEditingProfile({...editingProfile, restartCycle: e.target.value as RestartCycle})}><option value="none">Never</option><option value="daily">Daily</option><option value="monthly">Monthly</option><option value="yearly">Yearly</option></select></div>
                    
                    <div><label className="text-[10px] font-black text-slate-400 uppercase">Want to add year in Bill No.?</label><select className="w-full p-2 border rounded-xl bg-white font-bold" value={editingProfile.addYearInBill ? 'yes' : 'no'} onChange={e => setEditingProfile({...editingProfile, addYearInBill: e.target.value === 'yes'})}><option value="no">No</option><option value="yes">Yes</option></select></div>
                    <div><label className="text-[10px] font-black text-slate-400 uppercase">Want to add month in Bill No.?</label><select className="w-full p-2 border rounded-xl bg-white font-bold" value={editingProfile.addMonthInBill ? 'yes' : 'no'} onChange={e => setEditingProfile({...editingProfile, addMonthInBill: e.target.value === 'yes'})}><option value="no">No</option><option value="yes">Yes</option></select></div>
                 </div>
               </section>
            </div>
            <div className="px-8 py-6 bg-slate-50 border-t flex justify-end gap-4"><button onClick={() => setIsProfileModalOpen(false)} className="px-6 py-2 rounded-xl font-bold text-slate-500">Cancel</button><button onClick={handleSaveProfile} className="px-10 py-2 bg-indigo-600 text-white rounded-xl font-black uppercase shadow-lg shadow-indigo-100">Save Company Profile</button></div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Masters;
