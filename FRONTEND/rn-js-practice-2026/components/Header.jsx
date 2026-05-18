import React from "react";
import { Image, Text, TouchableOpacity, View } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import colorTheme from "../extra/colorTheme";

const Header = ({
  showBackButton,
  showMenu,
  showLogo,
  showCart,
  itemsInCart = 0,
}) => {
  const router = useRouter();
  const canGoBack = router.canGoBack();
  const shouldShowBackButton = showBackButton && canGoBack;

  if (!showBackButton && !showMenu && !showLogo && !showCart) {
    return null;
  }

  return (
    <View
      className="flex-row items-center justify-between px-4 py-3"
      style={{
        backgroundColor: colorTheme.background,
        borderBottomWidth: 1,
        borderBottomColor: colorTheme.border,
      }}
    >
      <View className="flex-row items-center gap-3">
        {shouldShowBackButton ? (
          <TouchableOpacity onPress={() => router.back()} hitSlop={8}>
            <Ionicons name="chevron-back" size={24} color={colorTheme.primary} />
          </TouchableOpacity>
        ) : null}

        {showLogo ? (
          <Image
            source={require("../assets/images/logoimage.png")}
            className="h-10 w-10"
          />
        ) : null}
      </View>

      <View className="flex-row items-center gap-4">
        {showMenu ? (
          <Text
            className="text-base font-medium"
            style={{ color: colorTheme.text }}
          >
            Menu
          </Text>
        ) : null}

        {showCart ? (
          <TouchableOpacity
            hitSlop={8}
            className="relative"
            onPress={() => router.push("/(tabs)/cart")}
          >
            <Ionicons
              name="cart-outline"
              size={24}
              color={colorTheme.primary}
            />
            {itemsInCart > 0 ? (
              <View
                className="absolute -right-3 -top-2 items-center justify-center rounded-full px-1.5"
                style={{
                  minWidth: 20,
                  height: 20,
                  backgroundColor: colorTheme.background,
                  borderWidth: 1,
                  borderColor: colorTheme.primary,
                }}
              >
                <Text
                  className="text-xs font-bold"
                  style={{ color: colorTheme.primary }}
                >
                  {itemsInCart}
                </Text>
              </View>
            ) : null}
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
};

export default Header;