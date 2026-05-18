import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Header from "../../components/Header";
import colorTheme from "../../extra/colorTheme";
import { useCart } from "../../extra/cartContext";

const CartScreen = () => {
  console.log("CartScreen rendered");

  const {
    cartItems,
    cartCount,
    increaseQuantity,
    decreaseQuantity,
    removeFromCart,
    clearCart,
  } = useCart();

  const renderCartItem = ({ item }) => {
    return (
      <View style={styles.card}>
        <Text style={styles.brandName}>{item.brandName}</Text>

        <Text style={styles.label}>DIN</Text>
        <Text style={styles.value}>{item.din || "N/A"}</Text>

        <Text style={styles.label}>Ingredients</Text>
        <Text style={styles.value}>
          {(item.activeIngredients || []).join(", ") || "N/A"}
        </Text>

        <Text style={styles.label}>Strength</Text>
        <Text style={styles.value}>
          {(item.ingredientDetails || [])
            .map((ing) => `${ing.name} ${ing.strength} ${ing.unit}`)
            .join(", ") || "N/A"}
        </Text>

        <Text style={styles.label}>Route / Form</Text>
        <Text style={styles.value}>
          {(item.routes || []).join(", ") || "N/A"} /{" "}
          {(item.dosageForms || []).join(", ") || "N/A"}
        </Text>

        <Text style={styles.label}>Schedule</Text>
        <Text style={styles.value}>
          {(item.schedules || []).join(", ") || "N/A"}
        </Text>

        <Text style={styles.notice}>{item.demoNotice}</Text>

        <View style={styles.quantityRow}>
          <Pressable
            style={styles.quantityButton}
            onPress={() => decreaseQuantity(item.cartItemId)}
          >
            <Text style={styles.quantityButtonText}>-</Text>
          </Pressable>

          <Text style={styles.quantityText}>Qty: {item.quantity}</Text>

          <Pressable
            style={styles.quantityButton}
            onPress={() => increaseQuantity(item.cartItemId)}
          >
            <Text style={styles.quantityButtonText}>+</Text>
          </Pressable>
        </View>

        <Pressable
          style={styles.removeButton}
          onPress={() => removeFromCart(item.cartItemId)}
        >
          <Text style={styles.removeButtonText}>Remove</Text>
        </Pressable>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <Header
        showBackButton={false}
        showMenu={false}
        showLogo={true}
        showCart={false}
      />

      <View style={styles.headerSection}>
        <Text style={styles.title}>Demo Cart</Text>
        <Text style={styles.subtitle}>
          {cartCount} item{cartCount === 1 ? "" : "s"} selected for educational review
        </Text>
      </View>

      <FlatList
        data={cartItems}
        keyExtractor={(item) => item.cartItemId}
        renderItem={renderCartItem}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>Your demo cart is empty</Text>
            <Text style={styles.emptyText}>
              Search medications from the Home chat and add product options here.
            </Text>
          </View>
        }
      />

      {cartItems.length > 0 ? (
        <View style={styles.checkoutBar}>
          <Pressable style={styles.clearButton} onPress={clearCart}>
            <Text style={styles.clearButtonText}>Clear</Text>
          </Pressable>

          <Pressable style={styles.checkoutButton}>
            <Text style={styles.checkoutButtonText}>Review Demo Checkout</Text>
          </Pressable>
        </View>
      ) : null}
    </SafeAreaView>
  );
};

export default CartScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colorTheme.background,
  },
  headerSection: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 14,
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
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 140,
  },
  card: {
    backgroundColor: colorTheme.surface,
    borderColor: "#3A2F00",
    borderWidth: 1,
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,
  },
  brandName: {
    color: colorTheme.primary,
    fontSize: 18,
    fontWeight: "800",
    marginBottom: 12,
  },
  label: {
    color: "#BFA34A",
    fontSize: 12,
    fontWeight: "700",
    marginTop: 8,
  },
  value: {
    color: colorTheme.text,
    fontSize: 14,
    marginTop: 2,
  },
  notice: {
    color: colorTheme.textMuted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 14,
  },
  quantityRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 16,
    gap: 12,
  },
  quantityButton: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colorTheme.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  quantityButtonText: {
    color: colorTheme.black,
    fontSize: 22,
    fontWeight: "800",
  },
  quantityText: {
    color: colorTheme.text,
    fontSize: 15,
    fontWeight: "700",
  },
  removeButton: {
    marginTop: 14,
    borderColor: "#FF6B6B",
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: "center",
  },
  removeButtonText: {
    color: "#FF6B6B",
    fontWeight: "800",
  },
  emptyState: {
    alignItems: "center",
    paddingTop: 80,
  },
  emptyTitle: {
    color: colorTheme.primary,
    fontSize: 20,
    fontWeight: "800",
    marginBottom: 8,
  },
  emptyText: {
    color: colorTheme.textMuted,
    textAlign: "center",
    fontSize: 14,
    lineHeight: 20,
  },
  checkoutBar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 28,
    borderTopColor: "#2A2200",
    borderTopWidth: 1,
    backgroundColor: colorTheme.background,
  },
  clearButton: {
    paddingHorizontal: 18,
    borderRadius: 14,
    borderColor: colorTheme.primary,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  clearButtonText: {
    color: colorTheme.primary,
    fontWeight: "800",
  },
  checkoutButton: {
    flex: 1,
    backgroundColor: colorTheme.primary,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: "center",
  },
  checkoutButtonText: {
    color: colorTheme.black,
    fontWeight: "800",
    fontSize: 15,
  },
});