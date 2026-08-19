export type AIMessageRole = "user" | "assistant" | "system";

export interface AIMessage {
  id: string;
  role: AIMessageRole;
  content: string;
  timestamp: number;
}

export interface AIContext {
  market_data?: unknown;
  strategy_data?: unknown;
  backtest_data?: unknown;
  metrics_data?: unknown;
  portfolio_data?: unknown;
}

export interface AIRequest {
  user_query: string;
  provider_name?: string;
  mode?: "chat" | "report";
  market_data?: unknown;
  strategy_data?: unknown;
  backtest_data?: unknown;
  metrics_data?: unknown;
  portfolio_data?: unknown;
}

export interface AIResponse {
  response?: string;
  answer?: string;
  content?: string;
  model?: string;
  provider?: string;
  mode?: string;
  [key: string]: unknown;
}

export interface AIModel {
  id?: string;
  name: string;
  provider?: string;
  available?: boolean;
}