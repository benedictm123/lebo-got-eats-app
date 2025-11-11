import React from 'react';
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';

export default function PaymentThankYouScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text style={styles.thankYouText}>Thank You for Your Order!</Text>
          <Text style={styles.subtitle}>Your payment has been processed successfully. Your order is on its way.</Text>
        </View>

        <View style={styles.imageContainer}>
          <Image
            source={{uri:'https://i.pinimg.com/1200x/be/92/1e/be921e0705d86b99b246839f6b53559e.jpg'}} // Replace with actual scooter delivery image URL
            style={styles.deliveryImage}
          />
        </View>

        <View style={styles.footer}>
          <TouchableOpacity style={styles.homeButton} onPress={() => router.push('/(tabs)')}>
            <Text style={styles.homeButtonText}>🏠 Home</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F8F8',
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 40,
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  thankYouText: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 30,
    paddingHorizontal: 20,
  },
  imageContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 50,
  },
  deliveryImage: {
    width: 450,
    height: 550,
    borderRadius: 15,
  },
  footer: {
    width: '100%',
    alignItems: 'center',
  },
  homeButton: {
    backgroundColor: '#D2B48C',
    borderRadius: 10,
    paddingVertical: 20,
    paddingHorizontal: 60,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  homeButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
});