
export type Section = 'dashboard' | 'masters' | 'invoice' | 'reports';
export type MasterSubSection = 'clients' | 'services' | 'profile';
export type ReportSubSection = 'sales' | 'gst' | 'outstanding';

export type AttributeType = 'text' | 'dropdown' | 'date' | 'number';

export interface ServiceQuestion {
  id: string;
  label: string;
  type: AttributeType;
  options: string[]; // Options for dropdown
}

export interface Client {
  id: string;
  name: string;
  address: string;
  landmark: string;
  city: string;
  state: string;
  pincode: string;
  emails: string[]; // Max 3
  phones: string[]; // Max 3
  pan: string;
  isGstRegistered: boolean;
  gstin: string;
  isUdyamRegistered: boolean;
  udyamNo: string;
}

export interface Service {
  id: string;
  name: string;
  sacCode: string;
  baseRate: number;
  gstRate: number;
  questions: ServiceQuestion[]; // Max 10
}

export type RestartCycle = 'daily' | 'monthly' | 'yearly' | 'none';

export interface BankAccount {
  id: string;
  bankName: string;
  holderName: string;
  branch: string;
  ifsc: string;
  accountNo: string;
  accountType: 'Savings' | 'Current' | 'OD' | 'CC';
}

export interface FirmProfile {
  id: string;
  name: string;
  frn: string; // Not in user list but kept for CA context
  address: string;
  landmark: string;
  city: string;
  pincode: string;
  state: string;
  country: string;
  phones: string[]; // Max 3
  emails: string[]; // Max 3
  website: string;
  pan: string;
  isUdyamRegistered: boolean;
  udyamNo: string;
  isGstRegistered: boolean;
  gstin: string;
  bankAccounts: BankAccount[]; // Max 3
  upiQrCode?: string; // Base64 string
  isDefault: boolean;
  
  // Invoice Series Config
  invoicePrefix: string;
  invoiceSuffix: string;
  invoiceWidth: number;
  restartCycle: RestartCycle;
  lastInvoiceNumber: number;
  addYearInBill: boolean;
  addMonthInBill: boolean;
}

export interface InvoiceItem {
  id: string;
  serviceId: string;
  description: string;
  customFieldValues: Record<string, string>;
  sacCode: string;
  quantity: number;
  rate: number;
  taxableValue: number;
  gstRate: number;
  cgst: number;
  sgst: number;
  igst: number;
  total: number;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  refNo?: string;
  date: string;
  clientId: string;
  clientName: string;
  clientGstin: string;
  firmId: string; 
  firmName: string;
  items: InvoiceItem[];
  totalTaxable: number;
  totalTax: number;
  grandTotal: number;
  status: 'draft' | 'sent' | 'paid';
}
