import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";

import ScreenContainer from "../../components/common/ScreenContainer";

import {
  Colors,
  Radius,
  Spacing,
  Typography,
} from "../../theme";

import {
  AIMessage,
  AIModel,
} from "../../types/AI";

import {
  checkAIHealth,
  fetchAIModels,
  generateAIResponse,
  MODE_CHAT,
} from "../../services/aiService";

/* =====================================================
   CONSTANTS
===================================================== */

const DEFAULT_MODEL_ID = "llama3.2";

const QUICK_PROMPTS = [
  "Analyze the current market condition",
  "Explain how I can improve my strategy",
  "What should I check before running a backtest?",
  "Explain my trading risk",
];

/* =====================================================
   HELPERS
===================================================== */

function createMessage(
  role: AIMessage["role"],
  content: string,
): AIMessage {
  return {
    id: `${Date.now()}-${Math.random()
      .toString(36)
      .slice(2)}`,
    role,
    content,
    timestamp: Date.now(),
  };
}

function getResponseText(
  response: Record<string, unknown>,
): string {
  const possibleValues = [
    response.response,
    response.answer,
    response.content,
  ];

  for (const value of possibleValues) {
    if (
      typeof value === "string" &&
      value.trim().length > 0
    ) {
      return value.trim();
    }
  }

  return "The AI returned an empty response.";
}

/* =====================================================
   SCREEN
===================================================== */

