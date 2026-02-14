
import { Client, Service, Invoice, FirmProfile } from './types';
import { MOCK_CLIENTS, MOCK_SERVICES } from './constants';

const KEYS = {
  CLIENTS: 'finvantage_clients',
  SERVICES: 'finvantage_services',
  INVOICES: 'finvantage_invoices',
  PROFILES: 'finvantage_profiles',
  ACTIVE_PROFILE_ID: 'finvantage_active_profile_id'
};

const MOCK_PROFILES: FirmProfile[] = [
  {
    id: 'p1',
    name: 'R. Kumar & Associates',
    frn: '123456W',
    address: 'Suite 502, Skyline Towers, Andheri East',
    landmark: 'Behind Mittal Estate',
    city: 'Mumbai',
    pincode: '400069',
    state: 'Maharashtra',
    country: 'India',
    phones: ['9876543210'],
    emails: ['rkumar@example.com'],
    website: 'www.rkumarca.com',
    pan: 'AAAAA1111A',
    isUdyamRegistered: true,
    udyamNo: 'UDYAM-MH-12-0000001',
    isGstRegistered: true,
    gstin: '27AAAAA1111A1Z5',
    bankAccounts: [
      {
        id: 'b1',
        bankName: 'HDFC Bank Ltd',
        holderName: 'R. Kumar & Associates',
        branch: 'Andheri East',
        ifsc: 'HDFC0001234',
        accountNo: '50100023456789',
        accountType: 'Current'
      }
    ],
    isDefault: true,
    invoicePrefix: 'RKA/',
    invoiceSuffix: '',
    invoiceWidth: 3,
    restartCycle: 'yearly',
    lastInvoiceNumber: 0,
    addYearInBill: true,
    addMonthInBill: false
  }
];

export const db = {
  init: () => {
    if (!localStorage.getItem(KEYS.CLIENTS)) {
      localStorage.setItem(KEYS.CLIENTS, JSON.stringify(MOCK_CLIENTS));
    }
    if (!localStorage.getItem(KEYS.SERVICES)) {
      localStorage.setItem(KEYS.SERVICES, JSON.stringify(MOCK_SERVICES));
    }
    if (!localStorage.getItem(KEYS.INVOICES)) {
      localStorage.setItem(KEYS.INVOICES, JSON.stringify([]));
    }
    if (!localStorage.getItem(KEYS.PROFILES)) {
      localStorage.setItem(KEYS.PROFILES, JSON.stringify(MOCK_PROFILES));
      localStorage.setItem(KEYS.ACTIVE_PROFILE_ID, 'p1');
    }
  },

  // Database Management
  exportDatabase: () => {
    const data = {
      clients: db.getClients(),
      services: db.getServices(),
      invoices: db.getInvoices(),
      profiles: db.getProfiles()
    };
    return JSON.stringify(data, null, 2);
  },

  importDatabase: (jsonString: string) => {
    try {
      const data = JSON.parse(jsonString);
      if (data.clients) localStorage.setItem(KEYS.CLIENTS, JSON.stringify(data.clients));
      if (data.services) localStorage.setItem(KEYS.SERVICES, JSON.stringify(data.services));
      if (data.invoices) localStorage.setItem(KEYS.INVOICES, JSON.stringify(data.invoices));
      if (data.profiles) localStorage.setItem(KEYS.PROFILES, JSON.stringify(data.profiles));
      return true;
    } catch (e) {
      console.error("Import failed", e);
      return false;
    }
  },

  clearDatabase: () => {
    localStorage.clear();
    window.location.reload();
  },

  // Profiles
  getProfiles: (): FirmProfile[] => JSON.parse(localStorage.getItem(KEYS.PROFILES) || '[]'),
  saveProfile: (profile: FirmProfile) => {
    const profiles = db.getProfiles();
    const existingIndex = profiles.findIndex(p => p.id === profile.id);
    if (existingIndex > -1) {
      profiles[existingIndex] = profile;
    } else {
      profile.id = Math.random().toString(36).substr(2, 9);
      profiles.push(profile);
    }
    localStorage.setItem(KEYS.PROFILES, JSON.stringify(profiles));
    return profiles;
  },
  getActiveProfile: (): FirmProfile => {
    const profiles = db.getProfiles();
    const activeId = localStorage.getItem(KEYS.ACTIVE_PROFILE_ID);
    return profiles.find(p => p.id === activeId) || profiles[0];
  },

  // Clients
  getClients: (): Client[] => JSON.parse(localStorage.getItem(KEYS.CLIENTS) || '[]'),
  saveClient: (client: Client) => {
    const clients = db.getClients();
    const existingIndex = clients.findIndex(c => c.id === client.id);
    if (existingIndex > -1) {
      clients[existingIndex] = client;
    } else {
      client.id = Math.random().toString(36).substr(2, 9);
      clients.push(client);
    }
    localStorage.setItem(KEYS.CLIENTS, JSON.stringify(clients));
    return clients;
  },
  deleteClient: (id: string) => {
    const clients = db.getClients().filter(c => c.id !== id);
    localStorage.setItem(KEYS.CLIENTS, JSON.stringify(clients));
    return clients;
  },

  // Services
  getServices: (): Service[] => JSON.parse(localStorage.getItem(KEYS.SERVICES) || '[]'),
  saveService: (service: Service) => {
    const services = db.getServices();
    const existingIndex = services.findIndex(s => s.id === service.id);
    if (existingIndex > -1) {
      services[existingIndex] = service;
    } else {
      service.id = Math.random().toString(36).substr(2, 9);
      services.push(service);
    }
    localStorage.setItem(KEYS.SERVICES, JSON.stringify(services));
    return services;
  },
  deleteService: (id: string) => {
    const services = db.getServices().filter(s => s.id !== id);
    localStorage.setItem(KEYS.SERVICES, JSON.stringify(services));
    return services;
  },

  // Invoices
  getInvoices: (): Invoice[] => JSON.parse(localStorage.getItem(KEYS.INVOICES) || '[]'),
  saveInvoice: (invoice: Invoice) => {
    const invoices = db.getInvoices();
    invoice.id = Math.random().toString(36).substr(2, 9);
    invoices.push(invoice);
    localStorage.setItem(KEYS.INVOICES, JSON.stringify(invoices));
    
    // Increment firm sequence
    const profiles = db.getProfiles();
    const profileIdx = profiles.findIndex(p => p.id === invoice.firmId);
    if (profileIdx > -1) {
      profiles[profileIdx].lastInvoiceNumber += 1;
      localStorage.setItem(KEYS.PROFILES, JSON.stringify(profiles));
    }
    return invoices;
  }
};
