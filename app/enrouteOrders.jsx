import React, { useEffect, useState } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  Alert,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '../supabase-client'; // Adjust path as needed

export default function EnrouteOrdersScreen() {
  const router = useRouter();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const fetchEnrouteOrders = async () => {
    try {
      setError(null);
      const { data, error } = await supabase
        .from('order')
        .select('*')
        .eq('status', 'enroute')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setOrders(data || []);
    } catch (err) {
      console.error('Error fetching enroute orders:', err);
      setError('Failed to load enroute orders');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchEnrouteOrders();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchEnrouteOrders();
  };

  const handleMarkDelivered = (orderId) => {
    Alert.alert(
      'Mark as Delivered',
      'Are you sure this order has been delivered?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Yes, Delivered',
          onPress: async () => {
            try {
              const { error } = await supabase
                .from('order')
                .update({ status: 'delivered' }) // ← change 'delivered' to your actual status if different
                .eq('id', orderId);

              if (error) throw error;

              // Remove from list instantly for better UX
              setOrders((prev) => prev.filter((o) => o.id !== orderId));

              Alert.alert('Success', 'Order marked as delivered!');
            } catch (err) {
              console.error('Error updating order:', err);
              Alert.alert('Error', 'Failed to update order status');
            }
          },
        },
      ],
      { cancelable: true }
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#D2B48C" />
          <Text style={styles.loadingText}>Loading enroute orders...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centerContainer}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={fetchEnrouteOrders}>
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Enroute Orders 🚚</Text>
        <Text style={styles.subtitle}>{orders.length} order{orders.length !== 1 ? 's' : ''} in transit</Text>
      </View>

      {orders.length === 0 ? (
        <View style={styles.centerContainer}>
          <Text style={styles.emptyText}>No orders are currently enroute.</Text>
          <Text style={styles.emptySubtext}>Pull down to refresh</Text>
        </View>
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(item) => item.id.toString()}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#D2B48C']} />
          }
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <View style={styles.orderCard}>
              <View style={styles.cardHeader}>
                <Text style={styles.orderId}>Order #{item.id}</Text>
                <Text style={styles.statusBadge}>Enroute</Text>
              </View>

              <Text style={styles.total}>Total: R{item.total || 0}</Text>
              <Text style={styles.date}>
                Ordered: {new Date(item.created_at).toLocaleDateString('en-ZA', {
                  weekday: 'short',
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </Text>

              {/* Optional: show address if your table has it */}
              {item.shipping_address && (
                <Text style={styles.address}>📍 {item.shipping_address}</Text>
              )}

              {/* Optional: tap card to view full details */}
              <TouchableOpacity
                style={styles.detailsButton}
                onPress={() => router.push(`/enroute/${item.id}`)} // ← create order-details screen if needed
              >
                <Text style={styles.detailsButtonText}>View Details</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.deliverButton}
                onPress={() => handleMarkDelivered(item.id)}
              >
                <Text style={styles.deliverButtonText}>Mark as Delivered ✔️</Text>
              </TouchableOpacity>
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F8F8',
  },
  header: {
    padding: 20,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE',
  },
  title: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#333',
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    marginTop: 5,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 15,
    fontSize: 16,
    color: '#666',
  },
  emptyText: {
    fontSize: 18,
    color: '#333',
    fontWeight: '600',
  },
  emptySubtext: {
    marginTop: 10,
    fontSize: 14,
    color: '#999',
  },
  errorText: {
    fontSize: 16,
    color: '#FF4757',
    textAlign: 'center',
    marginBottom: 20,
  },
  retryButton: {
    backgroundColor: '#D2B48C',
    paddingHorizontal: 25,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  listContent: {
    padding: 15,
  },
  orderCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 18,
    marginBottom: 15,
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  orderId: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#D2B48C',
  },
  statusBadge: {
    backgroundColor: '#FFF3E0',
    color: '#F57C00',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    fontSize: 12,
    fontWeight: 'bold',
  },
  total: {
    fontSize: 17,
    color: '#333',
    marginBottom: 5,
  },
  date: {
    fontSize: 14,
    color: '#666',
    marginBottom: 10,
  },
  address: {
    fontSize: 14,
    color: '#444',
    marginTop: 5,
    marginBottom: 15,
  },
  detailsButton: {
    backgroundColor: '#EEEEEE',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 10,
  },
  detailsButtonText: {
    color: '#333',
    fontWeight: '600',
  },
  deliverButton: {
    backgroundColor: '#4CAF50',
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  deliverButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 16,
  },
});