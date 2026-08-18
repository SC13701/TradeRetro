import { StyleSheet, Text, View } from "react-native";

import {
  Colors,
  Radius,
  Spacing,
  Typography,
} from "../../theme";

import type { Holding } from "../../types";

type HoldingCardProps = {
  holding: Holding;
};

const formatCurrency = (value: number) =>
  `₹${value.toLocaleString("en-IN")}`;

export default function HoldingCard({
  holding,
}: HoldingCardProps) {
  const {
    symbol,
    quantity,
    unit,
    value,
  } = holding;

  return (
    <View style={styles.card}>
      <View style={styles.left}>
        {/* Symbol */}
        <View style={styles.symbolBadge}>
          <Text style={styles.symbolBadgeText}>
            {symbol.substring(0, 1)}
          </Text>
        </View>

        {/* Position information */}
        <View style={styles.position}>
          <Text style={styles.symbol}>
            {symbol}
          </Text>

          <Text style={styles.quantity}>
            {quantity} {unit}
          </Text>
        </View>
      </View>

      {/* Market value */}
      <View style={styles.right}>
        <Text style={styles.value}>
          {formatCurrency(value)}
        </Text>

        <Text style={styles.valueLabel}>
          MARKET VALUE
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: 76,

    backgroundColor: Colors.surface,

    borderWidth: 1,
    borderColor: Colors.border,

    borderRadius: Radius.lg,

    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,

    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  left: {
    flexDirection: "row",
    alignItems: "center",

    flex: 1,
  },

  symbolBadge: {
    width: 40,
    height: 40,

    alignItems: "center",
    justifyContent: "center",

    backgroundColor: "rgba(245, 158, 11, 0.10)",

    borderWidth: 1,
    borderColor: "rgba(245, 158, 11, 0.25)",

    borderRadius: Radius.md,

    marginRight: Spacing.md,
  },

  symbolBadgeText: {
    color: Colors.primary,

    fontSize: Typography.body,
    fontWeight: "800",
  },

  position: {
    flex: 1,
  },

  symbol: {
    color: Colors.textPrimary,

    fontSize: Typography.body,
    fontWeight: "700",

    letterSpacing: 0.2,
  },

  quantity: {
    color: Colors.textSecondary,

    fontSize: Typography.caption,

    marginTop: Spacing.xs,
  },

  right: {
    alignItems: "flex-end",

    marginLeft: Spacing.md,
  },

  value: {
    color: Colors.textPrimary,

    fontSize: Typography.body,
    fontWeight: "700",
  },

  valueLabel: {
    color: Colors.textMuted,

    fontSize: 9,
    fontWeight: "600",

    letterSpacing: 0.8,

    marginTop: Spacing.xs,
  },
});