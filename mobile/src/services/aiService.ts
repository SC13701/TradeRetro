import { apiRequest } from "./api";
import {
  AIModel,
  AIRequest,
  AIResponse,
} from "../types/AI";

export const MODE_CHAT = "chat";
export const MODE_REPORT = "report";

export async function fetchAIModels(): Promise<AIModel[]> {
  return apiRequest<AIModel[]>("/ai/models");
}

export async function checkAIHealth(): Promise<unknown> {
  return apiRequest("/ai/health");
}

export async function generateAIResponse(
  request: AIRequest,
): Promise<AIResponse> {
  return apiRequest<AIResponse>("/ai/generate", {
    method: "POST",
    body: JSON.stringify(request),
  });
}