import React, { useEffect, useState } from 'react';
import {
  Image,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  FlatList,
  RefreshControl,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '../../supabase-client';

export default function HomeScreen() {
  const router = useRouter();
  const [fetchedCategories, setFetchedCategories] = useState([]);
  const [fetchedItems, setFetchedItems] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [userId, setUserId] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const ITEM_HEIGHT = 200;
  const NUM_COLUMNS = 2;

  useEffect(() => {
    const getUser = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        setUserId(session?.user?.id);
      } catch (err) {
        console.error('Error getting user session:', err);
      } finally {
        setAuthLoading(false);
      }
    };

    getUser();
  }, []);

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!authLoading && !userId) {
      router.replace('/login'); // Use replace to prevent back navigation to protected screens
      return;
    }
  }, [authLoading, userId, router]);

  const fetchFavorites = async () => {
    if (!userId) return;

    try {
      const { data: favoritesData, error } = await supabase
        .from('favorites')
        .select('product_id')
        .eq('user_id', userId);

      if (error) {
        console.error('Error fetching favorites:', error);
        return;
      }

      const favoriteIds = new Set(favoritesData?.map(f => f.product_id) || []);

      setFetchedItems(prev => prev.map(item => ({
        ...item,
        favorite: favoriteIds.has(item.id),
      })));
    } catch (err) {
      console.error('Uncaught error fetching favorites:', err);
    }
  };

  useEffect(() => {
    fetchFavorites();
  }, [userId]);

  const fetchData = async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    }

    try {
      // Fetch categories
      const { data: categoriesData, error: categoriesError } = await supabase
        .from('category')
        .select('*');

      if (categoriesError) {
        console.error('Error fetching categories:', categoriesError);
      } else {
        setFetchedCategories(categoriesData || []);
      }

      // Fetch products (items)
      const { data: itemsData, error: itemsError } = await supabase
        .from('products')
        .select('*');

      if (itemsError) {
        console.error('Error fetching products:', itemsError);
      } else {
        // Assume 'favorite' is false if not present
        const itemsWithFavorite = (itemsData || []).map(item => ({
          ...item,
          favorite: false, // Will be updated by fetchFavorites
          category: item.category_id || item.category || '1', // Adjust based on your schema
        }));
        setFetchedItems(itemsWithFavorite);
      }
    } catch (err) {
      console.error('Uncaught error during fetch:', err);
    } finally {
      if (isRefresh) {
        setRefreshing(false);
      }
    }
  };

  useEffect(() => {
    if (userId) {
      fetchData(false);
    }
  }, [userId]);

  const onRefresh = async () => {
    await fetchData(true);
    await fetchFavorites();
  };

  const toggleFavorite = async (productId) => {
    if (!userId) {
      Alert.alert('Login Required', 'Please log in to manage favorites.');
      return;
    }

    const itemIndex = fetchedItems.findIndex(i => i.id === productId);
    if (itemIndex === -1) return;

    const currentFavorite = fetchedItems[itemIndex].favorite;
    const newFavorite = !currentFavorite;

    try {
      if (newFavorite) {
        // Insert into favorites table
        const { error } = await supabase
          .from('favorites')
          .insert({ user_id: userId, product_id: productId });

        if (error) throw error;
      } else {
        // Delete from favorites table
        const { error } = await supabase
          .from('favorites')
          .delete()
          .eq('user_id', userId)
          .eq('product_id', productId);

        if (error) throw error;
      }

      // Update local state
      setFetchedItems(prev => prev.map(item => 
        item.id === productId ? { ...item, favorite: newFavorite } : item
      ));
    } catch (err) {
      console.error('Error toggling favorite:', err);
      Alert.alert('Error', 'Failed to update favorite. Please try again.');
    }
  };

  const getItemLayout = (data, index) => ({
    length: ITEM_HEIGHT,
    offset: Math.floor(index / NUM_COLUMNS) * ITEM_HEIGHT,
    index,
  });

  const renderCategory = ({ item }) => (
    <TouchableOpacity 
      style={styles.categoryItem}
      onPress={() => router.push(`/category/${item.id}`)}
    >
      <View style={styles.categoryRing}>
        <View style={styles.categoryImage}>
          <Image source={{ uri: item.image }} style={styles.categoryImageInner} />
        </View>
      </View>
      <Text style={styles.categoryText}>{item.name}</Text>
    </TouchableOpacity>
  );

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
          <Text style={[
            styles.heartIcon,
            item.favorite && styles.heartIconFilled
          ]}>
            {item.favorite ? '❤️' : '♡'}
          </Text>
        </TouchableOpacity>
      </View>
      <Text style={styles.itemPrice}>R{item.price}</Text>
    </TouchableOpacity>
  );

  // Show loading while checking auth
  if (authLoading) {
    return (
      <></>
    );
  }

  // Early return if no user (redirect handled in useEffect)
  if (!userId) {
    return null; // Or a brief loading, but redirect will happen
  }

  return (
    <View style={styles.container}>
      {/* Banner */}
      <View style={styles.banner}>
        <Image
          source={{ uri: 'https://i.pinimg.com/1200x/48/91/21/489121278214d55e6526e03910113abd.jpg' }}
          style={styles.bannerImage}
        />
        <Text style={styles.bannerText}>Lebo's Got Eats 🍔</Text>
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer} >
        <TextInput 
          style={styles.searchInput}
          placeholder="Search for your favourite food..."
          placeholderTextColor="#999"
        />
        <TouchableOpacity style={styles.searchIcon}>
          <Text style={styles.searchIconText}>🔍</Text>
        </TouchableOpacity>
      </View>

      {/* Categories */}
      <View style={styles.categoriesSection}>
        <Text style={styles.sectionTitle}>Categories</Text>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={fetchedCategories}
          renderItem={renderCategory}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.categoriesList}
        />
      </View>

      {/* Items */}
      <View style={styles.itemsSection}>
        <Text style={styles.sectionTitle}>Popular Items</Text>
        <FlatList
          data={fetchedItems}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          numColumns={2}
          columnWrapperStyle={styles.itemRow}
          contentContainerStyle={styles.itemsList}
          getItemLayout={getItemLayout}
          initialNumToRender={NUM_COLUMNS * 5}
          maxToRenderPerBatch={NUM_COLUMNS * 2}
          windowSize={5}
          removeClippedSubviews={true}
          updateCellsBatchingPeriod={50}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#D2B48C']} />
          }
          style={styles.list}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F8F8',
  },
  centerContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  list: {
    flex: 1,
  },
  banner: {
    height: 200,
    borderRadius: 10,
    overflow: 'hidden',
    margin: 0,
    marginBottom: 5,
    position: 'relative',
  },
  bannerImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  bannerText: {
    position: 'absolute',
    top: 30,
    left: 20,
    right: 20,
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFFFFF',
    textAlign: 'center',
    textShadowColor: 'rgba(0, 0, 0, 0.75)',
    textShadowOffset: { width: -1, height: 1 },
    textShadowRadius: 10,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    margin: 15,
    backgroundColor: '#FFFFFF',
    borderRadius: 25,
    paddingHorizontal: 15,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 10,
    fontSize: 16,
  },
  searchIcon: {
    padding: 10,
  },
  searchIconText: {
    fontSize: 20,
  },
  categoriesSection: {
    marginStart: 5,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 10,
  },
  categoriesList: {
    paddingHorizontal: 0,
  },
  categoryItem: {
    alignItems: 'center',
    marginRight: 20,
  },
  categoryRing: {
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 3,
    borderColor: '#FF9500', // Orange ring color
    justifyContent: 'center',
    alignItems: 'center',
  },
  categoryImage: {
    width: 90,
    height: 90,
    borderRadius: 45,
    overflow: 'hidden',
    backgroundColor: '#E0E0E0',
  },
  categoryImageInner: {
    width: '100%',
    height: '100%',
  },
  categoryText: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },
  itemsSection: {
    flex: 1,
    margin:5
  },
  itemRow: {
    justifyContent: 'space-between',
  },
  itemsList: {
    paddingBottom: 20,
  },
  itemCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    padding: 10,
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
    color: '#CCCCCC',
  },
  heartIconFilled: {
    color: '#FF69B4',
  },
  itemPrice: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#D2B48C', // Light brown accent
  },
});