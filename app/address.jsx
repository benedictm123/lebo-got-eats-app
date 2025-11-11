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
import { useRouter } from 'expo-router';
import { supabase } from '../supabase-client'; // Adjust path as needed

export default function AddressScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [existingAddress, setExistingAddress] = useState(null);
  const [houseNumber, setHouseNumber] = useState(0);
  const [streetName, setStreetName] = useState('');
  const [town, setTown] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');

  useEffect(() => {
    const fetchUserAddress = async () => {
      try {
        setLoading(true);

        // Get current user
        const { data: { user }, error: userError } = await supabase.auth.getUser();
        if (userError || !user) {
          console.error('User not authenticated:', userError);
          return;
        }

        // Fetch existing address for the user
        const { data, error } = await supabase
          .from('address')
          .select('*')
          .eq('user_id', user.id)
          .single();

        if (error && error.code !== 'PGRST116') { // PGRST116 = no rows found
          console.error('Error fetching address:', error);
        } else if (data) {
          setExistingAddress(data);
          setHouseNumber(data.house_number || 11);
          setStreetName(data.street_name || '');
          setTown(data.town || '');
          setCity(data.city || '');
          setPostalCode(data.postal_code || '');
        }
      } catch (err) {
        console.error('Uncaught error fetching address:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchUserAddress();
  }, []);

  const handleSaveAddress = async () => {
    if (!houseNumber || !streetName || !town || !city || !postalCode) {
      Alert.alert('Error', 'All fields are required');
      return;
    }

    try {
      // Get current user
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) {
        console.error('User not authenticated:', userError);
        return;
      }

      const addressData = {
        user_id: user.id,
        house_number: houseNumber,
        street_name: streetName,
        town,
        city,
        postal_code: postalCode,
      };

      let addressId;
      if (existingAddress) {
        // Update existing address
        const { data: updateData, error: updateError } = await supabase
          .from('address')
          .update(addressData)
          .eq('id', existingAddress.id)
          .select()
          .single();

        if (updateError) {
          console.error('Error updating address:', updateError);
          Alert.alert('Error', 'Failed to update address');
          return;
        }
        addressId = updateData.id;
        console.log('Updated address:', updateData);
      } else {
        // Insert new address
        const { data: insertData, error: insertError } = await supabase
          .from('address')
          .insert([addressData])
          .select()
          .single();

        if (insertError) {
          console.error('Error inserting address:', insertError);
          Alert.alert('Error', 'Failed to save address');
          return;
        }
        addressId = insertData.id;
        console.log('Created address:', insertData);
      }

      // Fetch cart items for the user to calculate total
      const { data: cartData, error: cartError } = await supabase
        .from('cart')
        .select(`
          *,
          products (
            id,
            name,
            price
          )
        `)
        .eq('user_id', user.id);

      if (cartError) {
        console.error('Error fetching cart:', cartError);
        Alert.alert('Error', 'Failed to process cart');
        return;
      }

      const cartTotal = cartData?.reduce((sum, cartItem) => sum + (cartItem.quantity * cartItem.products.price), 0) || 0;

      if (cartTotal === 0) {
        Alert.alert('Error', 'Cart is empty');
        return;
      }

      // Insert order
      const { data: orderData, error: orderError } = await supabase
        .from('order')
        .insert([
          {
            user_id: user.id,
            address_id: addressId,
            total: cartTotal,
            status: 'pending', // or 'placed'
          }
        ])
        .select()
        .single();

      if (orderError) {
        console.error('Error creating order:', orderError);
        Alert.alert('Error', 'Failed to place order');
        return;
      }

      const newOrderId = orderData.id;
      console.log('Created order:', orderData);

      // Insert each cart item into order_items table
      const orderItemsData = cartData.map((cartItem) => ({
        order_id: newOrderId,
        product_id: cartItem.product_id,
        quantity: cartItem.quantity,
        price_at_time: cartItem.products.price,
      }));

      const { data: insertedOrderItems, error: orderItemsError } = await supabase
        .from('order_items')
        .insert(orderItemsData)
        .select();

      if (orderItemsError) {
        console.error('Error inserting order items:', orderItemsError);
        Alert.alert('Error', 'Failed to save order items');
        return;
      }

      console.log('Created order items:', insertedOrderItems);

      // Clear cart after order (delete all cart items for user)
      const { error: clearCartError } = await supabase
        .from('cart')
        .delete()
        .eq('user_id', user.id);

      if (clearCartError) {
        console.error('Error clearing cart:', clearCartError);
      }

      Alert.alert('Success', `Order placed successfully! Total: R${cartTotal.toFixed(2)}`);
      router.push(`/order/${newOrderId}`); // Navigate to order details with new order ID
    } catch (err) {
      console.error('Uncaught error saving address and placing order:', err);
      Alert.alert('Error', 'Failed to place order');
    }
  };

  const buttonText = existingAddress && !editing ? 'Next' : existingAddress ? 'Update Address' : 'Save Address';

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text style={styles.title}>Shipping Address</Text>
        </View>

        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            placeholder="House Number"
            value={houseNumber}
            onChangeText={setHouseNumber}
            editable={editing || !existingAddress}
          />
          <TextInput
            style={styles.input}
            placeholder="Street Name"
            value={streetName}
            onChangeText={setStreetName}
            editable={editing || !existingAddress}
          />
          <TextInput
            style={styles.input}
            placeholder="Town"
            value={town}
            onChangeText={setTown}
            editable={editing || !existingAddress}
          />
          <TextInput
            style={styles.input}
            placeholder="City"
            value={city}
            onChangeText={setCity}
            editable={editing || !existingAddress}
          />
          <TextInput
            style={styles.input}
            placeholder="Postal Code"
            value={postalCode}
            onChangeText={setPostalCode}
            keyboardType="numeric"
            editable={editing || !existingAddress}
          />
        </View>

        <TouchableOpacity style={styles.saveButton} onPress={handleSaveAddress}>
          <Text style={styles.saveButtonText}>{buttonText}</Text>
        </TouchableOpacity>

        {existingAddress && !editing && (
          <TouchableOpacity style={styles.editButton} onPress={() => setEditing(true)}>
            <Text style={styles.editButtonText}>Edit Address</Text>
          </TouchableOpacity>
        )}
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
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 40,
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
  inputContainer: {
    marginBottom: 20,
  },
  input: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 15,
    fontSize: 16,
    marginBottom: 10,
    backgroundColor: '#FFFFFF',
  },
  saveButton: {
    backgroundColor: '#D2B48C',
    borderRadius: 10,
    paddingVertical: 15,
    alignItems: 'center',
    marginBottom: 10,
  },
  saveButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  editButton: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D2B48C',
    borderRadius: 10,
    paddingVertical: 15,
    alignItems: 'center',
  },
  editButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#D2B48C',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});