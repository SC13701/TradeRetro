import type { Holding } from "../types/Holding";

export async function getPortfolio(): Promise<Holding[]> {
  // Temporary portfolio data.
  // Replace this with an API request once the backend
  // exposes a portfolio endpoint.
  return [
    {
      symbol: "AAPL",
      quantity: 10,
      unit: "Shares",
      value: 18250,
    },
    {
      symbol: "TSLA",
      quantity: 5,
      unit: "Shares",
      value: 13800,
    },
    {
      symbol: "BTC",
      quantity: 0.12,
      unit: "BTC",
      value: 10950,
    },
    {
      symbol: "ETH",
      quantity: 2.5,
      unit: "ETH",
      value: 7800,
    },
  ];
}