import apiClient from "./client";
import { CategoryDto } from "@/types";

export const getCategories = async (): Promise<CategoryDto[]> => {
  const response = await apiClient.get<CategoryDto[]>("/categories");
  return response.data;
};
