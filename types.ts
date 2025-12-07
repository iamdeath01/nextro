export interface Customer {
  id: string;
  name: string;
  phone: string;
  email: string;
  orderId: string;
  productName: string;
  orderDate: string;
  refundStatus: 'None' | 'Pending' | 'Approved' | 'Rejected';
  deliveryStatus: 'Delivered' | 'In Transit' | 'Processing';
}

export interface CallAnalysis {
  caller_name: string;
  caller_phone: string;
  order_id: string;
  intent: 'refund' | 'complaint' | 'delivery_issue' | 'product_issue' | 'general_inquiry';
  reason: string;
  anger_score: number; // 0-10
  urgency_score: number; // 0-10
  summary: string;
  action: 'escalate' | 'resolve' | 'follow-up' | 'manager_review';
}

export interface CallLog {
  id: string;
  timestamp: string;
  durationSeconds: number;
  transcript: string; // Full text conversation
  analysis: CallAnalysis | null;
  status: 'processing' | 'completed' | 'failed';
}

export interface CompanyConfig {
  name: string;
  policySummary: string; // Acts as the "LoRA adapter" context
}

export enum AppView {
  DASHBOARD = 'DASHBOARD',
  LIVE_AGENT = 'LIVE_AGENT',
  CUSTOMERS = 'CUSTOMERS',
  REPORTS = 'REPORTS'
}

export type OnboardingStep = 'SIGNUP' | 'UPLOAD_DB' | 'ASSIGN_PHONE' | 'FORWARDING' | 'POLICY' | 'TEST_CALL' | 'COMPLETED';

export interface UserProfile {
  companyName: string;
  email: string;
  couponCode: string; // Must be NZT01
  assignedPhoneNumber: string | null;
  onboardingStep: OnboardingStep;
  policy: string;
}