import React, { useEffect, useState } from 'react';
import {
  FlatList,
  Image,
  StyleSheet,
  Text,
  View,
  ActivityIndicator,
  TouchableOpacity,
  Alert,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '../../supabase-client'; // Adjust path as needed

export default function FavoritesScreen() {
  const router = useRouter();
  const [favoriteItems, setFavoriteItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [userId, setUserId] = useState(null);

  useEffect(() => {
    const getUser = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        setUserId(session?.user?.id);
      } catch (err) {
        console.error('Error getting user session:', err);
      }
    };

    getUser();
  }, []);

  const fetchFavorites = async (isRefresh = false) => {
    if (!userId) {
      if (!isRefresh) setLoading(false);
      return;
    }

    if (!isRefresh) {
      setLoading(true);
    } else {
      setRefreshing(true);
    }

    try {
      // Fetch favorites joined with products
      const { data, error } = await supabase
        .from('favorites')
        .select(`
          product_id,
          products (
            id,
            name,
            image,
            price,
            rating,
            category_id
          )
        `)
        .eq('user_id', userId)
        .order('created_at', { ascending: false, referencedTable: 'products' }); // Optional: order by product creation

      if (error) throw error;

      // Flatten the data
      const items = data?.map(fav => fav.products) || [];
      setFavoriteItems(items);
    } catch (err) {
      console.error('Error fetching favorites:', err);
      Alert.alert('Error', 'Failed to load favorites. Please try again.');
    } finally {
      if (!isRefresh) {
        setLoading(false);
      } else {
        setRefreshing(false);
      }
    }
  };

  useEffect(() => {
    fetchFavorites(false);
  }, [userId]);

  const onRefresh = () => {
    fetchFavorites(true);
  };

  const toggleFavorite = async (productId) => {
    if (!userId) {
      Alert.alert('Login Required', 'Please log in to manage favorites.');
      return;
    }

    try {
      // Delete from favorites table
      const { error } = await supabase
        .from('favorites')
        .delete()
        .eq('user_id', userId)
        .eq('product_id', productId);

      if (error) throw error;

      // Remove from local state
      setFavoriteItems(prev => prev.filter(item => item.id !== productId));

      Alert.alert('Removed', 'Item removed from favorites.');
    } catch (err) {
      console.error('Error removing favorite:', err);
      Alert.alert('Error', 'Failed to remove favorite. Please try again.');
    }
  };

  const renderItem = ({ item }) => (
    <TouchableOpacity 
      style={styles.itemCard}
      onPress={() => router.push(`/product/${item.id}`)}
    >
      <Image source={{ uri: item.image }} style={styles.itemImage} />
      <Text style={styles.itemName} numberOfLines={1}>{item.name}</Text>
      <View style={styles.itemRatingContainer}>
        <Text style={styles.itemRating}>⭐ {item.rating}</Text>
        <TouchableOpacity onPress={() => toggleFavorite(item.id)}>
          <Text style={[styles.heartIcon, styles.heartIconFilled]}>
            ❤️
          </Text>
        </TouchableOpacity>
      </View>
      <Text style={styles.itemPrice}>R{item.price}</Text>
    </TouchableOpacity>
  );

  const listEmptyComponent = () => (
    <View style={styles.emptyContainer}>
      <Text style={styles.emptyText}>No favorite items yet.</Text>
      <Text style={styles.emptySubtext}>Tap the heart icon on products to add them here.</Text>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#D2B48C" />
        <Text style={styles.loadingText}>Loading favorites...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Title */}
      <View style={styles.header}>
        <Text style={styles.title}>My Favorites ❤️</Text>
        <Text style={styles.subtitle}>{favoriteItems.length} item{favoriteItems.length !== 1 ? 's' : ''}</Text>
      </View>

      <FlatList
        data={favoriteItems}
        renderItem={renderItem}
        keyExtractor={(item) => item.id.toString()}
        numColumns={2}
        columnWrapperStyle={styles.itemRow}
        contentContainerStyle={styles.itemsList}
        ListEmptyComponent={listEmptyComponent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#D2B48C']} />
        }
        style={styles.list}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F8F8',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 15,
    fontSize: 16,
    color: '#666',
  },
  header: {
    padding: 20,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    marginTop: 5,
  },
  list: {
    flex: 1,
  },
  itemRow: {
    justifyContent: 'space-between',
  },
  itemsList: {
    
    paddingHorizontal: 15,
    paddingBottom: 20,
  },
  itemCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    padding: 10,
    marginTop:10,
    marginBottom: 15,
    width: '48%',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    alignItems: 'center',
  },
  itemImage: {
    width: 100,
    height: 100,
    borderRadius: 10,
    marginBottom: 8,
  },
  itemName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
    textAlign: 'center',
    marginBottom: 5,
  },
  itemRatingContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: 5,
  },
  itemRating: {
    fontSize: 12,
    color: '#FFA500',
  },
  heartIcon: {
    fontSize: 16,
    color: '#FF69B4',
  },
  heartIconFilled: {
    color: '#FF69B4',
  },
  itemPrice: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#D2B48C',
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 50,
  },
  emptyText: {
    fontSize: 18,
    color: '#333',
    fontWeight: '600',
    marginBottom: 5,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
  },
});