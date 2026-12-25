import apiClient from "./client";
import { LocationDto } from "@/types";

export const getLocations = async (): Promise<LocationDto[]> => {
  const response = await apiClient.get<LocationDto[]>("/locations");
  return response.data;
};
