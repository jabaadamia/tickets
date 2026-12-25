import { RegisterRequest, LoginRequest, AuthResponse, MessageResponse } from "@/types";
import apiClient from "./client";
import { AxiosResponse } from "axios";

export const register = async (
  userData: RegisterRequest
): Promise<AxiosResponse<MessageResponse>> => {
  return apiClient.post<MessageResponse>("/auth/register", userData);
};

export const registerOrganizer = async (
  userData: RegisterRequest
): Promise<AxiosResponse<MessageResponse>> => {
  return apiClient.post<MessageResponse>("/auth/register-organizer", userData);
};

export const login = async (
  userData: LoginRequest
): Promise<AxiosResponse<AuthResponse>> => {
  return apiClient.post<AuthResponse>("/auth/login", userData);
};

export const logout = async (): Promise<AxiosResponse<MessageResponse>> => {
  return apiClient.post<MessageResponse>("/auth/logout");
};

export const verifyEmail = async (
  token: string
): Promise<AxiosResponse<MessageResponse>> => {
  return apiClient.get<MessageResponse>("/auth/verify", {
    params: { token },
  });
};

export const resendVerification = async (
  email: string
): Promise<AxiosResponse<MessageResponse>> => {
  return apiClient.post<MessageResponse>("/auth/resend-verification", null, {
    params: { email },
  });
};
