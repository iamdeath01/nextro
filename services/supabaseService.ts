import { supabase } from './supabaseClient';
import { Customer, CallLog, CallAnalysis, UserProfile, OnboardingStep } from '../types';

class SupabaseService {
  private listeners: (() => void)[] = [];
  private userProfileCache: UserProfile | null = null;

  // --- AUTHENTICATION ---
  async registerUser(companyName: string, email: string, password: string, couponCode: string): Promise<void> {
    if (couponCode !== 'NZT01') {
      throw new Error('Invalid Access Code');
    }

    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
    });

    if (authError) throw authError;
    if (!authData.user) throw new Error('Signup failed');

    // Update user profile
    const { error: profileError } = await supabase
      .from('user_profiles')
      .update({
        company_name: companyName,
        coupon_code: couponCode,
        onboarding_step: 'UPLOAD_DB',
      })
      .eq('id', authData.user.id);

    if (profileError) throw profileError;
    await this.refreshUserProfile();
  }

  async signIn(email: string, password: string) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) throw error;
    await this.refreshUserProfile();
    return data;
  }

  async signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    this.userProfileCache = null;
  }

  async getCurrentUser() {
    return supabase.auth.getUser();
  }

  // --- USER PROFILE ---
  async refreshUserProfile(): Promise<UserProfile | null> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      this.userProfileCache = null;
      return null;
    }

    const { data, error } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('id', user.id)
      .single();

    if (error) {
      console.error('Error fetching user profile:', error);
      return null;
    }

    this.userProfileCache = {
      companyName: data.company_name || '',
      email: user.email || '',
      couponCode: data.coupon_code || '',
      assignedPhoneNumber: data.assigned_phone_number,
      onboardingStep: (data.onboarding_step as OnboardingStep) || 'SIGNUP',
      policy: data.policy || '',
    };

    return this.userProfileCache;
  }

  getUserProfileSync(): UserProfile | null {
    return this.userProfileCache;
  }

  async updateOnboardingStep(step: OnboardingStep) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { error } = await supabase
      .from('user_profiles')
      .update({ onboarding_step: step })
      .eq('id', user.id);

    if (error) throw error;
    await this.refreshUserProfile();
    this.notify();
  }

  async savePolicy(policyText: string) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { error } = await supabase
      .from('user_profiles')
      .update({
        policy: policyText,
        onboarding_step: 'TEST_CALL',
      })
      .eq('id', user.id);

    if (error) throw error;
    await this.refreshUserProfile();
    this.notify();
  }

  async provisionPhoneNumber(): Promise<string> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const AVAILABLE_NUMBERS = [
      '+1 (555) 012-3488',
      '+1 (555) 982-1100',
      '+1 (555) 443-2291',
      '+1 (555) 778-9922'
    ];
    const assigned = AVAILABLE_NUMBERS[Math.floor(Math.random() * AVAILABLE_NUMBERS.length)];

    const { error } = await supabase
      .from('user_profiles')
      .update({
        assigned_phone_number: assigned,
        onboarding_step: 'FORWARDING',
      })
      .eq('id', user.id);

    if (error) throw error;
    await this.refreshUserProfile();
    this.notify();
    return assigned;
  }

  async verifyCallForwarding(): Promise<boolean> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { error } = await supabase
      .from('user_profiles')
      .update({ onboarding_step: 'POLICY' })
      .eq('id', user.id);

    if (error) throw error;
    await this.refreshUserProfile();
    this.notify();
    return true;
  }

  async completeOnboarding() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { error } = await supabase
      .from('user_profiles')
      .update({ onboarding_step: 'COMPLETED' })
      .eq('id', user.id);

    if (error) throw error;
    await this.refreshUserProfile();
    this.notify();
  }

  // --- CUSTOMERS ---
  async getCustomers(): Promise<Customer[]> {
    const { data, error } = await supabase
      .from('customers')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data.map(this.mapCustomerFromDb);
  }

  addCustomerSync(customer: Customer) {
    // Optimistic update - add immediately
    this.addCustomer(customer).catch(console.error);
  }

  async addCustomer(customer: Customer) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { error } = await supabase
      .from('customers')
      .insert({
        user_id: user.id,
        name: customer.name,
        phone: customer.phone,
        email: customer.email,
        order_id: customer.orderId,
        product_name: customer.productName,
        order_date: customer.orderDate,
        refund_status: customer.refundStatus,
        delivery_status: customer.deliveryStatus,
      });

    if (error) throw error;
    this.notify();
  }

  async findCustomer(query: string): Promise<Customer | undefined> {
    const q = query.toLowerCase().trim();
    if (!q) return undefined;

    const { data, error } = await supabase
      .from('customers')
      .select('*')
      .or(`name.ilike.%${q}%,order_id.ilike.%${q}%,phone.ilike.%${q}%`)
      .limit(1)
      .maybeSingle();

    if (error || !data) return undefined;
    return this.mapCustomerFromDb(data);
  }

  async updateCustomer(customer: Customer): Promise<void> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { error } = await supabase
      .from('customers')
      .update({
        name: customer.name,
        phone: customer.phone,
        email: customer.email,
        order_id: customer.orderId,
        product_name: customer.productName,
        order_date: customer.orderDate,
        refund_status: customer.refundStatus,
        delivery_status: customer.deliveryStatus,
      })
      .eq('id', customer.id)
      .eq('user_id', user.id);

    if (error) throw error;
    this.notify();
  }

  async deleteCustomer(customerId: string): Promise<void> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { error } = await supabase
      .from('customers')
      .delete()
      .eq('id', customerId)
      .eq('user_id', user.id);

    if (error) throw error;
    this.notify();
  }

  async uploadCustomerDatabase(csvData: string): Promise<number> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const lines = csvData.split('\n');
    const customers = [];

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      const values = line.split(',');

      customers.push({
        user_id: user.id,
        name: values[0]?.trim() || 'Unknown',
        phone: values[1]?.trim() || '',
        email: values[2]?.trim() || '',
        order_id: values[3]?.trim() || `ORD-${Date.now()}-${i}`,
        product_name: values[4]?.trim() || 'Imported Item',
        order_date: values[5]?.trim() || new Date().toISOString().split('T')[0],
        refund_status: 'None',
        delivery_status: 'Processing',
      });
    }

    if (customers.length > 0) {
      const { error } = await supabase
        .from('customers')
        .insert(customers);

      if (error) throw error;
    }

    await this.updateOnboardingStep('ASSIGN_PHONE');
    this.notify();
    return customers.length;
  }

  // --- CALL LOGS ---
  async getCalls(): Promise<CallLog[]> {
    const { data, error } = await supabase
      .from('call_logs')
      .select('*')
      .order('timestamp', { ascending: false });

    if (error) throw error;
    return data.map(this.mapCallLogFromDb);
  }

  async addCallLog(log: CallLog): Promise<void> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { error } = await supabase
      .from('call_logs')
      .insert({
        user_id: user.id,
        timestamp: log.timestamp,
        duration_seconds: log.durationSeconds,
        transcript: log.transcript,
        analysis: log.analysis,
        status: log.status,
      });

    if (error) throw error;
    this.notify();
  }

  async updateCallAnalysis(id: string, analysis: CallAnalysis): Promise<void> {
    const { error } = await supabase
      .from('call_logs')
      .update({
        analysis,
        status: 'completed',
      })
      .eq('id', id);

    if (error) throw error;
    this.notify();
  }

  // --- REALTIME SUBSCRIPTIONS ---
  subscribe(listener: () => void): () => void {
    this.listeners.push(listener);

    // Set up Supabase realtime subscriptions
    const customersChannel = supabase
      .channel('customers-changes')
      .on('postgres_changes', 
        { event: '*', schema: 'public', table: 'customers' },
        () => listener()
      )
      .subscribe();

    const callsChannel = supabase
      .channel('calls-changes')
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'call_logs' },
        () => listener()
      )
      .subscribe();

    const profileChannel = supabase
      .channel('profile-changes')
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'user_profiles' },
        async () => {
          await this.refreshUserProfile();
          listener();
        }
      )
      .subscribe();

    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
      supabase.removeChannel(customersChannel);
      supabase.removeChannel(callsChannel);
      supabase.removeChannel(profileChannel);
    };
  }

  private notify() {
    this.listeners.forEach(l => l());
  }

  // --- MAPPERS ---
  private mapCustomerFromDb(row: any): Customer {
    return {
      id: row.id,
      name: row.name,
      phone: row.phone,
      email: row.email,
      orderId: row.order_id,
      productName: row.product_name,
      orderDate: row.order_date,
      refundStatus: row.refund_status,
      deliveryStatus: row.delivery_status,
    };
  }

  private mapCallLogFromDb(row: any): CallLog {
    return {
      id: row.id,
      timestamp: row.timestamp,
      durationSeconds: row.duration_seconds,
      transcript: row.transcript,
      analysis: row.analysis,
      status: row.status,
    };
  }
}

export const supabaseDb = new SupabaseService();

