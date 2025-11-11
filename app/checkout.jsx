import React, { useEffect, useState } from 'react';
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { supabase } from '../supabase-client'; // Adjust path as needed

export default function CheckoutScreen() {
  const params = useLocalSearchParams();
  const orderId = params?.orderId;
  const router = useRouter();
  const [order, setOrder] = useState(null);
  const [orderItems, setOrderItems] = useState([]);
  const [address, setAddress] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!orderId) {
      setError('No order ID provided');
      setLoading(false);
      return;
    }

    const fetchOrderDetails = async () => {
      try {
        setLoading(true);
        setError(null);

        // Fetch order details
        const { data: orderData, error: orderError } = await supabase
          .from('order')
          .select('*')
          .eq('id', orderId)
          .single();

        if (orderError) {
          console.error('Error fetching order:', orderError);
          setError('Failed to load order');
          setLoading(false);
          return;
        }

        if (!orderData || orderData.status !== 'pending') {
          setError('Order not found or not pending');
          setLoading(false);
          return;
        }

        setOrder(orderData);

        // Fetch order items
        const { data: itemsData, error: itemsError } = await supabase
          .from('order_items')
          .select(`
            id,
            product_id,
            quantity,
            price_at_time,
            products (
              id,
              name
            )
          `)
          .eq('order_id', orderId);

        if (itemsError) {
          console.error('Error fetching order items:', itemsError);
          setError('Failed to load order items');
        } else {
          setOrderItems(itemsData || []);
        }

        // Fetch user's address
        const { data: addressData, error: addressError } = await supabase
          .from('address')
          .select('*')
          .eq('user_id', orderData.user_id)
          .single();

        if (addressError && addressError.code !== 'PGRST116') {
          console.error('Error fetching address:', addressError);
          setError('Failed to load address');
        } else if (addressData) {
          setAddress(addressData);
        }
      } catch (err) {
        console.error('Uncaught error:', err);
        setError('An unexpected error occurred');
      } finally {
        setLoading(false);
      }
    };

    fetchOrderDetails();
  }, [orderId]);

  const calculateTotal = () => {
    return orderItems.reduce((sum, oi) => sum + (oi.quantity * oi.price_at_time), 0).toFixed(2);
  };

  const handleCancelOrder = async () => {
    Alert.alert(
      'Cancel Order',
      'Are you sure you want to cancel this order? This action cannot be undone.',
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes',
          onPress: async () => {
            try {
              // Delete order items first
              const { error: deleteItemsError } = await supabase
                .from('order_items')
                .delete()
                .eq('order_id', orderId);

              if (deleteItemsError) {
                console.error('Error deleting order items:', deleteItemsError);
                Alert.alert('Error', 'Failed to cancel order items');
                return;
              }

              // Delete the order
              const { error: deleteOrderError } = await supabase
                .from('order')
                .delete()
                .eq('id', orderId);

              if (deleteOrderError) {
                console.error('Error deleting order:', deleteOrderError);
                Alert.alert('Error', 'Failed to cancel order');
                return;
              }

              Alert.alert('Success', 'Order cancelled successfully');
              router.push('/(tabs)'); // Navigate back to tabs or index
            } catch (err) {
              console.error('Uncaught error cancelling order:', err);
              Alert.alert('Error', 'Failed to cancel order');
            }
          },
        },
      ]
    );
  };

  const handlePayment = () => {
    // Navigate to payment screen with orderId
    router.push(`/payment/${orderId}`);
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
          <TouchableOpacity style={styles.retryButton} onPress={() => router.back()}>
            <Text style={styles.retryButtonText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  if (!order) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centerContainer}>
          <Text style={styles.errorText}>Order not found</Text>
          <TouchableOpacity style={styles.retryButton} onPress={() => router.back()}>
            <Text style={styles.retryButtonText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const orderTotal = calculateTotal();

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text style={styles.title}>Checkout Order #{order.id}</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Order Items</Text>
          {orderItems.length > 0 ? (
            orderItems.map((oi) => (
              <View key={oi.id} style={styles.orderItem}>
                <Text style={styles.orderItemName}>{oi.products?.name || 'Item'}</Text>
                <View style={styles.itemRow}>
                  <Text style={styles.orderItemQty}>Qty: {oi.quantity}</Text>
                  <Text style={styles.orderItemPrice}>R{oi.price_at_time.toFixed(2)}</Text>
                </View>
              </View>
            ))
          ) : (
            <Text style={styles.noItemsText}>No items in this order</Text>
          )}
          <View style={styles.totalLine}>
            <Text style={styles.totalLabel}>Total:</Text>
            <Text style={styles.totalAmount}>R{orderTotal}</Text>
          </View>
        </View>

        {address && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Shipping Address</Text>
            <View style={styles.addressCard}>
              <Text style={styles.addressLine}>{address.house_number} {address.street_name}</Text>
              <Text style={styles.addressLine}>{address.town}, {address.city}</Text>
              <Text style={styles.addressLine}>{address.postal_code}</Text>
            </View>
          </View>
        )}

        <TouchableOpacity style={styles.cancelButton} onPress={handleCancelOrder}>
          <Text style={styles.cancelButtonText}>Cancel Order</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.paymentButton} onPress={handlePayment}>
          <Text style={styles.paymentButtonText}>Pay R{orderTotal}</Text>
        </TouchableOpacity>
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
    marginBottom: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  section: {
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    padding: 20,
    marginBottom: 20,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },
  orderItem: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  orderItemName: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
    marginBottom: 5,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  orderItemQty: {
    fontSize: 16,
    color: '#666',
  },
  orderItemPrice: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#D2B48C',
  },
  totalLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 15,
    borderTopWidth: 2,
    borderTopColor: '#E0E0E0',
  },
  totalLabel: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  totalAmount: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#D2B48C',
  },
  addressCard: {
    backgroundColor: '#F0F0F8',
    borderRadius: 10,
    padding: 15,
  },
  addressLine: {
    fontSize: 16,
    color: '#333',
    marginBottom: 5,
  },
  cancelButton: {
    backgroundColor: '#FF4757',
    borderRadius: 10,
    paddingVertical: 15,
    alignItems: 'center',
    marginBottom: 15,
  },
  cancelButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  paymentButton: {
    backgroundColor: '#D2B48C',
    borderRadius: 10,
    paddingVertical: 20,
    alignItems: 'center',
  },
  paymentButtonText: {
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
  retryButton: {
    backgroundColor: '#D2B48C',
    borderRadius: 10,
    paddingVertical: 15,
    paddingHorizontal: 30,
  },
  retryButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  noItemsText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 20,
  },
});