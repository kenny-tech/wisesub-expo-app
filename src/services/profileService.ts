import { api, API_ENDPOINTS } from './api';

export interface UpdateProfileData {
  phone: string;
}

export interface ChangePasswordData {
  current_password: string;
  password: string;
  confirm_password: string;
}

export interface DeleteAccountData {
  email: string;
  password: string;
}

export interface VerifyBvnData {
  bvn: string;
  first_name: string;
  middle_name?: string;
  last_name: string;
  gender: 'MALE' | 'FEMALE';
  birthday: string;          // YYYY-MM-DD
  phone_number: string;
}

export interface VerifyNinData {
  nin: string;
}

export interface UpdateProfileResponse {
  success: boolean;
  message: string;
  data?: {
    phone: string;
  };
  errors?: Record<string, string[]>;
}

export interface ChangePasswordResponse {
  success: boolean;
  message: string;
  errors?: Record<string, string[]>;
}

export interface ChangePinResponse {
  success: boolean;
  message: string;
  errors?: Record<string, string[]>;
}

export interface DeleteAccountResponse {
  success: boolean;
  message: string;
}

export interface VerifyBvnResponse {
  status?: string;
  success?: boolean;
  message: string;
  data?: any;
  errors?: Record<string, string[]>;
}

export interface VerifyNinResponse {
  status?: string;
  success?: boolean;
  message: string;
  data?: any;
  errors?: Record<string, string[]>;
}

export interface LogoutResponse {
  success: boolean;
  message: string;
}

export interface ApiError {
  message: string;
  errors?: Record<string, string[]>;
}

class ProfileService {
  async updateProfile(data: UpdateProfileData): Promise<UpdateProfileResponse> {
    try {
      const response = await api.post<UpdateProfileResponse>(API_ENDPOINTS.UPDATE_PROFILE, data);
      return response.data;
    } catch (error: any) {
      return this.handleApiError(error);
    }
  }

  async changePassword(data: ChangePasswordData): Promise<ChangePasswordResponse> {
    try {
      const response = await api.post<ChangePasswordResponse>(API_ENDPOINTS.CHANGE_PASSWORD, data);
      return response.data;
    } catch (error: any) {
      return this.handleApiError(error);
    }
  }

  async verifyBvn(data: VerifyBvnData): Promise<VerifyBvnResponse> {
    try {
      const response = await api.post<VerifyBvnResponse>(API_ENDPOINTS.VERIFY_BVN, data);
      return response.data;
    } catch (error: any) {
      return this.handleApiError(error);
    }
  }

  async verifyNin(data: VerifyNinData): Promise<VerifyNinResponse> {
    try {
      const response = await api.post<VerifyNinResponse>(API_ENDPOINTS.VERIFY_NIN, data);
      return response.data;
    } catch (error: any) {
      return this.handleApiError(error);
    }
  }
  
  async deleteAccount(data: DeleteAccountData): Promise<DeleteAccountResponse> {
    try {
      const response = await api.post<DeleteAccountResponse>(API_ENDPOINTS.DELETE_ACCOUNT, data);
      return response.data;
    } catch (error: any) {
      return this.handleApiError(error);
    }
  }

  async setPin(pin: string, confirmPin: string) {
    const response = await api.post(API_ENDPOINTS.SET_PIN, { pin, confirm_pin: confirmPin });
    return response.data;
  }

  async changePin(data: { password: string; pin: string; confirm_pin: string }): Promise<ChangePinResponse> {
    try {
      const response = await api.post<ChangePinResponse>(API_ENDPOINTS.CHANGE_PIN, data);
      return response.data;
    } catch (error: any) {
      return this.handleApiError(error);
    }
  }

  async logout(): Promise<LogoutResponse> {
    try {
      // First delete push token from backend
      // await pushNotificationService.deleteTokenFromBackend();
      const response = await api.get<LogoutResponse>(API_ENDPOINTS.LOGOUT);
      return response.data;
    } catch (error: any) {
      console.error('Logout API error:', error);
      // Even if API call fails, we should still clear local storage
      // and delete push token locally
      // await pushNotificationService.deleteTokenFromBackend();
      return {
        success: true,
        message: 'Logged out locally'
      };
    }
  }

  private handleApiError(error: any): never {
    if (error.response) {
      const apiError = error.response.data;
      throw apiError;
    } else if (error.request) {
      throw { message: 'Network error. Please check your connection.' };
    } else {
      throw { message: 'An unexpected error occurred.' };
    }
  }
}

export const profileService = new ProfileService();