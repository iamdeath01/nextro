import { CallLog, Customer, CallAnalysis, UserProfile, OnboardingStep } from '../types';

// --- CONSTANTS ---
const STORAGE_KEY_CUSTOMERS = 'refundops_customers';
const STORAGE_KEY_CALLS = 'refundops_calls';
const STORAGE_KEY_USER = 'refundops_user_profile';

// Mock Data
const INITIAL_CUSTOMERS: Customer[] = [
  {
    id: '1',
    name: 'Alice Johnson',
    phone: '+15550101',
    email: 'alice@example.com',
    orderId: 'ORD-7782',
    productName: 'Ergonomic Desk Chair',
    orderDate: '2023-10-15',
    refundStatus: 'None',
    deliveryStatus: 'Delivered'
  }
];

// --- SIMULATED BACKEND ---
// In a real app, these methods would be fetch() calls to your Node/Python server.

class BackendService {
  private customers: Customer[] = [];
  private calls: CallLog[] = [];
  private userProfile: UserProfile | null = null;
  private listeners: (() => void)[] = [];

  constructor() {
    this.loadFromStorage();
  }

  // --- INTERNAL STORAGE LOGIC ---
  private loadFromStorage() {
    if (typeof window === 'undefined') return;
    const storedCustomers = localStorage.getItem(STORAGE_KEY_CUSTOMERS);
    const storedCalls = localStorage.getItem(STORAGE_KEY_CALLS);
    const storedUser = localStorage.getItem(STORAGE_KEY_USER);

    this.customers = storedCustomers ? JSON.parse(storedCustomers) : [...INITIAL_CUSTOMERS];
    this.calls = storedCalls ? JSON.parse(storedCalls) : [];
    this.userProfile = storedUser ? JSON.parse(storedUser) : null;
  }

  private save() {
    if (typeof window === 'undefined') return;
    localStorage.setItem(STORAGE_KEY_CUSTOMERS, JSON.stringify(this.customers));
    localStorage.setItem(STORAGE_KEY_CALLS, JSON.stringify(this.calls));
    if (this.userProfile) {
        localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(this.userProfile));
    }
    this.notify();
  }

  // --- HELPER: Simulate Network Delay ---
  private async delay(ms: number) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // --- API METHODS (ASYNC) ---

  // AUTH & USER
  async registerUser(companyName: string, email: string, couponCode: string): Promise<void> {
      await this.delay(1500); // Simulate server creation time
      
      if (couponCode !== 'NZT01') {
          throw new Error("Invalid Access Code");
      }

      this.userProfile = {
          companyName,
          email,
          couponCode,
          assignedPhoneNumber: null,
          onboardingStep: 'UPLOAD_DB',
          policy: ''
      };
      // Clear data for new user
      this.customers = []; 
      this.calls = [];
      this.save();
  }

  getUserProfileSync(): UserProfile | null {
      return this.userProfile;
  }

  // ONBOARDING STEPS
  async uploadCustomerDatabase(csvData: string): Promise<number> {
      await this.delay(2000); // Simulate processing large file

      const lines = csvData.split('\n');
      let count = 0;
      // Skip header, start at 1
      for (let i = 1; i < lines.length; i++) {
          const line = lines[i].trim();
          if (!line) continue;
          const values = line.split(',');
          if (values.length < 2) continue;

          const newCustomer: Customer = {
              id: `csv-${Date.now()}-${i}`,
              name: values[0]?.trim() || 'Unknown',
              phone: values[1]?.trim() || '',
              email: values[2]?.trim() || '',
              orderId: values[3]?.trim() || `ORD-${Math.floor(Math.random()*10000)}`,
              productName: values[4]?.trim() || 'Imported Item',
              orderDate: values[5]?.trim() || new Date().toISOString().split('T')[0],
              refundStatus: 'None',
              deliveryStatus: 'Processing'
          };
          this.customers.push(newCustomer);
          count++;
      }
      
      if (this.userProfile) {
          this.userProfile.onboardingStep = 'ASSIGN_PHONE';
          this.save();
      }
      return count;
  }

  async provisionPhoneNumber(): Promise<string> {
      await this.delay(2500); // Simulate Twilio API provisioning
      
      const AVAILABLE_NUMBERS = [
        '+1 (555) 012-3488',
        '+1 (555) 982-1100',
        '+1 (555) 443-2291',
        '+1 (555) 778-9922'
      ];
      const assigned = AVAILABLE_NUMBERS[Math.floor(Math.random() * AVAILABLE_NUMBERS.length)];
      
      if (this.userProfile) {
          this.userProfile.assignedPhoneNumber = assigned;
          this.userProfile.onboardingStep = 'FORWARDING';
          this.save();
      }
      return assigned;
  }

  async verifyCallForwarding(): Promise<boolean> {
      await this.delay(3000); // Simulate a test call and webhook confirmation
      
      if (this.userProfile) {
          this.userProfile.onboardingStep = 'POLICY';
          this.save();
      }
      return true;
  }

  async savePolicy(policyText: string): Promise<void> {
      await this.delay(1000); // Simulate LoRA embedding generation
      if (this.userProfile) {
          this.userProfile.policy = policyText;
          this.userProfile.onboardingStep = 'TEST_CALL';
          this.save();
      }
  }

  async completeOnboarding(): Promise<void> {
      await this.delay(500);
      if (this.userProfile) {
          this.userProfile.onboardingStep = 'COMPLETED';
          this.save();
      }
  }

  // --- DATA ACCESS ---
  
  getCustomers(): Customer[] {
      return [...this.customers];
  }

  // Synchronous add for live agent speed
  addCustomerSync(customer: Customer) {
      this.customers.push(customer);
      this.save();
  }

  findCustomer(query: string): Customer | undefined {
    const q = query.toLowerCase().trim();
    if (!q) return undefined;
    return this.customers.find(c => 
      (c.name && c.name.toLowerCase().includes(q)) || 
      (c.orderId && c.orderId.toLowerCase().includes(q)) ||
      (c.phone && c.phone.includes(q))
    );
  }

  getCalls(): CallLog[] {
      return [...this.calls].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }

  async addCallLog(log: CallLog): Promise<void> {
      // Async to mimic server save
      await this.delay(500);
      this.calls.unshift(log);
      this.save();
  }

  updateCallAnalysis(id: string, analysis: CallAnalysis): void {
      const callIndex = this.calls.findIndex(c => c.id === id);
      if (callIndex !== -1) {
          this.calls[callIndex].analysis = analysis;
          this.calls[callIndex].status = 'completed';
          this.save();
      }
  }

  // --- REACTIVITY ---
  subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  private notify() {
    this.listeners.forEach(l => l());
  }
}

export const mockDb = new BackendService();