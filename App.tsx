
import React, { useState } from 'react';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Dashboard from './components/Dashboard';
import Masters from './components/Masters';
import InvoiceGenerator from './components/InvoiceGenerator';
import Reports from './components/Reports';
import { Section, MasterSubSection, ReportSubSection } from './types';

const App: React.FC = () => {
  const [activeSection, setActiveSection] = useState<Section>('dashboard');
  const [activeSubSection, setActiveSubSection] = useState<string>('');

  const renderContent = () => {
    switch (activeSection) {
      case 'dashboard':
        return <Dashboard />;
      case 'masters':
        return <Masters initialSub={activeSubSection as MasterSubSection} />;
      case 'invoice':
        return <InvoiceGenerator />;
      case 'reports':
        return <Reports initialSub={activeSubSection as ReportSubSection} />;
      default:
        return <Dashboard />;
    }
  };

  const handleNavigate = (section: Section, sub?: string) => {
    setActiveSection(section);
    setActiveSubSection(sub || '');
  };

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">
      <Sidebar activeSection={activeSection} onNavigate={handleNavigate} />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header activeSection={activeSection} />
        <main className="flex-1 overflow-y-auto p-4 md:p-8">
          {renderContent()}
        </main>
      </div>
    </div>
  );
};

export default App;
