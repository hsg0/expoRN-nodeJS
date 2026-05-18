import { useEffect, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Header from "../../components/Header";
import MedicationDetailModal from "../../components/MedicationDetailModal";
import colorTheme from "../../extra/colorTheme";
import { API_BASE_URL } from "../../extra/apiConfig";
import { useCart } from "../../extra/cartContext";

const CONVERSATION_ID_STORAGE_KEY = "rx_ai_conversation_id";

const WELCOME_MESSAGE = {
  id: "welcome-message",
  role: "assistant",
  type: "text",
  text: "Welcome to Rx AI. Ask me about a medication or a medication category. I can show Canadian medication product options from the database for educational review only.",
};

const createConversationId = () => {
  return `conversation-${Date.now()}`;
};

const createMessageId = (prefix) => {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
};

const parseJsonResponse = (rawResponse, status) => {
  try {
    return rawResponse ? JSON.parse(rawResponse) : {};
  } catch (_parseError) {
    throw new Error(`Server returned a non-JSON response (${status}).`);
  }
};

const mapHistoryMessageToChatMessages = (savedMessage, index) => {
  const baseId =
    savedMessage._id || savedMessage.createdAt || `history-${index}`;

  if (
    savedMessage.role === "assistant" &&
    savedMessage.type === "medication_results"
  ) {
    const messages = [];

    if (savedMessage.text) {
      messages.push({
        id: `${baseId}-text`,
        role: "assistant",
        type: "text",
        text: savedMessage.text,
      });
    }

    if ((savedMessage.results || []).length > 0) {
      messages.push({
        id: `${baseId}-results`,
        role: "assistant",
        type: "medication_results",
        results: savedMessage.results,
      });
    }

    return messages;
  }

  return [
    {
      id: String(baseId),
      role: savedMessage.role || "assistant",
      type: savedMessage.type || "text",
      text: savedMessage.text || "",
    },
  ];
};

const HomeScreen = () => {
  console.log("HomeScreen rendered");
  console.log("API_BASE_URL:", API_BASE_URL);
  const { cartCount, addToCart } = useCart();
  const chatListRef = useRef(null);
  const [conversationId, setConversationId] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const [selectedMedication, setSelectedMedication] = useState(null);
  const [detailsVisible, setDetailsVisible] = useState(false);
  const [chatMessages, setChatMessages] = useState([WELCOME_MESSAGE]);

  useEffect(() => {
    let isMounted = true;

    const setupConversationId = async () => {
      try {
        console.log("Setting up conversationId...");

        const savedConversationId = await AsyncStorage.getItem(
          CONVERSATION_ID_STORAGE_KEY
        );

        if (savedConversationId) {
          console.log("Loaded saved conversationId:", savedConversationId);

          if (isMounted) {
            setConversationId(savedConversationId);
          }

          return;
        }

        const newConversationId = createConversationId();

        console.log("Created new conversationId:", newConversationId);

        await AsyncStorage.setItem(
          CONVERSATION_ID_STORAGE_KEY,
          newConversationId
        );

        if (isMounted) {
          setConversationId(newConversationId);
        }
      } catch (error) {
        console.log("setupConversationId error:", error);

        if (isMounted) {
          setConversationId(createConversationId());
        }
      }
    };

    setupConversationId();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    let isMounted = true;

    const loadChatHistory = async () => {
      if (!conversationId) {
        console.log("No conversationId yet. Skipping history load.");
        return;
      }

      try {
        setHistoryLoaded(false);
        console.log("Loading chat history for:", conversationId);

        const response = await fetch(
          `${API_BASE_URL}/api/chat/medication/${conversationId}/history`
        );
        const rawResponse = await response.text();
        const data = parseJsonResponse(rawResponse, response.status);

        console.log("Chat history response:", data);

        if (!isMounted || !response.ok || !data.success) {
          console.log("No saved history loaded");
          setHistoryLoaded(true);
          return;
        }

        const loadedMessages = (data.messages || []).flatMap(
          mapHistoryMessageToChatMessages
        );

        if (loadedMessages.length > 0) {
          setChatMessages(loadedMessages);
        }

        setHistoryLoaded(true);
      } catch (error) {
        console.log("Load chat history error:", error.message);
        setHistoryLoaded(true);
      }
    };

    loadChatHistory();

    return () => {
      isMounted = false;
    };
  }, [conversationId]);

  const addMessage = (newMessage) => {
    setChatMessages((prevMessages) => [...prevMessages, newMessage]);
  };

  const clearInput = () => {
    console.log("clearInput called");
    setMessage("");
  };

  const openMedicationDetails = (medication) => {
    console.log("openMedicationDetails called:", medication);

    setSelectedMedication(medication);
    setDetailsVisible(true);
  };

  const closeMedicationDetails = () => {
    console.log("closeMedicationDetails called");

    setDetailsVisible(false);
    setSelectedMedication(null);
  };

  const searchMedicationsFromMessage = async () => {
    let thinkingMessage = null;

    try {
      console.log("Send button pressed");
      console.log("User message:", message);

      const trimmedMessage = message.trim();

      if (!trimmedMessage) {
        console.log("Message is empty");
        return;
      }

      if (!conversationId) {
        console.log("No conversationId yet");
        return;
      }

      const userMessage = {
        id: createMessageId("user"),
        role: "user",
        type: "text",
        text: trimmedMessage,
      };

      addMessage(userMessage);
      setMessage("");
      setLoading(true);

      thinkingMessage = {
        id: createMessageId("assistant-thinking"),
        role: "assistant",
        type: "text",
        text: "Searching the Canadian medication database...",
      };

      addMessage(thinkingMessage);

      const response = await fetch(
        `${API_BASE_URL}/api/chat/medication`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            conversationId,
            message: trimmedMessage,
            limit: 5,
          }),
        }
      );

      const rawResponse = await response.text();
      const data = parseJsonResponse(rawResponse, response.status);

      console.log("Medication search response:", data);

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Medication search failed");
      }

      const results = data.results || [];

      if (data.nextStep === "select_product" && data.selectedProduct) {
        console.log("Backend selected product:", data.selectedProduct);

        addToCart(data.selectedProduct);

        const selectedProductMessage = {
          id: createMessageId("assistant-selected-product"),
          role: "assistant",
          type: "text",
          text: `${data.selectedProduct.brandName} was added to your demo cart from your message.`,
        };

        setChatMessages((prevMessages) => {
          const withoutThinking = prevMessages.filter(
            (item) => item.id !== thinkingMessage.id
          );

          return [
            ...withoutThinking,
            {
              id: createMessageId("assistant-answer"),
              role: "assistant",
              type: "text",
              text:
                data.reply ||
                "I selected the product from the previous results.",
            },
            selectedProductMessage,
          ];
        });

        return;
      }

      const assistantTextMessage = {
        id: createMessageId("assistant-answer"),
        role: "assistant",
        type: "text",
        text: data.reply || "Here are the medication product results I found.",
      };

      const resultsMessage = {
        id: createMessageId("assistant-results"),
        role: "assistant",
        type: "medication_results",
        results,
      };

      setChatMessages((prevMessages) => {
        const withoutThinking = prevMessages.filter(
          (item) => item.id !== thinkingMessage.id
        );

        if (results.length === 0) {
          return [...withoutThinking, assistantTextMessage];
        }

        return [...withoutThinking, assistantTextMessage, resultsMessage];
      });
    } catch (error) {
      console.log("Medication chat error:", error);

      const errorMessage = {
        id: createMessageId("assistant-error"),
        role: "assistant",
        type: "text",
        text: error.message || "Something went wrong while searching.",
        isError: true,
      };

      setChatMessages((prevMessages) => {
        const withoutThinking = thinkingMessage
          ? prevMessages.filter((item) => item.id !== thinkingMessage.id)
          : prevMessages;

        return [...withoutThinking, errorMessage];
      });
    } finally {
      setLoading(false);
    }
  };

  const addToDemoCart = (medication) => {
    console.log("Add to demo cart pressed:", medication);
    addToCart(medication);

    const cartMessage = {
      id: createMessageId("assistant-cart"),
      role: "assistant",
      type: "text",
      text: `${medication.brandName} was selected for the demo cart. Next we will connect this button to the real Cart tab. Prescription products require clinician/pharmacist review.`,
    };

    addMessage(cartMessage);
  };

  const resetConversation = async () => {
    try {
      console.log("resetConversation called");

      const newConversationId = createConversationId();

      await AsyncStorage.setItem(CONVERSATION_ID_STORAGE_KEY, newConversationId);

      setConversationId(newConversationId);
      setHistoryLoaded(true);
      setMessage("");
      setChatMessages([WELCOME_MESSAGE]);
    } catch (error) {
      console.log("resetConversation error:", error);
    }
  };

  const renderMedicationCard = (item) => {
    const mainIngredient = (item.activeIngredients || [])[0] || "N/A";
    const schedule = (item.schedules || [])[0] || "N/A";
    const form = (item.dosageForms || [])[0] || "N/A";

    return (
      <Pressable
        style={styles.card}
        onPress={() => openMedicationDetails(item)}
      >
        <Text style={styles.brandName} numberOfLines={2}>
          {item.brandName || item.descriptor || "Unnamed medication"}
        </Text>

        <Text style={styles.label}>DIN</Text>
        <Text style={styles.value} numberOfLines={1}>
          {item.din || "N/A"}
        </Text>

        <Text style={styles.label}>Ingredient</Text>
        <Text style={styles.value} numberOfLines={2}>
          {mainIngredient}
        </Text>

        <Text style={styles.label}>Form</Text>
        <Text style={styles.value} numberOfLines={1}>
          {form}
        </Text>

        <Text style={styles.label}>Schedule</Text>
        <Text style={styles.value} numberOfLines={2}>
          {schedule}
        </Text>

        <Text style={styles.score}>
          Score: {Number(item.score || 0).toFixed(4)}
        </Text>

        <Pressable
          style={styles.cartButton}
          onPress={(event) => {
            event.stopPropagation?.();
            addToDemoCart(item);
          }}
        >
          <Text style={styles.cartButtonText}>Add</Text>
        </Pressable>
      </Pressable>
    );
  };

  const renderChatMessage = ({ item }) => {
    if (item.type === "medication_results") {
      return (
        <View style={styles.resultsGrid}>
          {(item.results || []).map((medication, index) => (
            <View
              key={medication.din || `${medication.brandName}-${index}`}
              style={styles.gridItem}
            >
              {renderMedicationCard(medication)}
            </View>
          ))}
        </View>
      );
    }

    const isUser = item.role === "user";

    return (
      <View
        style={[
          styles.messageBubble,
          isUser ? styles.userBubble : styles.assistantBubble,
          item.isError ? styles.errorBubble : null,
        ]}
      >
        <Text
          style={[
            styles.messageText,
            isUser ? styles.userMessageText : styles.assistantMessageText,
          ]}
        >
          {item.text}
        </Text>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <Header
        showBackButton={false}
        showMenu={false}
        showLogo={true}
        showCart={true}
        itemsInCart={cartCount}
      />

      <KeyboardAvoidingView
        style={styles.keyboardContainer}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
      >
        <View style={styles.titleSection}>
          <View style={styles.titleRow}>
            <View style={styles.titleTextGroup}>
              <Text style={styles.title}>Rx AI</Text>
              <Text style={styles.subtitle}>Medication discovery chat</Text>
            </View>

            <Pressable style={styles.resetButton} onPress={resetConversation}>
              <Text style={styles.resetButtonText}>New Chat</Text>
            </Pressable>
          </View>
        </View>

        <FlatList
          ref={chatListRef}
          data={chatMessages}
          keyExtractor={(item) => item.id}
          renderItem={renderChatMessage}
          contentContainerStyle={styles.chatContent}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() => {
            chatListRef.current?.scrollToEnd({ animated: true });
          }}
        />

        {loading ? (
          <View style={styles.loadingRow}>
            <ActivityIndicator size="small" />
            <Text style={styles.loadingText}>Searching...</Text>
          </View>
        ) : null}

        <View style={styles.inputBar}>
          <TextInput
            value={message}
            onChangeText={setMessage}
            editable={!loading && historyLoaded && Boolean(conversationId)}
            placeholder={
              historyLoaded ? "Ask about a medication..." : "Loading chat..."
            }
            placeholderTextColor="#9A8A4A"
            style={styles.chatInput}
            multiline
          />

          <Pressable
            disabled={loading || !message}
            style={[
              styles.clearButton,
              loading || !message ? styles.sendButtonDisabled : null,
            ]}
            onPress={clearInput}
          >
            <Text style={styles.clearButtonText}>Clear</Text>
          </Pressable>

          <Pressable
            disabled={loading || !historyLoaded || !conversationId}
            style={[
              styles.sendButton,
              loading || !historyLoaded || !conversationId
                ? styles.sendButtonDisabled
                : null,
            ]}
            onPress={searchMedicationsFromMessage}
          >
            <Text style={styles.sendButtonText}>Send</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>

      <MedicationDetailModal
        visible={detailsVisible}
        medication={selectedMedication}
        onClose={closeMedicationDetails}
        onAddToCart={addToDemoCart}
      />
    </SafeAreaView>
  );
};

