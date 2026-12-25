import apiClient from "./client";
import { MessageResponse, UserProfile, UserUpdateRequest } from "@/types";

export const getMe = async (): Promise<UserProfile> => {
  const response = await apiClient.get<UserProfile>("/users/me");
  return response.data;
};

export const updateMe = async (payload: UserUpdateRequest): Promise<UserProfile> => {
  const response = await apiClient.patch<UserProfile>("/users/update", payload);
  return response.data;
};

export const deleteMe = async (): Promise<MessageResponse> => {
  const response = await apiClient.delete<MessageResponse>("/users/delete");
  return response.data;
};
