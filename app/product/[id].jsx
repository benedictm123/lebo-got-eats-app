import React, { useEffect, useState } from 'react';
import {
  SafeAreaView,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '../../supabase-client'; // Adjust path as needed
import { useLocalSearchParams } from 'expo-router';

export default function ItemDetailScreen() {
  const params = useLocalSearchParams();
  const itemId = params?.id;
  const router = useRouter();
  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    const fetchItem = async () => {
      if (!itemId) {
        console.log('No ID provided in params');
        setLoading(false);
        return;
      }

      try {
        console.log('Fetching item with ID:', itemId, ' (type:', typeof itemId, ')');

        // Ensure ID is string for Supabase query (adjust if DB uses integer)
        const queryId = String(itemId);

        const { data, error } = await supabase
          .from('products')
          .select('*')
          .eq('id', queryId)
          .single();

        console.log('Fetch response:', { data, error });

        if (error) {
          console.error('Error fetching item:', error);
        } else if (data) {
          // Ensure favorite is set (default to false if missing)
          setItem({
            ...data,
            favorite: data.favorite || false,
          });
        } else {
          console.log('No data returned for ID:', queryId);
        }
      } catch (err) {
        console.error('Uncaught error during fetch:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchItem();
  }, [itemId]);

  const incrementQuantity = () => setQuantity(quantity + 1);
  const decrementQuantity = () => quantity > 1 && setQuantity(quantity - 1);

  const addToCart = async () => {
    if (!item || !itemId) {
      console.log('Item or ID not available');
      return;
    }

    try {
      // Get current user
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) {
        console.error('User not authenticated:', userError);
        return;
      }

      const totalPrice = quantity * item.price;

      // Check if cart entry already exists for this user and product
      const { data: existingCartItem, error: checkError } = await supabase
        .from('cart')
        .select('*')
        .eq('user_id', user.id)
        .eq('product_id', itemId)
        .single();

      if (checkError && checkError.code !== 'PGRST116') { // PGRST116 = no rows found
        console.error('Error checking cart:', checkError);
        return;
      }

      let updatedData;
      if (existingCartItem) {
        // Update existing entry
        const newQuantity = existingCartItem.quantity + quantity;
        const newTotalPrice = newQuantity * item.price;

        const { data: updateData, error: updateError } = await supabase
          .from('cart')
          .update({
            quantity: newQuantity,
            total: newTotalPrice,
          })
          .eq('product_id', itemId)
          .eq('user_id', user.id)
          .select()
          .single();

        if (updateError) {
          console.error('Error updating cart:', updateError);
          return;
        }

        updatedData = updateData;
        console.log('Updated cart item:', updatedData);
      } else {
        // Insert new entry
        const { data: insertData, error: insertError } = await supabase
          .from('cart')
          .insert([
            {
              user_id: user.id,
              product_id: itemId,
              quantity: quantity,
              total: totalPrice,
            }
          ])
          .select()
          .single();

        if (insertError) {
          console.error('Error adding to cart:', insertError);
          return;
        }

        updatedData = insertData;
        console.log('Added to cart:', updatedData);
      }

      // Navigate to cart
      router.push('/(tabs)/cart');
    } catch (err) {
      console.error('Uncaught error adding to cart:', err);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#D2B48C" />
        </View>
      </SafeAreaView>
    );
  }

  if (!item) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Item not found for ID: {itemId || 'unknown'}.</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView style={styles.container}>
        {/* Large Image */}
        <Image source={{ uri: item.image }} style={styles.itemImage} />

        {/* Details */}
        <View style={styles.detailsContainer}>
          {/* Title */}
          <Text style={styles.title}>{item.name}</Text>

          {/* Description */}
          <View style={styles.descriptionContainer}>
            <Text style={styles.description}>{item.description || 'No description available.'}</Text>
          </View>

          {/* Price and Rating */}
          <View style={styles.priceRatingContainer}>
            <Text style={styles.price}>R{item.price}</Text>
            <View style={styles.ratingContainer}>
              <Text style={styles.rating}>⭐ {item.rating}</Text>
            </View>
          </View>

          {/* Quantity Controls */}
          <View style={styles.quantityContainer}>
            <TouchableOpacity style={styles.quantityButton} onPress={decrementQuantity}>
              <Text style={styles.quantityButtonText}>-</Text>
            </TouchableOpacity>
            <Text style={styles.quantityText}>{quantity}</Text>
            <TouchableOpacity style={styles.quantityButton} onPress={incrementQuantity}>
              <Text style={styles.quantityButtonText}>+</Text>
            </TouchableOpacity>
          </View>

          {/* Add to Cart Button */}
          <TouchableOpacity style={styles.addToCartButton} onPress={addToCart}>
            <Text style={styles.addToCartText}>Add to Cart</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F8F8F8',
  },
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    fontSize: 18,
    color: '#666',
    textAlign: 'center',
  },
  itemImage: {
    width: '100%',
    height: 350,
    resizeMode: 'cover',
  },
  detailsContainer: {
    padding: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
    textAlign: 'center',
  },
  descriptionContainer: {
    marginBottom: 20,
  },
  description: {
    fontSize: 16,
    color: '#666',
    lineHeight: 22,
    textAlign: 'center',
  },
  priceRatingContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  price: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#D2B48C',
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rating: {
    fontSize: 18,
    color: '#FFA500',
  },
  quantityContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  quantityButton: {
    backgroundColor: '#D2B48C',
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 10,
  },
  quantityButtonText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  quantityText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  addToCartButton: {
    backgroundColor: '#D2B48C',
    borderRadius: 10,
    paddingVertical: 15,
    alignItems: 'center',
    marginBottom: 20,
  },
  addToCartText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
});