export default HomeScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colorTheme.background,
  },
  keyboardContainer: {
    flex: 1,
  },
  titleSection: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 10,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  titleTextGroup: {
    flex: 1,
  },
  title: {
    color: colorTheme.primary,
    fontSize: 34,
    fontWeight: "800",
  },
  subtitle: {
    color: colorTheme.goldLight,
    fontSize: 15,
    marginTop: 4,
  },
  resetButton: {
    borderColor: colorTheme.primary,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  resetButtonText: {
    color: colorTheme.primary,
    fontSize: 12,
    fontWeight: "800",
  },
  chatContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 20,
  },
  messageBubble: {
    maxWidth: "86%",
    borderRadius: 18,
    padding: 14,
    marginBottom: 12,
  },
  userBubble: {
    alignSelf: "flex-end",
    backgroundColor: colorTheme.primary,
  },
  assistantBubble: {
    alignSelf: "flex-start",
    backgroundColor: colorTheme.surface,
    borderColor: "#3A2F00",
    borderWidth: 1,
  },
  errorBubble: {
    borderColor: "#FF6B6B",
  },
  messageText: {
    fontSize: 15,
    lineHeight: 21,
  },
  userMessageText: {
    color: colorTheme.black,
    fontWeight: "700",
  },
  assistantMessageText: {
    color: colorTheme.text,
  },
  resultsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  gridItem: {
    width: "48%",
  },
  card: {
    backgroundColor: colorTheme.surface,
    borderColor: "#3A2F00",
    borderWidth: 1,
    borderRadius: 16,
    padding: 12,
    marginBottom: 12,
    flex: 1,
  },
  brandName: {
    color: colorTheme.primary,
    fontSize: 14,
    fontWeight: "900",
    marginBottom: 8,
  },
  label: {
    color: "#BFA34A",
    fontSize: 10,
    fontWeight: "800",
    marginTop: 6,
  },
  value: {
    color: colorTheme.text,
    fontSize: 12,
    marginTop: 2,
  },
  score: {
    color: colorTheme.goldLight,
    fontSize: 10,
    marginTop: 8,
  },
  cartButton: {
    backgroundColor: colorTheme.primary,
    paddingVertical: 9,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 12,
  },
  cartButtonText: {
    color: colorTheme.black,
    fontWeight: "900",
    fontSize: 12,
  },
  loadingRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingBottom: 8,
    gap: 8,
  },
  loadingText: {
    color: colorTheme.goldLight,
    fontSize: 13,
  },
  inputBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 18,
    borderTopColor: "#2A2200",
    borderTopWidth: 1,
    backgroundColor: colorTheme.background,
    gap: 8,
  },
  chatInput: {
    flex: 1,
    minHeight: 44,
    maxHeight: 120,
    backgroundColor: colorTheme.surface,
    borderColor: colorTheme.primary,
    borderWidth: 1,
    color: colorTheme.text,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 15,
  },
  clearButton: {
    minHeight: 44,
    borderColor: colorTheme.primary,
    borderWidth: 1,
    paddingHorizontal: 10,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  clearButtonText: {
    color: colorTheme.primary,
    fontWeight: "800",
    fontSize: 12,
  },
  sendButton: {
    minHeight: 44,
    backgroundColor: colorTheme.primary,
    paddingHorizontal: 14,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  sendButtonDisabled: {
    opacity: 0.55,
  },
  sendButtonText: {
    color: colorTheme.black,
    fontWeight: "800",
    fontSize: 13,
  },
});