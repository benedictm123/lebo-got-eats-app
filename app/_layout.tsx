import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';

import { useColorScheme } from '@/hooks/use-color-scheme';

export const unstable_settings = {
  anchor: '(tabs)',
};

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack>
        <Stack.Screen name="login" options={{ title: 'Login',headerShown:false }} />
        <Stack.Screen name="signup" options={{ title: 'Sign Up',headerShown:false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="modal" options={{ presentation: 'modal', title: 'Modal' }} />
        <Stack.Screen name="product" options={{ title: 'Product',headerShown:false }} />
        <Stack.Screen name="checkout" options={{ title: 'Checkout',headerShown:false }} />
        <Stack.Screen name="address" options={{ title: 'Address',headerShown:false }} />
        <Stack.Screen name="orders" options={{ title: 'Orders',headerShown:false }} />
        <Stack.Screen name="confirmation" options={{ title: 'Thank you',headerShown:false }} />
        <Stack.Screen name="enrouteOrders" options={{ title: 'Enroute',headerShown:false }} />
        <Stack.Screen name="createProduct" options={{ title: 'Product Creation',headerShown:false }} />
        <Stack.Screen name="orderHistory" options={{ title: 'Order History',headerShown:false }} />
        <Stack.Screen name="product/[id]" options={{ title: 'Product Details', headerShown: false }} />
        <Stack.Screen name="order/[id]" options={{ title: 'Order Details', headerShown: false }} />
        <Stack.Screen name="payment/[id]" options={{ title: 'Payment Details', headerShown: false }} />
        <Stack.Screen name="category/[id]" options={{ title: 'Category', headerShown: false }} />
        <Stack.Screen name="enroute/[id]" options={{ title: 'Order Details', headerShown: false }} />
      </Stack>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}
