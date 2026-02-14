
import React from 'react';
import { Section } from '../types';

interface HeaderProps {
  activeSection: Section;
}

const Header: React.FC<HeaderProps> = ({ activeSection }) => {
  const getTitle = () => {
    switch (activeSection) {
      case 'dashboard': return 'Dashboard Overview';
      case 'masters': return 'Manage Masters';
      case 'invoice': return 'Create Tax Invoice';
      case 'reports': return 'Financial Reports';
      default: return 'FinVantage';
    }
  };

  return (
    <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-8 z-10">
      <h1 className="text-xl font-bold text-slate-800 uppercase tracking-tight">{getTitle()}</h1>
      
      <div className="flex items-center gap-4">
        <button className="p-2 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all">
          <i className="fas fa-bell"></i>
        </button>
        <div className="h-8 w-px bg-slate-200"></div>
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-slate-600">FY 2024-25</span>
          <i className="fas fa-calendar-alt text-slate-400"></i>
        </div>
      </div>
    </header>
  );
};

export default Header;
