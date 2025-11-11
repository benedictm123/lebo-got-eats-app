import React, { useEffect, useState } from 'react';
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { supabase } from '../../supabase-client'; // Adjust path as needed

export default function PaymentScreen() {
  const params = useLocalSearchParams();
  const orderId = params?.id;
  const router = useRouter();
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedMethod, setSelectedMethod] = useState('card'); // 'card' or 'cod'
  const [cardName, setCardName] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [expiryMonth, setExpiryMonth] = useState('');
  const [expiryYear, setExpiryYear] = useState('');
  const [cvv, setCvv] = useState('');
  const [processing, setProcessing] = useState(false); // ← NEW: prevent double-tap + show spinner

  useEffect(() => {
    if (!orderId) {
      setError('No order ID provided');
      setLoading(false);
      return;
    }

    const fetchOrderTotal = async () => {
      try {
        setLoading(true);
        setError(null);

        const { data, error } = await supabase
          .from('order')
          .select('total')
          .eq('id', orderId)
          .single();

        if (error) {
          console.error('Error fetching order total:', error);
          setError('Failed to load order details');
        } else if (data) {
          setTotal(data.total || 0);
        }
      } catch (err) {
        console.error('Uncaught error:', err);
        setError('An unexpected error occurred');
      } finally {
        setLoading(false);
      }
    };

    fetchOrderTotal();
  }, [orderId]);

  const handleConfirmPayment = async () => {
    if (processing) return;

    // ─── Card validation (only when card is selected) ───
    if (selectedMethod === 'card') {
      if (!cardName || !cardNumber || !expiryMonth || !expiryYear || !cvv) {
        Alert.alert('Error', 'All card details are required');
        return;
      }
      if (cardNumber.replace(/\s/g, '').length < 13 || cardNumber.replace(/\s/g, '').length > 19) {
        Alert.alert('Error', 'Invalid card number');
        return;
      }
      if (expiryMonth.length !== 2 || expiryYear.length !== 2 || parseInt(expiryMonth) < 1 || parseInt(expiryMonth) > 12) {
        Alert.alert('Error', 'Invalid expiry date');
        return;
      }
      if (cvv.length !== 3 && cvv.length !== 4) {
        Alert.alert('Error', 'Invalid CVV');
        return;
      }
    }

    setProcessing(true);

    try {
      // ─── Update order status to "enroute" in Supabase ───
      // Assuming your "order" table has a column called "status" (text/varchar)
      const { error } = await supabase
        .from('order')
        .update({ status: 'enroute' }) // ← change 'status' to your actual column name if different
        .eq('id', orderId);

      if (error) {
        throw error;
      }

      // ─── Success → show alert and navigate only after OK is pressed ───
      Alert.alert(
        'Success',
        'Payment confirmed! Order placed. Your order is now enroute.',
        [
          {
            text: 'OK',
            onPress: () => {
              // You can pass the orderId if your confirmation screen needs it
              router.push({
                pathname: '/confirmation',
                params: { id: orderId },
              });
            },
          },
        ],
        { cancelable: false }
      );
    } catch (err) {
      console.error('Payment/order update error:', err);
      Alert.alert('Error', 'Failed to confirm order. Please try again.');
    } finally {
      setProcessing(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#D2B48C" />
        </View>
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centerContainer}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Text style={styles.backButtonText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text style={styles.title}>Payment Method</Text>
        </View>

        <View style={styles.paymentOptions}>
          <TouchableOpacity
            style={[
              styles.paymentOption,
              selectedMethod === 'card' && styles.paymentOptionSelected,
            ]}
            onPress={() => setSelectedMethod('card')}
          >
            <View style={styles.paymentIcon}>
              <Text style={styles.paymentIconText}>💳</Text>
            </View>
            <Text style={[styles.paymentOptionText, selectedMethod === 'card' && styles.paymentOptionTextSelected]}>
              Card Payment
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.paymentOption,
              selectedMethod === 'cod' && styles.paymentOptionSelected,
            ]}
            onPress={() => setSelectedMethod('cod')}
          >
            <View style={styles.paymentIcon}>
              <Text style={styles.paymentIconText}>💵</Text>
            </View>
            <Text style={[styles.paymentOptionText, selectedMethod === 'cod' && styles.paymentOptionTextSelected]}>
              Cash on Delivery
            </Text>
          </TouchableOpacity>
        </View>

        {selectedMethod === 'card' && (
          <View style={styles.cardForm}>
            <Text style={styles.formTitle}>Card Details</Text>
            <TextInput
              style={styles.cardInput}
              placeholder="Name on Card"
              value={cardName}
              onChangeText={setCardName}
            />
            <TextInput
              style={styles.cardInput}
              placeholder="Card Number"
              value={cardNumber}
              onChangeText={setCardNumber}
              keyboardType="numeric"
              maxLength={19}
            />
            <View style={styles.expiryCvvRow}>
              <TextInput
                style={[styles.cardInput, styles.halfInput]}
                placeholder="MM"
                value={expiryMonth}
                onChangeText={setExpiryMonth}
                keyboardType="numeric"
                maxLength={2}
              />
              <TextInput
                style={[styles.cardInput, styles.halfInput]}
                placeholder="YY"
                value={expiryYear}
                onChangeText={setExpiryYear}
                keyboardType="numeric"
                maxLength={2}
              />
              <TextInput
                style={[styles.cardInput, styles.halfInput]}
                placeholder="CVV"
                value={cvv}
                onChangeText={setCvv}
                keyboardType="numeric"
                maxLength={4}
              />
            </View>
          </View>
        )}

        <View style={styles.totalContainer}>
          <Text style={styles.totalLabel}>Total: R{total}</Text>
          <TouchableOpacity
            style={[styles.confirmButton, processing && styles.confirmButtonDisabled]}
            onPress={handleConfirmPayment}
            disabled={processing}
          >
            {processing ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={styles.confirmButtonText}>Confirm Checkout</Text>
            )}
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
    padding: 20,
  },
  header: {
    alignItems: 'center',
    marginBottom: 30,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
  },
  total: {
    fontSize: 18,
    color: '#666',
    textAlign: 'center',
  },
  paymentOptions: {
    marginBottom: 30,
  },
  paymentOption: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    paddingVertical: 15,
    paddingHorizontal: 20,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  paymentOptionSelected: {
    borderColor: '#D2B48C',
    backgroundColor: '#F8F8F8',
  },
  paymentIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#D2B48C',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  paymentIconText: {
    fontSize: 18,
    color: '#FFFFFF',
  },
  paymentOptionText: {
    fontSize: 16,
    color: '#333',
  },
  paymentOptionTextSelected: {
    fontWeight: 'bold',
    color: '#D2B48C',
  },
  cardForm: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 20,
    marginBottom: 30,
    elevation: 2,
  },
  formTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },
  cardInput: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 5,
    paddingVertical: 12,
    paddingHorizontal: 15,
    fontSize: 16,
    marginBottom: 15,
    backgroundColor: '#F8F8F8',
  },
  expiryCvvRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  halfInput: {
    width: '30%',
    marginBottom: 0,
  },
  totalContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 20,
    alignItems: 'center',
  },
  totalLabel: {
    fontSize: 18,
    color: '#333',
    marginBottom: 15,
  },
  confirmButton: {
    backgroundColor: '#D2B48C',
    borderRadius: 10,
    paddingVertical: 15,
    paddingHorizontal: 50,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 200,
  },
  confirmButtonDisabled: {
    opacity: 0.7,
  },
  confirmButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    fontSize: 16,
    color: '#FF4757',
    textAlign: 'center',
    marginBottom: 20,
  },
  backButton: {
    backgroundColor: '#D2B48C',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 5,
  },
  backButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
});