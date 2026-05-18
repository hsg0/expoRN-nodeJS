import { createContext, useContext, useState } from "react";

const CartContext = createContext(null);

export const CartProvider = ({ children }) => {
  console.log("CartProvider rendered");

  const [cartItems, setCartItems] = useState([]);

  const addToCart = (medication) => {
    console.log("addToCart called with:", medication);

    setCartItems((prevItems) => {
      const medicationKey =
        medication.din ||
        medication.drugCode ||
        medication.brandName ||
        medication.descriptor ||
        `medication-${Date.now()}`;
      const existingItem = prevItems.find((item) => item.medicationKey === medicationKey);

      if (existingItem) {
        console.log("Medication already exists in cart. Increasing quantity.");

        return prevItems.map((item) => {
          if (item.medicationKey === medicationKey) {
            return {
              ...item,
              quantity: item.quantity + 1,
            };
          }

          return item;
        });
      }

      const newCartItem = {
        cartItemId: `${medicationKey}-${Date.now()}`,
        medicationKey,
        din: medication.din,
        drugCode: medication.drugCode,
        brandName:
          medication.brandName || medication.descriptor || "Unnamed medication",
        activeIngredients: medication.activeIngredients || [],
        ingredientDetails: medication.ingredientDetails || [],
        companyName: medication.companyName || "",
        dosageForms: medication.dosageForms || [],
        routes: medication.routes || [],
        schedules: medication.schedules || [],
        status: medication.status || "",
        therapeuticClasses: medication.therapeuticClasses || [],
        score: medication.score || 0,
        quantity: 1,
        addedAt: new Date().toISOString(),
        demoNotice:
          "Demo cart only. This is not a prescription or dosage recommendation. Clinician/pharmacist review required.",
      };

      console.log("New cart item:", newCartItem);

      return [...prevItems, newCartItem];
    });
  };

  const removeFromCart = (cartItemId) => {
    console.log("removeFromCart called:", cartItemId);

    setCartItems((prevItems) =>
      prevItems.filter((item) => item.cartItemId !== cartItemId)
    );
  };

  const increaseQuantity = (cartItemId) => {
    console.log("increaseQuantity called:", cartItemId);

    setCartItems((prevItems) =>
      prevItems.map((item) => {
        if (item.cartItemId === cartItemId) {
          return {
            ...item,
            quantity: item.quantity + 1,
          };
        }

        return item;
      })
    );
  };

  const decreaseQuantity = (cartItemId) => {
    console.log("decreaseQuantity called:", cartItemId);

    setCartItems((prevItems) =>
      prevItems
        .map((item) => {
          if (item.cartItemId === cartItemId) {
            return {
              ...item,
              quantity: Math.max(item.quantity - 1, 1),
            };
          }

          return item;
        })
        .filter((item) => item.quantity > 0)
    );
  };

  const clearCart = () => {
    console.log("clearCart called");
    setCartItems([]);
  };

  const cartCount = cartItems.reduce((total, item) => total + item.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        cartItems,
        cartCount,
        addToCart,
        removeFromCart,
        increaseQuantity,
        decreaseQuantity,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error("useCart must be used inside CartProvider");
  }

  return context;
};