
import { Client, Service } from './types';

export const INDIAN_STATES = [
  "Andaman and Nicobar Islands", "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", 
  "Chandigarh", "Chhattisgarh", "Dadra and Nagar Haveli and Daman and Diu", "Delhi", 
  "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jammu and Kashmir", "Jharkhand", 
  "Karnataka", "Kerala", "Ladakh", "Lakshadweep", "Madhya Pradesh", "Maharashtra", 
  "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Puducherry", "Punjab", 
  "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", 
  "Uttarakhand", "West Bengal"
];

export const MOCK_CLIENTS: Client[] = [
  { 
    id: '1', 
    name: 'Alpha Solutions Pvt Ltd', 
    address: '101, Business Park, Andheri East', 
    landmark: 'Near Metro Station',
    city: 'Mumbai',
    state: 'Maharashtra',
    pincode: '400069',
    emails: ['finance@alpha.com', 'contact@alpha.com'],
    phones: ['+91 9876543210', '022-28340000'],
    pan: 'AAAAA0000A',
    isGstRegistered: true,
    gstin: '27AAAAA0000A1Z5',
    isUdyamRegistered: true,
    udyamNo: 'UDYAM-MH-12-0000001'
  },
  { 
    id: '2', 
    name: 'Beta Traders', 
    address: 'Plot 45, Okhla Phase III', 
    landmark: 'Opposite Fire Station',
    city: 'New Delhi',
    state: 'Delhi',
    pincode: '110020',
    emails: ['admin@beta.com'],
    phones: ['+91 9999988888'],
    pan: 'BBBBB1111B',
    isGstRegistered: false,
    gstin: '',
    isUdyamRegistered: false,
    udyamNo: ''
  }
];

export const MOCK_SERVICES: Service[] = [
  { 
    id: '1', 
    name: 'GST Returns (GSTR 1 & 3B)', 
    sacCode: '998223', 
    baseRate: 3000, 
    gstRate: 18,
    questions: [
      { id: 'q1', label: 'Financial Year', type: 'dropdown', options: ['2023-24', '2024-25', '2025-26'] },
      { id: 'q2', label: 'Return Period', type: 'text', options: [] }
    ]
  },
  { 
    id: '2', 
    name: 'Statutory Audit Fees', 
    sacCode: '998221', 
    baseRate: 25000, 
    gstRate: 18,
    questions: [
      { id: 'q3', label: 'Audit Year', type: 'dropdown', options: ['FY 2023-24', 'FY 2024-25'] }
    ]
  },
  { 
    id: '3', 
    name: 'Income Tax Consultation', 
    sacCode: '998222', 
    baseRate: 5000, 
    gstRate: 18,
    questions: []
  }
];
