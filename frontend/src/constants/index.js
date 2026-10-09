export const JOURNEY_STATES = {
  CREATED: { label: 'Created', color: 'slate', dot: 'bg-slate-400', text: 'text-slate-500' },
  ACTIVE: { label: 'Active', color: 'green', dot: 'bg-green-500', text: 'text-green-600' },
  CHECK_IN_REQUIRED: { label: 'Check-in Required', color: 'yellow', dot: 'bg-yellow-500', text: 'text-yellow-600' },
  ATTENTION_NEEDED: { label: 'Attention Needed', color: 'orange', dot: 'bg-orange-500', text: 'text-orange-600' },
  EMERGENCY: { label: 'Emergency', color: 'coral', dot: 'bg-coral-500', text: 'text-coral-600' },
  COMPLETED: { label: 'Completed', color: 'blue', dot: 'bg-blue-500', text: 'text-blue-600' },
  CANCELLED: { label: 'Cancelled', color: 'gray', dot: 'bg-gray-400', text: 'text-gray-500' },
  RESOLVED: { label: 'Resolved', color: 'green', dot: 'bg-green-500', text: 'text-green-600' },
};

export const SHIELD_STATUS = {
  SAFE: { key: 'SAFE', label: 'Safe', color: 'teal', bg: 'from-teal-500 to-teal-700', icon: 'ShieldCheck', description: 'Recent check-in and active journey.' },
  CHECK_IN_DUE: { key: 'CHECK_IN_DUE', label: 'Check-in Required', color: 'amber', bg: 'from-amber-500 to-orange-600', icon: 'Clock', description: 'A check-in is due.' },
  ATTENTION: { key: 'ATTENTION', label: 'Attention Needed', color: 'coral', bg: 'from-coral-500 to-coral-700', icon: 'AlertTriangle', description: 'A check-in was missed or help was requested.' },
  EMERGENCY: { key: 'EMERGENCY', label: 'Emergency', color: 'coral', bg: 'from-coral-500 to-coral-700', icon: 'Siren', description: 'SOS has been activated.' },
  INACTIVE: { key: 'INACTIVE', label: 'No Active Journey', color: 'navy', bg: 'from-navy-600 to-navy-800', icon: 'ShieldOff', description: 'No active safety journey.' },
};

export const CHECK_IN_INTERVALS = [
  { label: '15 minutes', value: 15 },
  { label: '20 minutes', value: 20 },
  { label: '30 minutes', value: 30 },
  { label: '60 minutes', value: 60 },
];

export const REPORT_CATEGORIES = {
  poor_lighting: { label: 'Poor Lighting', icon: 'Lightbulb', color: 'amber' },
  harassment: { label: 'Harassment', icon: 'UserX', color: 'red' },
  suspicious_activity: { label: 'Suspicious Activity', icon: 'Eye', color: 'orange' },
  unsafe_transport: { label: 'Unsafe Transport', icon: 'Bus', color: 'yellow' },
  road_issue: { label: 'Road Issue', icon: 'Construction', color: 'blue' },
  other: { label: 'Other', icon: 'Flag', color: 'slate' },
};

export const RESOURCE_CATEGORIES = {
  police: { label: 'Police', icon: 'Shield' },
  ambulance: { label: 'Ambulance', icon: 'Truck' },
  women_helpline: { label: 'Women Helpline', icon: 'Heart' },
  hospital: { label: 'Hospital', icon: 'Plus' },
  local_emergency: { label: 'Local Emergency', icon: 'Phone' },
};

export const NAV_ITEMS = [
  { path: '/dashboard', label: 'Dashboard', icon: 'LayoutDashboard' },
  { path: '/journey', label: 'My Journey', icon: 'Route' },
  { path: '/shield-mode', label: 'Shield Mode', icon: 'Shield' },
  { path: '/guardians', label: 'Guardians', icon: 'Users' },
  { path: '/map', label: 'Safety Map', icon: 'Map' },
  { path: '/reports', label: 'Reports', icon: 'Flag' },
  { path: '/history', label: 'History', icon: 'History' },
  { path: '/resources', label: 'Resources', icon: 'Phone' },
  { path: '/profile', label: 'Profile', icon: 'User' },
  { path: '/settings', label: 'Settings', icon: 'Settings' },
];

export const MOBILE_NAV = [
  { path: '/dashboard', label: 'Home', icon: 'Home' },
  { path: '/journey', label: 'Journey', icon: 'Route' },
  { path: '/map', label: 'Map', icon: 'Map' },
  { path: '/guardians', label: 'Guardians', icon: 'Users' },
  { path: '/profile', label: 'Profile', icon: 'User' },
];

export const SHIELD_DISCLAIMER =
  'Shield Status reflects your configured journey safety state. It does not predict crime or guarantee personal safety.';
