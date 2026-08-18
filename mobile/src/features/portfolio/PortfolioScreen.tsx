import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import AppHeader from "../../components/common/AppHeader";
import ScreenContainer from "../../components/common/ScreenContainer";
import HoldingCard from "../../components/cards/HoldingCard";


import { getPortfolio } from "../../services/portfolioService";

import {
  Colors,
  Radius,
  Spacing,
  Typography,
} from "../../theme";

import type { Holding } from "../../types/Holding";

const formatCurrency = (value: number) =>
  `₹${value.toLocaleString("en-IN")}`;

export default function PortfolioScreen() {
  const [holdings, setHoldings] = useState<Holding[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadPortfolio();
  }, []);

  async function loadPortfolio() {
    try {
      setLoading(true);
      setError(null);

      const data = await getPortfolio();

      setHoldings(data);
    } catch (err) {
      console.error("Failed to load portfolio:", err);
      setError("Unable to load portfolio.");
    } finally {
      setLoading(false);
    }
  }

  const totalValue = holdings.reduce(
    (total, holding) => total + holding.value,
    0,
  );

  return (
    <ScreenContainer>
      <AppHeader title="Portfolio" />

      <View style={styles.content}>
        <View style={styles.overviewCard}>
          <View>
            <Text style={styles.overviewLabel}>
              PORTFOLIO VALUE
            </Text>

            <Text style={styles.totalValue}>
              {formatCurrency(totalValue)}
            </Text>
          </View>

          <View style={styles.liveBadge}>
            <View style={styles.liveDot} />

            <Text style={styles.liveText}>
              LIVE
            </Text>
          </View>
        </View>

        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionEyebrow}>
              CURRENT POSITIONS
            </Text>

            <Text style={styles.sectionTitle}>
              Holdings
            </Text>
          </View>

          <Text style={styles.positionCount}>
            {holdings.length} positions
          </Text>
        </View>

        {loading && (
          <Text style={styles.statusText}>
            Loading portfolio...
          </Text>
        )}

        {!loading && error && (
          <Text style={styles.errorText}>
            {error}
          </Text>
        )}

        {!loading && !error && (
          <View style={styles.holdings}>
            {holdings.map((holding) => (
              <HoldingCard
                key={holding.symbol}
                holding={holding}
              />
            ))}
          </View>
        )}
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
  },

  overviewCard: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,

    padding: Spacing.xxl,
    marginBottom: Spacing.xxxl,

    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  overviewLabel: {
    color: Colors.textMuted,
    fontSize: Typography.label,
    fontWeight: "700",
    letterSpacing: 1.1,
    marginBottom: Spacing.xs,
  },

  totalValue: {
    color: Colors.textPrimary,
    fontSize: Typography.largeValue,
    fontWeight: "700",
  },

  liveBadge: {
    flexDirection: "row",
    alignItems: "center",

    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,

    backgroundColor: "rgba(16, 185, 129, 0.08)",

    borderWidth: 1,
    borderColor: "rgba(16, 185, 129, 0.25)",

    borderRadius: Radius.sm,
  },

  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,

    backgroundColor: Colors.success,

    marginRight: Spacing.xs,
  },

  liveText: {
    color: Colors.success,
    fontSize: Typography.label,
    fontWeight: "700",
    letterSpacing: 0.8,
  },

  sectionHeader: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",

    marginBottom: Spacing.lg,
  },

  sectionEyebrow: {
    color: Colors.primary,
    fontSize: Typography.label,
    fontWeight: "700",
    letterSpacing: 1,
  },

  sectionTitle: {
    color: Colors.textPrimary,
    fontSize: Typography.heading,
    fontWeight: "700",
    marginTop: Spacing.xs,
  },

  positionCount: {
    color: Colors.textMuted,
    fontSize: Typography.caption,
  },

  holdings: {
    gap: Spacing.md,
  },

  statusText: {
    color: Colors.textSecondary,
    fontSize: Typography.body,
    textAlign: "center",
    marginTop: Spacing.xl,
  },

  errorText: {
    color: "#EF4444",
    fontSize: Typography.body,
    textAlign: "center",
    marginTop: Spacing.xl,
  },
});