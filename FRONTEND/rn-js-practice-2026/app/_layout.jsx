import { Stack } from "expo-router";
import "../global.css"; 
import { CartProvider } from "../extra/cartContext";

export default function RootLayout() {
  return (
    <CartProvider>
      <Stack screenOptions={{ headerShown: false }} />
    </CartProvider>
  );
}
