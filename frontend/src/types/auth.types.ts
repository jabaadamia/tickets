export interface RegisterRequest {
  username: string;
  email: string;
  password: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface AuthResponse {
  accessToken: string;
}

export interface UserProfile {
  id: number;
  username: string;
  email: string;
  phoneNumber?: string | null;
  role: string;
  createdAt?: string;
}

export interface UserUpdateRequest {
  username?: string;
  phoneNumber?: string;
}

export type AuthContextType = {
  isAuthInitialized: boolean;
  isLoggedIn: boolean;
  username: string | null;
  role: string | null;
  isOrganizer: boolean;
  isAdmin: boolean;
  token: string | null;
  login: (token: string) => void;
  logout: () => void;
};