export default function AIScreen() {
  const scrollViewRef =
    useRef<ScrollView>(null);

  const inputRef =
    useRef<TextInput>(null);

  const [messages, setMessages] =
    useState<AIMessage[]>([]);

  const [input, setInput] =
    useState("");

  const [models, setModels] =
    useState<AIModel[]>([]);

  const [selectedModel, setSelectedModel] =
    useState<AIModel | null>(null);

  const [showModelPicker, setShowModelPicker] =
    useState(false);

  const [loadingModels, setLoadingModels] =
    useState(true);

  const [sending, setSending] =
    useState(false);

  const [aiAvailable, setAiAvailable] =
    useState<boolean | null>(null);

  const [error, setError] =
    useState<string | null>(null);

  /* ===================================================
     LOAD AI
  =================================================== */

  const loadAI = useCallback(async () => {
    setLoadingModels(true);
    setError(null);

    try {
      const [availableModels] =
        await Promise.all([
          fetchAIModels(),
          checkAIHealth(),
        ]);

      setModels(availableModels);

      const preferredModel =
        availableModels.find(
          (model) =>
            model.id === DEFAULT_MODEL_ID,
        );

      const firstAvailableModel =
        availableModels.find(
          (model) =>
            model.available !== false,
        );

      const selected =
        preferredModel ??
        firstAvailableModel ??
        availableModels[0] ??
        null;

      setSelectedModel(selected);
      setAiAvailable(true);
    } catch (err) {
      console.error(
        "AI initialization failed:",
        err,
      );

      setAiAvailable(false);

      setError(
        "Unable to connect to the TradeRetro AI service.",
      );
    } finally {
      setLoadingModels(false);
    }
  }, []);

  useEffect(() => {
    loadAI();
  }, [loadAI]);

  /* ===================================================
     SEND MESSAGE
  =================================================== */

  const sendMessage = useCallback(
    async (textOverride?: string) => {
      const text = (
        textOverride ?? input
      ).trim();

      if (!text || sending) {
        return;
      }

      if (!selectedModel) {
        setError(
          "No AI model is currently available.",
        );

        return;
      }

      const userMessage =
        createMessage("user", text);

      setMessages((previous) => [
        ...previous,
        userMessage,
      ]);

      setInput("");
      setError(null);
      setSending(true);

      requestAnimationFrame(() => {
        scrollViewRef.current?.scrollToEnd({
          animated: true,
        });
      });

      try {
        const response =
          await generateAIResponse({
            user_query: text,
            provider_name:
              selectedModel.id ??
              DEFAULT_MODEL_ID,
            mode: MODE_CHAT,
          });

        const assistantText =
          getResponseText(response);

        const assistantMessage =
          createMessage(
            "assistant",
            assistantText,
          );

        setMessages((previous) => [
          ...previous,
          assistantMessage,
        ]);

        requestAnimationFrame(() => {
          scrollViewRef.current?.scrollToEnd({
            animated: true,
          });
        });
      } catch (err) {
        console.error(
          "AI request failed:",
          err,
        );

        setError(
          "TradeRetro AI could not generate a response. Please check the AI service and try again.",
        );
      } finally {
        setSending(false);
      }
    },
    [
      input,
      selectedModel,
      sending,
    ],
  );

  /* ===================================================
     QUICK PROMPT
  =================================================== */

  const handleQuickPrompt = (
    prompt: string,
  ) => {
    sendMessage(prompt);
  };

  /* ===================================================
     CLEAR CHAT
  =================================================== */

  const clearConversation = () => {
    if (sending) {
      return;
    }

    setMessages([]);
    setError(null);
  };

  /* ===================================================
     STATUS
  =================================================== */

  const statusText = useMemo(() => {
    if (loadingModels) {
      return "INITIALIZING";
    }

    if (aiAvailable === false) {
      return "OFFLINE";
    }

    if (sending) {
      return "THINKING";
    }

    return "READY";
  }, [
    loadingModels,
    aiAvailable,
    sending,
  ]);

  const statusColor =
    aiAvailable === false
      ? Colors.danger
      : sending
        ? Colors.primary
        : Colors.success;

  /* ===================================================
     RENDER
  =================================================== */

  return (
    <ScreenContainer>
      <KeyboardAvoidingView
        style={styles.keyboardContainer}
        behavior={
          Platform.OS === "ios"
            ? "padding"
            : undefined
        }
      >
        {/* =================================================
            HEADER
        ================================================= */}

        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <View style={styles.aiIcon}>
              <Ionicons
                name="sparkles-outline"
                size={20}
                color={Colors.primary}
              />
            </View>

            <View style={styles.headerText}>
              <View style={styles.titleRow}>
                <Text style={styles.title}>
                  TradeRetro AI
                </Text>

                <View style={styles.statusBadge}>
                  <View
                    style={[
                      styles.statusDot,
                      {
                        backgroundColor:
                          statusColor,
                      },
                    ]}
                  />

                  <Text style={styles.statusText}>
                    {statusText}
                  </Text>
                </View>
              </View>

              <Text style={styles.subtitle}>
                Market, strategy and backtesting
                intelligence.
              </Text>
            </View>
          </View>

          <Pressable
            onPress={clearConversation}
            disabled={
              messages.length === 0 ||
              sending
            }
            style={({ pressed }) => [
              styles.clearButton,
              pressed &&
                styles.clearButtonPressed,
              (messages.length === 0 ||
                sending) &&
                styles.clearButtonDisabled,
            ]}
          >
            <Ionicons
              name="trash-outline"
              size={17}
              color={Colors.textMuted}
            />
          </Pressable>
        </View>

        {/* =================================================
            MODEL SELECTOR
        ================================================= */}

        <View style={styles.modelSection}>
          <Text style={styles.sectionLabel}>
            AI MODEL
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
            disabled={loadingModels}
          >
            <View style={styles.modelPickerLeft}>
              <View style={styles.modelIcon}>
                <Ionicons
                  name="hardware-chip-outline"
                  size={17}
                  color={Colors.primary}
                />
              </View>

              <View style={styles.modelInfo}>
                <Text
                  style={styles.modelName}
                  numberOfLines={1}
                >
                  {loadingModels
                    ? "Loading models..."
                    : selectedModel?.name ??
                      "No model available"}
                </Text>

                <Text
                  style={styles.modelProvider}
                >
                  {selectedModel?.provider ??
                    "TradeRetro AI"}
                </Text>
              </View>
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

          {showModelPicker &&
            models.length > 0 && (
              <View style={styles.modelDropdown}>
                <Text
                  style={styles.dropdownLabel}
                >
                  AVAILABLE MODELS
                </Text>

                {models.map((model) => {
                  const selected =
                    model.id ===
                    selectedModel?.id;

                  const unavailable =
                    model.available === false;

                  return (
                    <Pressable
                      key={
                        model.id ??
                        model.name
                      }
                      disabled={unavailable}
                      style={[
                        styles.modelOption,
                        selected &&
                          styles.modelOptionSelected,
                        unavailable &&
                          styles.modelOptionDisabled,
                      ]}
                      onPress={() => {
                        setSelectedModel(model);
                        setShowModelPicker(
                          false,
                        );
                      }}
                    >
                      <View
                        style={
                          styles.modelOptionLeft
                        }
                      >
                        <Ionicons
                          name={
                            model.provider ===
                            "ollama"
                              ? "hardware-chip-outline"
                              : model.provider ===
                                  "mock"
                                ? "flask-outline"
                                : "cloud-outline"
                          }
                          size={16}
                          color={
                            selected
                              ? Colors.primary
                              : Colors.textSecondary
                          }
                        />

                        <View
                          style={
                            styles.modelOptionInfo
                          }
                        >
                          <Text
                            style={[
                              styles.modelOptionText,
                              selected &&
                                styles.modelOptionTextSelected,
                            ]}
                            numberOfLines={1}
                          >
                            {model.name}
                          </Text>

                          <Text
                            style={
                              styles.modelOptionProvider
                            }
                          >
                            {model.provider ??
                              "unknown"}
                          </Text>
                        </View>
                      </View>

                      {selected && (
                        <Ionicons
                          name="checkmark"
                          size={17}
                          color={
                            Colors.primary
                          }
                        />
                      )}
                    </Pressable>
                  );
                })}
              </View>
            )}
        </View>

        {/* =================================================
            ERROR
        ================================================= */}

        {error && (
          <View style={styles.errorCard}>
            <Ionicons
              name="warning-outline"
              size={17}
              color={Colors.danger}
            />

            <Text style={styles.errorText}>
              {error}
            </Text>

            <Pressable
              onPress={loadAI}
              hitSlop={8}
            >
              <Text style={styles.retryText}>
                Retry
              </Text>
            </Pressable>
          </View>
        )}

        {/* =================================================
            CHAT
        ================================================= */}

        <ScrollView
          ref={scrollViewRef}
          style={styles.chat}
          contentContainerStyle={[
            styles.chatContent,
            messages.length === 0 &&
              styles.chatContentEmpty,
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() =>
            scrollViewRef.current?.scrollToEnd(
              {
                animated: true,
              },
            )
          }
        >
          {messages.length === 0 ? (
            <View style={styles.emptyState}>
              <View style={styles.emptyIcon}>
                <Ionicons
                  name="sparkles"
                  size={25}
                  color={Colors.primary}
                />
              </View>

              <Text style={styles.emptyTitle}>
                TradeRetro Intelligence
              </Text>

              <Text
                style={styles.emptyDescription}
              >
                Ask questions about markets,
                strategies, risk, or backtesting.
                Your AI copilot will help interpret
                the information.
              </Text>

              <View
                style={styles.quickPromptSection}
              >
                <Text
                  style={styles.quickPromptLabel}
                >
                  TRY ASKING
                </Text>

                {QUICK_PROMPTS.map(
                  (prompt) => (
                    <Pressable
                      key={prompt}
                      onPress={() =>
                        handleQuickPrompt(
                          prompt,
                        )
                      }
                      disabled={
                        sending ||
                        !selectedModel
                      }
                      style={({
                        pressed,
                      }) => [
                        styles.quickPrompt,
                        pressed &&
                          styles.quickPromptPressed,
                      ]}
                    >
                      <Text
                        style={
                          styles.quickPromptText
                        }
                      >
                        {prompt}
                      </Text>

                      <Ionicons
                        name="arrow-forward"
                        size={14}
                        color={
                          Colors.textMuted
                        }
                      />
                    </Pressable>
                  ),
                )}
              </View>
            </View>
          ) : (
            <View style={styles.messageList}>
              {messages.map((message) => {
                const isUser =
                  message.role ===
                  "user";

                return (
                  <View
                    key={message.id}
                    style={[
                      styles.messageRow,
                      isUser &&
                        styles.messageRowUser,
                    ]}
                  >
                    {!isUser && (
                      <View
                        style={
                          styles.messageAvatar
                        }
                      >
                        <Ionicons
                          name="sparkles-outline"
                          size={15}
                          color={
                            Colors.primary
                          }
                        />
                      </View>
                    )}

                    <View
                      style={[
                        styles.messageBubble,
                        isUser
                          ? styles.userBubble
                          : styles.assistantBubble,
                      ]}
                    >
                      <Text
                        style={[
                          styles.messageRole,
                          isUser
                            ? styles.userRole
                            : styles.assistantRole,
                        ]}
                      >
                        {isUser
                          ? "YOU"
                          : "TRADERETRO AI"}
                      </Text>

                      <Text
                        style={
                          styles.messageText
                        }
                      >
                        {message.content}
                      </Text>
                    </View>
                  </View>
                );
              })}

              {sending && (
                <View
                  style={styles.messageRow}
                >
                  <View
                    style={styles.messageAvatar}
                  >
                    <Ionicons
                      name="sparkles-outline"
                      size={15}
                      color={Colors.primary}
                    />
                  </View>

                  <View
                    style={[
                      styles.messageBubble,
                      styles.assistantBubble,
                      styles.loadingBubble,
                    ]}
                  >
                    <Text
                      style={
                        styles.messageRole
                      }
                    >
                      TRADERETRO AI
                    </Text>

                    <View
                      style={
                        styles.loadingRow
                      }
                    >
                      <ActivityIndicator
                        size="small"
                        color={
                          Colors.primary
                        }
                      />

                      <Text
                        style={
                          styles.loadingText
                        }
                      >
                        Analyzing...
                      </Text>
                    </View>
                  </View>
                </View>
              )}
            </View>
          )}
        </ScrollView>

        {/* =================================================
            INPUT
        ================================================= */}

        <View style={styles.inputArea}>
          <View style={styles.inputContainer}>
            <TextInput
              ref={inputRef}
              value={input}
              onChangeText={setInput}
              placeholder={
                selectedModel
                  ? "Ask TradeRetro AI..."
                  : "AI model unavailable"
              }
              placeholderTextColor={
                Colors.textMuted
              }
              editable={
                !sending &&
                !!selectedModel
              }
              multiline
              maxLength={2000}
              autoCorrect
              style={styles.input}
              onSubmitEditing={() => {
                if (
                  Platform.OS ===
                  "android"
                ) {
                  sendMessage();
                }
              }}
            />

            <Pressable
              onPress={() => sendMessage()}
              disabled={
                !input.trim() ||
                sending ||
                !selectedModel
              }
              style={({ pressed }) => [
                styles.sendButton,
                pressed &&
                  styles.sendButtonPressed,
                (!input.trim() ||
                  sending ||
                  !selectedModel) &&
                  styles.sendButtonDisabled,
              ]}
            >
              {sending ? (
                <ActivityIndicator
                  size="small"
                  color={Colors.black}
                />
              ) : (
                <Ionicons
                  name="arrow-up"
                  size={18}
                  color={Colors.black}
                />
              )}
            </Pressable>
          </View>

          <Text style={styles.inputHint}>
            AI responses are informational and
            should not be treated as financial advice.
          </Text>
        </View>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}

/* =====================================================
   STYLES
===================================================== */

const styles = StyleSheet.create({
  keyboardContainer: {
    flex: 1,
  },

  /* ===================================================
     HEADER
  =================================================== */

  header: {
    paddingBottom: Spacing.md,

    borderBottomWidth: 1,
    borderBottomColor: Colors.border,

    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  headerLeft: {
    flex: 1,

    flexDirection: "row",
    alignItems: "center",

    paddingRight: Spacing.md,
  },

  aiIcon: {
    width: 40,
    height: 40,

    marginRight: Spacing.md,

    alignItems: "center",
    justifyContent: "center",

    backgroundColor:
      "rgba(245, 158, 11, 0.10)",

    borderWidth: 1,
    borderColor:
      "rgba(245, 158, 11, 0.20)",

    borderRadius: Radius.md,
  },

  headerText: {
    flex: 1,
  },

  titleRow: {
    flexDirection: "row",
    alignItems: "center",

    flexWrap: "wrap",
  },

  title: {
    color: Colors.textPrimary,

    fontSize: Typography.title,
    fontWeight: "700",

    letterSpacing: -0.3,

    marginRight: Spacing.sm,
  },

  subtitle: {
    marginTop: 3,

    color: Colors.textMuted,

    fontSize: Typography.caption,
    lineHeight: 17,
  },

  statusBadge: {
    flexDirection: "row",
    alignItems: "center",

    paddingHorizontal: 7,
    paddingVertical: 4,

    backgroundColor: Colors.surface,

    borderWidth: 1,
    borderColor: Colors.border,

    borderRadius: Radius.sm,
  },

  statusDot: {
    width: 5,
    height: 5,

    marginRight: 5,

    borderRadius: 3,
  },

  statusText: {
    color: Colors.textMuted,

    fontSize: 8,
    fontWeight: "700",

    letterSpacing: 0.7,
  },

  clearButton: {
    width: 34,
    height: 34,

    alignItems: "center",
    justifyContent: "center",

    backgroundColor: Colors.surface,

    borderWidth: 1,
    borderColor: Colors.border,

    borderRadius: Radius.sm,
  },

  clearButtonPressed: {
    opacity: 0.6,
  },

  clearButtonDisabled: {
    opacity: 0.35,
  },

  /* ===================================================
     MODEL
  =================================================== */

  modelSection: {
    marginTop: Spacing.lg,

    zIndex: 10,
  },

  sectionLabel: {
    color: Colors.primary,

    fontSize: Typography.label,
    fontWeight: "700",

    letterSpacing: 1,

    marginBottom: Spacing.sm,
  },

  modelPicker: {
    minHeight: 50,

    paddingHorizontal: Spacing.md,

    backgroundColor: Colors.surface,

    borderWidth: 1,
    borderColor: Colors.border,

    borderRadius: Radius.lg,

    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  modelPickerActive: {
    borderColor: Colors.primary,
  },

  modelPickerLeft: {
    flex: 1,

    flexDirection: "row",
    alignItems: "center",
  },

  modelIcon: {
    width: 32,
    height: 32,

    marginRight: Spacing.sm,

    alignItems: "center",
    justifyContent: "center",

    backgroundColor:
      "rgba(245, 158, 11, 0.08)",

    borderRadius: Radius.sm,
  },

  modelInfo: {
    flex: 1,
  },

  modelName: {
    color: Colors.textPrimary,

    fontSize: Typography.body,
    fontWeight: "600",
  },

  modelProvider: {
    marginTop: 2,

    color: Colors.textMuted,

    fontSize: 10,

    textTransform: "uppercase",
    letterSpacing: 0.5,
  },

  modelDropdown: {
    marginTop: Spacing.xs,

    padding: Spacing.xs,

    backgroundColor:
      Colors.surfaceElevated,

    borderWidth: 1,
    borderColor: Colors.border,

    borderRadius: Radius.lg,
  },

  dropdownLabel: {
    color: Colors.primary,

    fontSize: 9,
    fontWeight: "700",

    letterSpacing: 0.8,

    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
  },

  modelOption: {
    minHeight: 46,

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

  modelOptionDisabled: {
    opacity: 0.4,
  },

  modelOptionLeft: {
    flex: 1,

    flexDirection: "row",
    alignItems: "center",

    marginRight: Spacing.sm,
  },

  modelOptionInfo: {
    flex: 1,

    marginLeft: Spacing.sm,
  },

  modelOptionText: {
    color: Colors.textPrimary,

    fontSize: Typography.caption,
  },

  modelOptionTextSelected: {
    color: Colors.primary,
    fontWeight: "600",
  },

  modelOptionProvider: {
    marginTop: 1,

    color: Colors.textMuted,

    fontSize: 9,

    textTransform: "uppercase",
    letterSpacing: 0.4,
  },

  /* ===================================================
     ERROR
  =================================================== */

  errorCard: {
    marginTop: Spacing.md,

    padding: Spacing.md,

    backgroundColor:
      "rgba(239, 68, 68, 0.06)",

    borderWidth: 1,
    borderColor:
      "rgba(239, 68, 68, 0.20)",

    borderRadius: Radius.md,

    flexDirection: "row",
    alignItems: "center",
  },

  errorText: {
    flex: 1,

    marginHorizontal: Spacing.sm,

    color: Colors.textSecondary,

    fontSize: Typography.caption,
    lineHeight: 17,
  },

  retryText: {
    color: Colors.primary,

    fontSize: Typography.caption,
    fontWeight: "700",
  },

  /* ===================================================
     CHAT
  =================================================== */

  chat: {
    flex: 1,

    marginTop: Spacing.md,
  },

  chatContent: {
    paddingBottom: Spacing.md,
  },

  chatContentEmpty: {
    flexGrow: 1,
    justifyContent: "center",
  },

  emptyState: {
    width: "100%",

    alignItems: "center",

    paddingVertical: Spacing.xl,
  },

  emptyIcon: {
    width: 54,
    height: 54,

    marginBottom: Spacing.md,

    alignItems: "center",
    justifyContent: "center",

    backgroundColor:
      "rgba(245, 158, 11, 0.10)",

    borderWidth: 1,
    borderColor:
      "rgba(245, 158, 11, 0.20)",

    borderRadius: Radius.lg,
  },

  emptyTitle: {
    color: Colors.textPrimary,

    fontSize: 20,
    fontWeight: "600",

    textAlign: "center",
  },

  emptyDescription: {
    maxWidth: 340,

    marginTop: Spacing.sm,

    color: Colors.textSecondary,

    fontSize: Typography.caption,
    lineHeight: 18,

    textAlign: "center",
  },

  quickPromptSection: {
    width: "100%",

    marginTop: Spacing.xl,
  },

  quickPromptLabel: {
    color: Colors.primary,

    fontSize: 9,
    fontWeight: "700",

    letterSpacing: 1,

    marginBottom: Spacing.sm,
  },

  quickPrompt: {
    minHeight: 42,

    marginBottom: Spacing.xs,

    paddingHorizontal: Spacing.md,

    backgroundColor: Colors.surface,

    borderWidth: 1,
    borderColor: Colors.border,

    borderRadius: Radius.md,

    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  quickPromptPressed: {
    opacity: 0.7,

    borderColor: Colors.primary,
  },

  quickPromptText: {
    flex: 1,

    marginRight: Spacing.sm,

    color: Colors.textSecondary,

    fontSize: Typography.caption,
  },

  /* ===================================================
     MESSAGES
  =================================================== */

  messageList: {
    paddingVertical: Spacing.sm,
  },

  messageRow: {
    marginBottom: Spacing.md,

    flexDirection: "row",
    alignItems: "flex-start",
  },

  messageRowUser: {
    justifyContent: "flex-end",
  },

  messageAvatar: {
    width: 30,
    height: 30,

    marginRight: Spacing.sm,

    alignItems: "center",
    justifyContent: "center",

    backgroundColor:
      "rgba(245, 158, 11, 0.10)",

    borderWidth: 1,
    borderColor:
      "rgba(245, 158, 11, 0.18)",

    borderRadius: Radius.sm,
  },

  messageBubble: {
    maxWidth: "82%",

    padding: Spacing.md,

    borderWidth: 1,

    borderRadius: Radius.lg,
  },

  assistantBubble: {
    backgroundColor: Colors.surface,

    borderColor: Colors.border,

    borderTopLeftRadius: Radius.sm,
  },

  userBubble: {
    backgroundColor:
      "rgba(245, 158, 11, 0.10)",

    borderColor:
      "rgba(245, 158, 11, 0.22)",

    borderTopRightRadius: Radius.sm,
  },

  messageRole: {
    marginBottom: Spacing.xs,

    fontSize: 8,
    fontWeight: "700",

    letterSpacing: 0.9,
  },

  assistantRole: {
    color: Colors.primary,
  },

  userRole: {
    color: Colors.textMuted,

    textAlign: "right",
  },

  messageText: {
    color: Colors.textPrimary,

    fontSize: Typography.body,
    lineHeight: 21,
  },

  loadingBubble: {
    minWidth: 150,
  },

  loadingRow: {
    flexDirection: "row",
    alignItems: "center",
  },

  loadingText: {
    marginLeft: Spacing.sm,

    color: Colors.textSecondary,

    fontSize: Typography.caption,
  },

  /* ===================================================
     INPUT
  =================================================== */

  inputArea: {
    paddingTop: Spacing.sm,

    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },

  inputContainer: {
    minHeight: 48,

    maxHeight: 120,

    paddingLeft: Spacing.md,
    paddingRight: Spacing.xs,

    backgroundColor: Colors.surface,

    borderWidth: 1,
    borderColor: Colors.border,

    borderRadius: Radius.lg,

    flexDirection: "row",
    alignItems: "flex-end",
  },

  input: {
    flex: 1,

    minHeight: 44,
    maxHeight: 112,

    paddingTop: Spacing.sm,
    paddingBottom: Spacing.sm,

    color: Colors.textPrimary,

    fontSize: Typography.body,
    lineHeight: 20,
  },

  sendButton: {
    width: 36,
    height: 36,

    marginBottom: 5,

    alignItems: "center",
    justifyContent: "center",

    backgroundColor: Colors.primary,

    borderRadius: Radius.sm,
  },

  sendButtonPressed: {
    opacity: 0.75,
  },

  sendButtonDisabled: {
    opacity: 0.35,
  },

  inputHint: {
    marginTop: Spacing.xs,

    color: Colors.textMuted,

    fontSize: 9,
    lineHeight: 13,

    textAlign: "center",
  },
});