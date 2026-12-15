import { api, API_ENDPOINTS } from './api';

// ───  Flutterwave interfaces ──────────────────────────────

export interface WalletBalanceResponse {
  success: boolean;
  data: any;
  message?: string;
}

export interface Transaction {
  id: number;
  name: string;
  type: string;
  created_at: string;
  amount: string;
  provider_logo?: string;
  electricity_token?: string;
  customer?: string;
  units?: string;
}

export interface TransactionsResponse {
  success: boolean;
  data: Transaction[];
  message?: string;
}

export interface TransactionsParams {
  page?: number;
  limit?: number;
  type?: string;
}

export interface BankTransferRequest {
  email: string;
  amount: number;
}

// Flutterwave DVA shape
export interface BankTransferData {
  account_number: string;
  account_status: string;
  amount: string;
  bank_name: string;
  created_at: string;
  expiry_date: string;
  flw_ref: string;
  frequency: number;
  note: string;
  order_ref: string;
  response_code: string;
  response_message: string;
}

export interface BankTransferResponse {
  status: 'success' | 'error';
  data: BankTransferData;
  message: string;
}

export interface CardPaymentRequest {
  amount: number;
  tx_ref: string;
  status: string;
  transaction_id: string;
}

export interface CardPaymentResponse {
  success: boolean;
  message: string;
  data?: {
    transaction_id: string;
    amount: number;
    status: string;
    reference: string;
  };
}

export interface CommissionTotal {
  type: string;
  total_amount: string;
  transaction_count: number;
}

export interface CommissionTotalsResponse {
  success: boolean;
  data: CommissionTotal[];
  message?: string;
}

export interface CommissionTotalsParams {
  type?: 'COMMISSION' | 'REFERRAL_COMMISSION' | string;
}

export interface RecentCustomer {
  customer: string;
  id: number;
}

export interface RecentCustomersResponse {
  success: boolean;
  data: RecentCustomer[];
  message: string;
}

export interface RecentCustomersParams {
  type: string;
  limit?: number;
}

// ─── Paystack-specific interfaces ────────────────────────────────────────────

export interface PaystackBankTransferRequest {
  email: string;
  amount: number;
}

// Normalised Paystack DVA shape (returned by your BillerService)
export interface PaystackDVAData {
  bank_name: string;
  account_number: string;
  account_name: string;
  amount: number;       // naira, echoed back from request
  reference: string;    // Paystack DVA reference
}

export interface PaystackBankTransferResponse {
  status: boolean;      // Paystack returns boolean true/false
  message: string;
  data: PaystackDVAData;
}

export interface PaystackCardPaymentRequest {
  amount: number;
  tx_ref: string;         // Paystack "reference"
  status: string;
  transaction_id: string; // Paystack "trans" (numeric, stringified)
}

export interface PaystackCardPaymentResponse {
  success: boolean;
  message: string;
  data?: {
    transaction_id: string;
    amount: number;
    status: string;
    reference: string;
  };
}

// ─── Service class ────────────────────────────────────────────────────────────

class WalletService {

  // ── Flutterwave methods (unchanged) ────────────────────────────────────────

  async getWalletBalance(): Promise<WalletBalanceResponse> {
    try {
      const response = await api.get<WalletBalanceResponse>(API_ENDPOINTS.WALLET_BALANCE);
      return response.data;
    } catch (error: any) {
      this.handleApiError(error);
    }
  }

  async getTransactions(params?: TransactionsParams): Promise<TransactionsResponse> {
    try {
      const response = await api.get<TransactionsResponse>(API_ENDPOINTS.TRANSACTIONS, {
        params: {
          limit: params?.limit || 5,
          page: params?.page || 1,
          ...(params?.type && { type: params.type }),
        }
      });
      return response.data;
    } catch (error: any) {
      this.handleApiError(error);
    }
  }

  async getCommissionTotals(params?: CommissionTotalsParams): Promise<CommissionTotalsResponse> {
    try {
      const response = await api.get<CommissionTotalsResponse>(
        API_ENDPOINTS.COMMISSION_TOTAL,
        { params: { type: params?.type || 'COMMISSION' } }
      );
      return response.data;
    } catch (error: any) {
      this.handleApiError(error);
    }
  }

  async getCommissions(params?: TransactionsParams): Promise<TransactionsResponse> {
    try {
      const response = await api.get<TransactionsResponse>(API_ENDPOINTS.COMMISSIONS, {
        params: {
          limit: params?.limit || 20,
          page: params?.page || 1,
          type: 'COMMISSION',
        }
      });
      return response.data;
    } catch (error: any) {
      this.handleApiError(error);
    }
  }

  async getRecentCustomers(params: RecentCustomersParams): Promise<RecentCustomersResponse> {
    try {
      const response = await api.get<RecentCustomersResponse>(
        `${API_ENDPOINTS.RECENT_CUSTOMERS}`,
        { params: { limit: params.limit || 15, type: params.type } }
      );
      return response.data;
    } catch (error: any) {
      this.handleApiError(error);
    }
  }

