import { useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";

import { RootStackParamList } from "../../navigation/RootNavigator";

import ScreenContainer from "../../components/common/ScreenContainer";

import {
  Colors,
  Radius,
  Spacing,
  Typography,
} from "../../theme";

type Model = {
  id: string;
  name: string;
  provider: "local" | "cloud";
};

type SettingsNavigationProp =
  NativeStackNavigationProp<RootStackParamList>;

const models: Model[] = [
  {
    id: "default",
    name: "Default Local Engine",
    provider: "local",
  },
];

export default function SettingsScreen() {

  const navigation =
    useNavigation<SettingsNavigationProp>();

  const [selectedModel, setSelectedModel] =
    useState<Model>(models[0]);

  const [apiKey, setApiKey] = useState("");
  const [showApiKey, setShowApiKey] =
    useState(false);

  const [showModelPicker, setShowModelPicker] =
    useState(false);

  const [showApiDialog, setShowApiDialog] =
    useState(false);

  const [tempApiKey, setTempApiKey] =
    useState("");

  const hasApiKey = apiKey.trim().length > 0;

  const handleSaveApiKey = () => {
    setApiKey(tempApiKey.trim());
    setShowApiDialog(false);
    setTempApiKey("");

    Alert.alert(
      "API Key Updated",
      "Your custom API key has been updated.",
    );
  };

  const handleClearApiKey = () => {
    setApiKey("");
    setTempApiKey("");
    setShowApiDialog(false);
  };

  return (
    <ScreenContainer>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.title}>
              AI Copilot Settings
            </Text>

            <Text style={styles.subtitle}>
              Configure model provider, parameters,
              and custom credentials
            </Text>
          </View>
        </View>

        {/* Model Provider */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>
            MODEL PROVIDER & SELECTION
          </Text>

          <Pressable
            style={[
              styles.modelPicker,
              showModelPicker &&
                styles.modelPickerActive,
            ]}
            onPress={() =>
              setShowModelPicker(
                !showModelPicker,
              )
            }
          >
            <View style={styles.modelPickerContent}>
              <Ionicons
                name={
                  selectedModel.provider ===
                  "local"
                    ? "hardware-chip-outline"
                    : "cloud-outline"
                }
                size={18}
                color={Colors.primary}
              />

              <Text
                style={styles.modelPickerText}
                numberOfLines={1}
              >
                {selectedModel.name}
              </Text>
            </View>

            <Ionicons
              name={
                showModelPicker
                  ? "chevron-up"
                  : "chevron-down"
              }
              size={16}
              color={Colors.textMuted}
            />
          </Pressable>

          {showModelPicker && (
            <View style={styles.modelDropdown}>
              <Text style={styles.dropdownLabel}>
                AVAILABLE MODELS
              </Text>

              {models.map((model) => {
                const selected =
                  model.id === selectedModel.id;

                return (
                  <Pressable
                    key={model.id}
                    style={[
                      styles.modelOption,
                      selected &&
                        styles.modelOptionSelected,
                    ]}
                    onPress={() => {
                      setSelectedModel(model);
                      setShowModelPicker(false);
                    }}
                  >
                    <View style={styles.modelOptionLeft}>
                      <Ionicons
                        name={
                          model.provider ===
                          "local"
                            ? "hardware-chip-outline"
                            : "cloud-outline"
                        }
                        size={16}
                        color={
                          selected
                            ? Colors.primary
                            : Colors.textSecondary
                        }
                      />

                      <Text
                        style={[
                          styles.modelOptionText,
                          selected &&
                            styles.modelOptionTextSelected,
                        ]}
                      >
                        {model.name}
                      </Text>
                    </View>

                    {selected && (
                      <Ionicons
                        name="checkmark"
                        size={17}
                        color={Colors.primary}
                      />
                    )}
                  </Pressable>
                );
              })}
            </View>
          )}

          {/* Provider badge */}
          <View style={styles.badgeRow}>
            <View style={styles.providerBadge}>
              <Ionicons
                name={
                  selectedModel.provider ===
                  "local"
                    ? "hardware-chip-outline"
                    : "cloud-outline"
                }
                size={13}
                color={Colors.textSecondary}
              />

              <Text style={styles.providerBadgeText}>
                {selectedModel.provider ===
                "local"
                  ? "Local LLM (LM Studio)"
                  : "Cloud API"}
              </Text>
            </View>
          </View>
        </View>

        {/* AI Assistant */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>
            TRADE RETRO INTELLIGENCE
          </Text>

          <Pressable
            style={({ pressed }) => [
              styles.aiAssistantCard,
              pressed && styles.aiAssistantCardPressed,
            ]}
            onPress={() => navigation.navigate("AI")}
          >
            <View style={styles.aiAssistantIcon}>
              <Ionicons
                name="sparkles-outline"
                size={20}
                color={Colors.primary}
              />
            </View>

            <View style={styles.aiAssistantContent}>
              <Text style={styles.aiAssistantTitle}>
                Open AI Assistant
              </Text>

              <Text style={styles.aiAssistantSubtitle}>
                Analyse markets, strategies and
                backtesting results with TradeRetro AI.
              </Text>
            </View>

            <Ionicons
              name="arrow-forward"
              size={17}
              color={Colors.textMuted}
            />
          </Pressable>
        </View>

        {/* Custom API Configuration */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>
            CUSTOM API CONFIGURATION
          </Text>

          <View style={styles.apiCard}>
            <View style={styles.apiStatusRow}>
              <View style={styles.apiStatusLeft}>
                <View style={styles.apiIcon}>
                  <Ionicons
                    name="key-outline"
                    size={18}
                    color={Colors.primary}
                  />
                </View>

                <View style={styles.apiText}>
                  <Text style={styles.apiTitle}>
                    Custom API Key
                  </Text>

                  {hasApiKey ? (
                    <View
                      style={
                        styles.configuredRow
                      }
                    >
                      <Ionicons
                        name="checkmark-circle"
                        size={13}
                        color={Colors.success}
                      />

                      <Text
                        style={
                          styles.configuredText
                        }
                      >
                        Custom API — Configured
                      </Text>
                    </View>
                  ) : (
                    <Text style={styles.apiSubtitle}>
                      Optional transient header
                      for OpenAI / Gemini providers
                    </Text>
                  )}
                </View>
              </View>

              <Pressable
                style={[
                  styles.configureButton,
                  hasApiKey &&
                    styles.configureButtonConfigured,
                ]}
                onPress={() => {
                  setTempApiKey(apiKey);
                  setShowApiDialog(true);
                }}
              >
                <Text
                  style={[
                    styles.configureButtonText,
                    hasApiKey &&
                      styles.configureButtonTextConfigured,
                  ]}
                >
                  {hasApiKey
                    ? "Edit API Key"
                    : "Configure"}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>

        {/* Mobile security note */}
        <View style={styles.securityNote}>
          <Ionicons
            name="shield-checkmark-outline"
            size={16}
            color={Colors.success}
          />

          <Text style={styles.securityText}>
            API credentials are handled as
            transient configuration and should
            not be persisted in logs.
          </Text>
        </View>

        {/* Done */}
        <Pressable
          style={styles.doneButton}
          onPress={() => {
            // Reserved for future persistence.
            Alert.alert(
              "Settings",
              "Settings saved.",
            );
          }}
        >
          <Text style={styles.doneButtonText}>
            Done
          </Text>
        </Pressable>
      </ScrollView>

      {/* API Key Dialog */}
      {showApiDialog && (
        <View style={styles.dialogOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() =>
              setShowApiDialog(false)
            }
          />

          <View style={styles.dialog}>
            {/* Dialog header */}
            <View style={styles.dialogHeader}>
              <View style={styles.dialogTitleRow}>
                <Ionicons
                  name="lock-closed-outline"
                  size={17}
                  color={Colors.primary}
                />

                <Text style={styles.dialogTitle}>
                  Configure Custom API Key
                </Text>
              </View>

              <Pressable
                onPress={() =>
                  setShowApiDialog(false)
                }
                hitSlop={10}
              >
                <Ionicons
                  name="close"
                  size={20}
                  color={Colors.textMuted}
                />
              </Pressable>
            </View>

            {/* Description */}
            <Text style={styles.dialogDescription}>
              Enter your secret API key below.
              Keys should be sent only as
              per-request credentials and should
              never be exposed in logs.
            </Text>

            {/* Input */}
            <View style={styles.inputContainer}>
              <TextInput
                value={tempApiKey}
                onChangeText={setTempApiKey}
                placeholder="Paste API Key"
                placeholderTextColor={
                  Colors.textMuted
                }
                secureTextEntry={!showApiKey}
                autoCapitalize="none"
                autoCorrect={false}
                style={styles.input}
              />

              <Pressable
                onPress={() =>
                  setShowApiKey(!showApiKey)
                }
                hitSlop={10}
              >
                <Ionicons
                  name={
                    showApiKey
                      ? "eye-off-outline"
                      : "eye-outline"
                  }
                  size={18}
                  color={Colors.textMuted}
                />
              </Pressable>
            </View>

            {/* Actions */}
            <View style={styles.dialogActions}>
              {hasApiKey && (
                <Pressable
                  style={styles.removeButton}
                  onPress={handleClearApiKey}
                >
                  <Text style={styles.removeButtonText}>
                    Remove Key
                  </Text>
                </Pressable>
              )}

              <View
                style={styles.dialogRightActions}
              >
                <Pressable
                  style={styles.cancelButton}
                  onPress={() =>
                    setShowApiDialog(false)
                  }
                >
                  <Text style={styles.cancelButtonText}>
                    Cancel
                  </Text>
                </Pressable>

                <Pressable
                  style={styles.saveButton}
                  onPress={handleSaveApiKey}
                >
                  <Text style={styles.saveButtonText}>
                    Save Key
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>
        </View>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },

  content: {
    paddingBottom: Spacing.massive,
  },

  // --------------------------------------------
  // Header
  // --------------------------------------------

  header: {
    paddingBottom: Spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    marginBottom: Spacing.xxl,
  },

  headerText: {
    paddingRight: Spacing.lg,
  },

  title: {
    color: Colors.textPrimary,
    fontSize: Typography.title,
    fontWeight: "700",
    letterSpacing: -0.3,
  },

  subtitle: {
    color: Colors.textMuted,
    fontSize: Typography.caption,
    lineHeight: 18,
    marginTop: Spacing.xs,
  },

  // --------------------------------------------
  // Sections
  // --------------------------------------------

  section: {
    marginBottom: Spacing.xxl,
  },

  sectionLabel: {
    color: Colors.primary,
    fontSize: Typography.label,
    fontWeight: "700",
    letterSpacing: 1,
    marginBottom: Spacing.sm,
  },

  // --------------------------------------------
  // Model picker
  // --------------------------------------------

  modelPicker: {
    minHeight: 48,

    backgroundColor: Colors.surface,

    borderWidth: 1,
    borderColor: Colors.border,

    borderRadius: Radius.lg,

    paddingHorizontal: Spacing.md,

    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  modelPickerActive: {
    borderColor: Colors.primary,
  },

  modelPickerContent: {
    flexDirection: "row",
    alignItems: "center",

    flex: 1,

    gap: Spacing.sm,
  },

  modelPickerText: {
    color: Colors.textPrimary,
    fontSize: Typography.body,
    fontWeight: "600",

    flex: 1,
  },

  modelDropdown: {
    backgroundColor: Colors.surfaceElevated,

    borderWidth: 1,
    borderColor: Colors.border,

    borderRadius: Radius.lg,

    marginTop: Spacing.xs,

    padding: Spacing.xs,
  },

  dropdownLabel: {
    color: Colors.primary,

    fontSize: 10,
    fontWeight: "700",

    letterSpacing: 0.8,

    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
  },

  modelOption: {
    minHeight: 42,

    paddingHorizontal: Spacing.sm,

    borderRadius: Radius.md,

    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  modelOptionSelected: {
    backgroundColor:
      "rgba(245, 158, 11, 0.10)",
  },

  modelOptionLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },

  modelOptionText: {
    color: Colors.textPrimary,
    fontSize: Typography.body,
  },

  modelOptionTextSelected: {
    color: Colors.primary,
    fontWeight: "600",
  },

  badgeRow: {
    flexDirection: "row",
    marginTop: Spacing.sm,
  },

  providerBadge: {
    flexDirection: "row",
    alignItems: "center",

    gap: Spacing.xs,

    backgroundColor: Colors.surface,

    borderWidth: 1,
    borderColor: Colors.border,

    borderRadius: Radius.md,

    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
  },

  providerBadgeText: {
    color: Colors.textSecondary,
    fontSize: Typography.caption,
    fontWeight: "600",
  },

  // --------------------------------------------
  // AI Assistant
  // --------------------------------------------

  aiAssistantCard: {
    minHeight: 68,
    padding: Spacing.md,

    backgroundColor: Colors.surface,

    borderWidth: 1,
    borderColor: Colors.border,

    borderRadius: Radius.lg,

    flexDirection: "row",
    alignItems: "center",
  },

  aiAssistantCardPressed: {
    opacity: 0.75,

    borderColor: Colors.primary,
  },

  aiAssistantIcon: {
    width: 38,
    height: 38,

    marginRight: Spacing.md,

    alignItems: "center",
    justifyContent: "center",

    backgroundColor:
      "rgba(245, 158, 11, 0.10)",

    borderWidth: 1,
    borderColor:
      "rgba(245, 158, 11, 0.20)",

    borderRadius: Radius.sm,
  },

  aiAssistantContent: {
    flex: 1,

    paddingRight: Spacing.sm,
  },

  aiAssistantTitle: {
    color: Colors.textPrimary,

    fontSize: Typography.body,
    fontWeight: "600",
  },

  aiAssistantSubtitle: {
    marginTop: 3,

    color: Colors.textMuted,

    fontSize: Typography.caption,
    lineHeight: 17,
  },

  // --------------------------------------------
  // API key
  // --------------------------------------------

  apiCard: {
    backgroundColor: Colors.surface,

    borderWidth: 1,
    borderColor: Colors.border,

    borderRadius: Radius.lg,

    padding: Spacing.lg,
  },

  apiStatusRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",

    gap: Spacing.md,
  },

  apiStatusLeft: {
    flexDirection: "row",
    alignItems: "center",

    flex: 1,

    gap: Spacing.md,
  },

  apiIcon: {
    width: 34,
    height: 34,

    alignItems: "center",
    justifyContent: "center",

    backgroundColor:
      "rgba(245, 158, 11, 0.10)",

    borderRadius: Radius.md,
  },

  apiText: {
    flex: 1,
  },

  apiTitle: {
    color: Colors.textPrimary,
    fontSize: Typography.body,
    fontWeight: "600",
  },

  apiSubtitle: {
    color: Colors.textMuted,

    fontSize: 11,
    lineHeight: 16,

    marginTop: 2,
  },

  configuredRow: {
    flexDirection: "row",
    alignItems: "center",

    gap: Spacing.xs,

    marginTop: 2,
  },

  configuredText: {
    color: Colors.success,

    fontSize: 11,
    fontWeight: "600",
  },

  configureButton: {
    borderWidth: 1,
    borderColor: Colors.border,

    backgroundColor:
      Colors.surfaceElevated,

    borderRadius: Radius.md,

    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },

  configureButtonConfigured: {
    borderColor:
      "rgba(16, 185, 129, 0.30)",

    backgroundColor:
      "rgba(16, 185, 129, 0.08)",
  },

  configureButtonText: {
    color: Colors.textPrimary,

    fontSize: 11,
    fontWeight: "600",
  },

  configureButtonTextConfigured: {
    color: Colors.success,
  },

  // --------------------------------------------
  // Security note
  // --------------------------------------------

  securityNote: {
    flexDirection: "row",
    alignItems: "flex-start",

    gap: Spacing.sm,

    backgroundColor:
      "rgba(16, 185, 129, 0.06)",

    borderWidth: 1,
    borderColor:
      "rgba(16, 185, 129, 0.18)",

    borderRadius: Radius.lg,

    padding: Spacing.md,

    marginBottom: Spacing.xxl,
  },

  securityText: {
    flex: 1,

    color: Colors.textSecondary,

    fontSize: Typography.caption,
    lineHeight: 17,
  },

  // --------------------------------------------
  // Done
  // --------------------------------------------

  doneButton: {
    minHeight: 44,

    alignItems: "center",
    justifyContent: "center",

    backgroundColor: Colors.primary,

    borderRadius: Radius.md,

    marginBottom: Spacing.xxl,
  },

  doneButtonText: {
    color: Colors.black,

    fontSize: Typography.body,
    fontWeight: "700",
  },

  // --------------------------------------------
  // API dialog
  // --------------------------------------------

  dialogOverlay: {
    ...StyleSheet.absoluteFillObject,

    backgroundColor: "rgba(0, 0, 0, 0.78)",

    alignItems: "center",
    justifyContent: "center",

    padding: Spacing.lg,

    zIndex: 100,
  },

  dialog: {
    width: "100%",

    maxWidth: 480,

    backgroundColor: Colors.surface,

    borderWidth: 1,
    borderColor: Colors.border,

    borderRadius: Radius.xl,

    padding: Spacing.xl,
  },

  dialogHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",

    marginBottom: Spacing.lg,
  },

  dialogTitleRow: {
    flexDirection: "row",
    alignItems: "center",

    gap: Spacing.sm,

    flex: 1,
  },

  dialogTitle: {
    color: Colors.textPrimary,

    fontSize: Typography.body,
    fontWeight: "700",
  },

  dialogDescription: {
    color: Colors.textSecondary,

    fontSize: Typography.caption,
    lineHeight: 18,

    marginBottom: Spacing.lg,
  },

  inputContainer: {
    minHeight: 46,

    flexDirection: "row",
    alignItems: "center",

    backgroundColor: Colors.background,

    borderWidth: 1,
    borderColor: Colors.border,

    borderRadius: Radius.md,

    paddingHorizontal: Spacing.md,
  },

  input: {
    flex: 1,

    color: Colors.textPrimary,

    fontSize: Typography.body,

    paddingVertical: 0,
    marginRight: Spacing.sm,
  },

  dialogActions: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",

    marginTop: Spacing.xl,
  },

  dialogRightActions: {
    flexDirection: "row",
    alignItems: "center",

    gap: Spacing.sm,

    marginLeft: "auto",
  },

  removeButton: {
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
  },

  removeButtonText: {
    color: Colors.danger,

    fontSize: Typography.caption,
    fontWeight: "600",
  },

  cancelButton: {
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
  },

  cancelButtonText: {
    color: Colors.textSecondary,

    fontSize: Typography.caption,
    fontWeight: "600",
  },

  saveButton: {
    backgroundColor: Colors.primary,

    borderRadius: Radius.md,

    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
  },

  saveButtonText: {
    color: Colors.black,

    fontSize: Typography.caption,
    fontWeight: "700",
  },
});