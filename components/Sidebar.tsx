
import React, { useState, useEffect } from 'react';
import { Section, FirmProfile } from '../types';
import { db } from '../db';

interface SidebarProps {
  activeSection: Section;
  onNavigate: (section: Section, sub?: string) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ activeSection, onNavigate }) => {
  const [expanded, setExpanded] = useState<string | null>(null);
  const [activeProfile, setActiveProfile] = useState<FirmProfile | null>(null);

  useEffect(() => {
    setActiveProfile(db.getActiveProfile());
  }, []);

  const toggleSub = (name: string) => {
    setExpanded(expanded === name ? null : name);
  };

  return (
    <div className="w-64 bg-slate-900 text-white h-full flex flex-col shadow-xl z-20 transition-all duration-300">
      <div className="p-6 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-indigo-600 rounded-lg flex items-center justify-center">
            <i className="fas fa-file-invoice-dollar text-xl"></i>
          </div>
          <span className="text-xl font-bold tracking-tight">FinVantage</span>
        </div>
        <p className="text-xs text-slate-400 mt-2 font-medium">CA Professional Suite</p>
      </div>

      <nav className="flex-1 mt-6 px-3 space-y-1 overflow-y-auto">
        {/* Dashboard */}
        <button
          onClick={() => onNavigate('dashboard')}
          className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
            activeSection === 'dashboard' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-900/50' : 'text-slate-400 hover:bg-slate-800 hover:text-white'
          }`}
        >
          <i className="fas fa-th-large w-5"></i>
          <span className="font-medium text-sm">Dashboard</span>
        </button>

        {/* Masters */}
        <div>
          <button
            onClick={() => toggleSub('masters')}
            className={`w-full flex items-center justify-between px-4 py-3 rounded-xl transition-colors ${
              activeSection === 'masters' ? 'text-white' : 'text-slate-400 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <div className="flex items-center gap-3">
              <i className="fas fa-database w-5"></i>
              <span className="font-medium text-sm">Masters</span>
            </div>
            <i className={`fas fa-chevron-right text-[10px] transition-transform ${expanded === 'masters' ? 'rotate-90' : ''}`}></i>
          </button>
          {expanded === 'masters' && (
            <div className="ml-9 mt-1 space-y-1">
              <button onClick={() => onNavigate('masters', 'clients')} className="w-full text-left px-4 py-2 text-xs text-slate-400 hover:text-white rounded-lg hover:bg-slate-800">Client Directory</button>
              <button onClick={() => onNavigate('masters', 'services')} className="w-full text-left px-4 py-2 text-xs text-slate-400 hover:text-white rounded-lg hover:bg-slate-800">Service Master</button>
              <button onClick={() => onNavigate('masters', 'profile')} className="w-full text-left px-4 py-2 text-xs text-slate-400 hover:text-white rounded-lg hover:bg-slate-800">Manage Firms</button>
            </div>
          )}
        </div>

        {/* Generating Invoice */}
        <button
          onClick={() => onNavigate('invoice')}
          className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
            activeSection === 'invoice' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-900/50' : 'text-slate-400 hover:bg-slate-800 hover:text-white'
          }`}
        >
          <i className="fas fa-plus-circle w-5"></i>
          <span className="font-medium text-sm">Generate Invoice</span>
        </button>

        {/* Reports */}
        <div>
          <button
            onClick={() => toggleSub('reports')}
            className={`w-full flex items-center justify-between px-4 py-3 rounded-xl transition-colors ${
              activeSection === 'reports' ? 'text-white' : 'text-slate-400 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <div className="flex items-center gap-3">
              <i className="fas fa-chart-bar w-5"></i>
              <span className="font-medium text-sm">Reports</span>
            </div>
            <i className={`fas fa-chevron-right text-[10px] transition-transform ${expanded === 'reports' ? 'rotate-90' : ''}`}></i>
          </button>
          {expanded === 'reports' && (
            <div className="ml-9 mt-1 space-y-1">
              <button onClick={() => onNavigate('reports', 'sales')} className="w-full text-left px-4 py-2 text-xs text-slate-400 hover:text-white rounded-lg hover:bg-slate-800">Sales Register</button>
              <button onClick={() => onNavigate('reports', 'gst')} className="w-full text-left px-4 py-2 text-xs text-slate-400 hover:text-white rounded-lg hover:bg-slate-800">GST Summary</button>
            </div>
          )}
        </div>
      </nav>

      <div className="p-4 bg-slate-800/50 m-3 rounded-2xl border border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 font-black">
             {activeProfile?.name.charAt(0)}
          </div>
          <div className="overflow-hidden">
            <p className="text-xs font-bold truncate text-slate-200">{activeProfile?.name}</p>
            <p className="text-[9px] text-slate-500 truncate uppercase font-black">FRN: {activeProfile?.frn}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;