  // Flutterwave bank transfer
  async generateBankTransfer(data: BankTransferRequest): Promise<BankTransferResponse> {
    try {
      const response = await api.post<BankTransferResponse>(
        API_ENDPOINTS.GENERATE_BANK_TRANSFER,
        data
      );
      return response.data;
    } catch (error: any) {
      return this.handleApiError(error);
    }
  }

  // Flutterwave card payment
  async createCardPayment(data: CardPaymentRequest): Promise<CardPaymentResponse> {
    try {
      const response = await api.post<CardPaymentResponse>(
        API_ENDPOINTS.CREATE_PAYMENT,
        data
      );
      return response.data;
    } catch (error: any) {
      return this.handleCardPaymentError(error);
    }
  }

  // ── Paystack methods ───────────────────────────────────────────────────────

  // Paystack bank transfer (DVA)
  async generatePaystackBankTransfer(
    data: PaystackBankTransferRequest
  ): Promise<PaystackBankTransferResponse> {
    try {
      const response = await api.post<PaystackBankTransferResponse>(
        API_ENDPOINTS.GENERATE_BANK_TRANSFER_PAYSTACK,
        data
      );
      return response.data;
    } catch (error: any) {
      return this.handleApiError(error);
    }
  }

  async getVerificationMethods() {
    const res = await api.get(API_ENDPOINTS.VERIFICATION_METHODS);
    return res.data.data;
  }

  async getStaticAccounts(): Promise<{
    accounts: any[];
    can_add_more: boolean;
    requires_bvn: boolean;
    bvn_verified: boolean;
    next_provider?: string | null;
  }> {
    const res = await api.get(API_ENDPOINTS.VIRTUAL_ACCOUNTS);
    return res.data.data;
  }

  async generateStaticAccounts(generateAll = false): Promise<{
    accounts: any[];
    added: any[];
    can_add_more: boolean;
    next_provider?: string | null;
    bvn_verified?: boolean;
  }> {
    const res = await api.post(API_ENDPOINTS.VIRTUAL_ACCOUNTS, { type: 'static', all: generateAll });
    return res.data.data;
  }

  async checkFundingAmount(amount: number): Promise<{
    allowed: boolean;
    reason: string | null;
    max_allowed_now: number;
    usage: any;
  }> {
    const res = await api.post(API_ENDPOINTS.WALLET_FUNDING_CHECK, { amount });
    return res.data.data;
  }

  async generateDynamicAccounts(amount: number): Promise<{
    accounts: any[];
    remaining?: { daily: number | null; weekly: number | null; monthly: number | null };
  }> {
    const res = await api.post(API_ENDPOINTS.VIRTUAL_ACCOUNTS, { type: 'dynamic', amount });
    return {
      accounts: res.data.data.accounts || [],
      remaining: res.data.data.remaining,
    };
  }

  async verifyBvn(data: { bvn: string; name: string; dateOfBirth: string; mobileNo: string }) {
    const res = await api.post(API_ENDPOINTS.VERIFY_BVN, data);
    return res.data;
  }

  async verifyNin(nin: string) {
    const res = await api.post(API_ENDPOINTS.VERIFY_NIN, { nin });
    return res.data;
  }

  // Paystack card payment
  async createPaystackCardPayment(
    data: PaystackCardPaymentRequest
  ): Promise<PaystackCardPaymentResponse> {
    try {
      const response = await api.post<PaystackCardPaymentResponse>(
        API_ENDPOINTS.CREATE_PAYSTACK_PAYMENT, // separate endpoint
        data
      );
      return response.data;
    } catch (error: any) {
      return this.handlePaystackCardPaymentError(error);
    }
  }

  // ── Error handlers ─────────────────────────────────────────────────────────

  private handleCardPaymentError(error: any): CardPaymentResponse {
    if (error.response) {
      const { status, data } = error.response;
      if (status === 422) return { success: false, message: 'Validation failed' };
      if (status === 401) return { success: false, message: 'Unauthenticated. Please login again.' };
      return { success: false, message: data?.message || 'Payment processing failed' };
    }
    return { success: false, message: 'Network error. Please check your connection.' };
  }

  private handlePaystackCardPaymentError(error: any): PaystackCardPaymentResponse {
    if (error.response) {
      const { status, data } = error.response;
      if (status === 422) return { success: false, message: 'Validation failed' };
      if (status === 401) return { success: false, message: 'Unauthenticated. Please login again.' };
      return { success: false, message: data?.message || 'Payment processing failed' };
    }
    return { success: false, message: 'Network error. Please check your connection.' };
  }

  private handleApiError(error: any): never {
    if (error.response) {
      throw error.response.data;
    } else if (error.request) {
      throw { message: 'Network error. Please check your connection.' };
    } else {
      throw { message: 'An unexpected error occurred.' };
    }
  }
}

export const walletService = new WalletService();