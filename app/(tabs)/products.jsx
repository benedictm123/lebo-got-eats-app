import React, { useEffect, useState } from 'react';
import {
  FlatList,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  ActivityIndicator,
  Alert,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '../../supabase-client'; // Adjust path as needed

export default function ProductsScreen() {
  const router = useRouter();
  const [fetchedItems, setFetchedItems] = useState([]);
  const [fetchedCategories, setFetchedCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('0'); // '0' for All
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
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

  const fetchFavorites = async () => {
    if (!userId) return;

    try {
      const { data: favoritesData, error } = await supabase
        .from('favorites') // Assuming table name is 'favorites' (adjust if it's 'favorite')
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
    try {
      if (!isRefresh) {
        setLoading(true);
      } else {
        setRefreshing(true);
      }

      // Fetch categories
      const { data: categoriesData, error: categoriesError } = await supabase
        .from('category')
        .select('*');

      if (categoriesError) {
        console.error('Error fetching categories:', categoriesError);
      } else {
        // Prepend 'All' option
        const allCategories = [{ id: '0', name: 'All' }, ...(categoriesData || [])];
        setFetchedCategories(allCategories);
      }

      // Fetch products (items)
      const { data: itemsData, error: itemsError } = await supabase
        .from('products')
        .select('*');

      if (itemsError) {
        console.error('Error fetching items:', itemsError);
      } else {
        // Ensure favorite is set (default to false if missing)
        const itemsWithFavorite = (itemsData || []).map(item => ({
          ...item,
          favorite: item.favorite || false,
        }));
        setFetchedItems(itemsWithFavorite);
      }
    } catch (err) {
      console.error('Uncaught error during fetch:', err);
    } finally {
      if (!isRefresh) {
        setLoading(false);
      } else {
        setRefreshing(false);
      }
    }
  };

  useEffect(() => {
    fetchData(false);
  }, []);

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

  const filteredItems = fetchedItems.filter((item) => {
    const matchesSearch = item.name.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = selectedCategory === '0' || item.category_id === selectedCategory || item.category === selectedCategory; // Match by category_id or category field
    const minP = parseFloat(minPrice) || 0;
    const maxP = parseFloat(maxPrice) || Infinity;
    const matchesPrice = item.price >= minP && item.price <= maxP;
    return matchesSearch && matchesCategory && matchesPrice;
  });

  const renderCategoryChip = ({ item }) => {
    const isSelected = selectedCategory === item.id;
    return (
      <TouchableOpacity
        style={[
          styles.categoryChip,
          isSelected && styles.categoryChipSelected,
        ]}
        onPress={() => setSelectedCategory(item.id)}
      >
        <Text style={[
          styles.categoryChipText,
          isSelected && styles.categoryChipTextSelected,
        ]}>
          {item.name}
        </Text>
      </TouchableOpacity>
    );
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
          <Text style={[styles.heartIcon, item.favorite && styles.heartIconFilled]}>
            {item.favorite ? '❤️' : '♡'}
          </Text>
        </TouchableOpacity>
      </View>
      <Text style={styles.itemPrice}>R{item.price}</Text>
    </TouchableOpacity>
  );

  const clearFilters = () => {
    setSearch('');
    setSelectedCategory('0');
    setMinPrice('');
    setMaxPrice('');
  };

  const listEmptyComponent = () => (
    <View style={styles.emptyContainer}>
      <Text style={styles.emptyText}>No products found matching your criteria.</Text>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#D2B48C" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Title */}
      <View style={styles.header}>
        <Text style={styles.title}>Available Products</Text>
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search products..."
          placeholderTextColor="#999"
          value={search}
          onChangeText={setSearch}
        />
        <TouchableOpacity style={styles.searchIcon}>
          <Text style={styles.searchIconText}>🔍</Text>
        </TouchableOpacity>
      </View>

      {/* Filter Section */}
      <View style={styles.filterSection}>
        <View style={styles.filterRow}>
          {/* Category Chips */}
          <View style={styles.chipsContainer}>
            <Text style={styles.filterLabel}>Category:</Text>
            <FlatList
              horizontal
              showsHorizontalScrollIndicator={false}
              data={fetchedCategories}
              renderItem={renderCategoryChip}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.chipsList}
            />
          </View>

          {/* Price Inputs */}
          <View style={styles.priceContainer}>
            <Text style={styles.filterLabel}>Price:</Text>
            <View style={styles.priceInputs}>
              <TextInput
                style={styles.priceInput}
                placeholder="Min"
                value={minPrice}
                onChangeText={setMinPrice}
                keyboardType="numeric"
              />
              <Text style={styles.priceSeparator}> - </Text>
              <TextInput
                style={styles.priceInput}
                placeholder="Max"
                value={maxPrice}
                onChangeText={setMaxPrice}
                keyboardType="numeric"
              />
            </View>
          </View>
        </View>

        <TouchableOpacity style={styles.clearButton} onPress={clearFilters}>
          <Text style={styles.clearButtonText}>Clear Filters</Text>
        </TouchableOpacity>
      </View>

      {/* Items Grid */}
      <FlatList
        data={filteredItems}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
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
  header: {
    marginTop: 40,
    paddingHorizontal: 15,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  list: {
    flex: 1,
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
  filterSection: {
    margin: 15,
  },
  filterRow: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 15,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  chipsContainer: {
    marginBottom: 10,
  },
  filterLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
    marginBottom: 5,
  },
  chipsList: {
    paddingTop: 5,
  },
  categoryChip: {
    paddingHorizontal: 15,
    paddingVertical: 8,
    marginRight: 10,
    borderRadius: 20,
    backgroundColor: '#F0F0F8',
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  categoryChipSelected: {
    backgroundColor: '#D2B48C',
    borderColor: '#D2B48C',
  },
  categoryChipText: {
    fontSize: 14,
    color: '#666',
  },
  categoryChipTextSelected: {
    color: '#FFFFFF',
    fontWeight: '500',
  },
  priceContainer: {
    marginBottom: 10,
  },
  priceInputs: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  priceInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 5,
    padding: 8,
    fontSize: 14,
    textAlign: 'center',
  },
  priceSeparator: {
    marginHorizontal: 10,
    fontSize: 16,
    color: '#666',
  },
  clearButton: {
    backgroundColor: '#D2B48C',
    borderRadius: 5,
    padding: 10,
    alignItems: 'center',
  },
  clearButtonText: {
    color: '#FFFFFF',
    fontWeight: '500',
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
    color: '#D2B48C',
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 50,
  },
  emptyText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
});