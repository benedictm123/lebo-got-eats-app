import React, { useEffect, useState } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Picker } from '@react-native-picker/picker';
import { supabase } from '../supabase-client'; // Adjust path as needed
import { decode } from 'base64-arraybuffer'; // npm install base64-arraybuffer

export default function AddProductScreen() {
  const router = useRouter();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [description, setDescription] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [image, setImage] = useState(null); // { uri, base64, name }
  const [imageUrl, setImageUrl] = useState(''); // After upload

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      const { data, error } = await supabase.from('category').select('*');
      if (error) throw error;
      setCategories(data || []);
      if (data.length > 0) setSelectedCategory(data[0].id);
    } catch (err) {
      console.error('Error fetching categories:', err);
      Alert.alert('Error', 'Failed to load categories');
    } finally {
      setLoading(false);
    }
  };

  const pickImage = async () => {
    // Request permissions if needed
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Required', 'Please grant access to your photo library.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
      base64: true, // Enable base64 for upload compatibility
    });

    if (!result.canceled && result.assets && result.assets[0]) {
      const asset = result.assets[0];
      console.log('Selected image:', { uri: asset.uri, hasBase64: !!asset.base64 }); // Debug log
      setImage({
        uri: asset.uri,
        base64: asset.base64,
        name: `product-${Date.now()}.jpg`,
      });
      setImageUrl(''); // Clear previous URL
    } else {
      console.log('Image picker canceled or no assets:', result); // Debug
    }
  };

  const uploadImage = async () => {
    if (!image || !image.base64) {
      Alert.alert('Error', 'Please select an image with base64 data');
      return null;
    }

    setUploading(true);
    try {
      // Convert base64 to ArrayBuffer for Supabase upload
      const arrayBuffer = decode(image.base64);

      const { data: uploadData, error } = await supabase.storage
        .from('product_images') // Bucket name
        .upload(image.name, arrayBuffer, {
          contentType: 'image/jpeg',
          cacheControl: '3600',
          upsert: false,
        });

      if (error) throw error;

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('product_images')
        .getPublicUrl(uploadData.path);

      setImageUrl(publicUrl);
      return publicUrl;
    } catch (err) {
      console.error('Upload error:', err);
      Alert.alert('Error', `Failed to upload image: ${err.message}`);
      return null;
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async () => {
    if (!name || !price || !selectedCategory || !image) {
      Alert.alert('Error', 'Please fill all required fields and select an image');
      return;
    }

    const priceNum = parseFloat(price);
    if (isNaN(priceNum) || priceNum <= 0) {
      Alert.alert('Error', 'Price must be a positive number');
      return;
    }

    // Upload image if not already uploaded
    if (!imageUrl) {
      const uploadedUrl = await uploadImage();
      if (!uploadedUrl) return;
    }

    setUploading(true);
    try {
      const { error } = await supabase
        .from('products')
        .insert({
          name,
          image: imageUrl,
          price: priceNum,
          rating: 4.5, 
          favorite: false,
          category_id: selectedCategory,
          description,
        });

      if (error) throw error;

      Alert.alert('Success', 'Product added successfully!', [
        { text: 'OK', onPress: () => router.push('/profile') }
      ]);
    } catch (err) {
      console.error('Insert error:', err);
      Alert.alert('Error', `Failed to add product: ${err.message}`);
    } finally {
      setUploading(false);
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

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={styles.title}>Add New Product</Text>

        <TextInput
          style={styles.input}
          placeholder="Product Name *"
          value={name}
          onChangeText={setName}
        />

        <TextInput
          style={styles.input}
          placeholder="Price (R) *"
          value={price}
          onChangeText={setPrice}
          keyboardType="numeric"
        />

        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder="Description"
          value={description}
          onChangeText={setDescription}
          multiline
          numberOfLines={4}
        />

        <View style={styles.pickerContainer}>
          <Text style={styles.label}>Category *</Text>
          <Picker
            selectedValue={selectedCategory}
            onValueChange={setSelectedCategory}
            style={styles.picker}
          >
            {categories.map(cat => (
              <Picker.Item key={cat.id} label={cat.name} value={cat.id} />
            ))}
          </Picker>
        </View>

        <TouchableOpacity style={styles.imageButton} onPress={pickImage}>
          <Text style={styles.imageButtonText}>
            {image ? 'Change Image' : 'Select Product Image *'}
          </Text>
        </TouchableOpacity>

        {image && image.uri && (
          <View style={styles.imagePreview}>
            <Image source={{ uri: image.uri }} style={styles.previewImage} />
          </View>
        )}

        {imageUrl ? (
          <Text style={styles.uploadedText}>Image uploaded successfully!</Text>
        ) : image ? (
          <TouchableOpacity 
            style={styles.uploadButton} 
            onPress={uploadImage}
            disabled={uploading}
          >
            <Text style={styles.uploadButtonText}>Upload Image</Text>
          </TouchableOpacity>
        ) : null}

        <TouchableOpacity
          style={[styles.submitButton, uploading && styles.disabledButton]}
          onPress={handleSubmit}
          disabled={uploading}
        >
          {uploading ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Text style={styles.submitButtonText}>Add Product</Text>
          )}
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
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 20,
    textAlign: 'center',
  },
  input: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 10,
    padding: 15,
    fontSize: 16,
    marginBottom: 15,
    backgroundColor: '#FFFFFF',
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  pickerContainer: {
    marginBottom: 15,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  label: {
    fontSize: 14,
    color: '#666',
    marginLeft: 15,
    marginTop: 10,
  },
  picker: {
    height: 50,
  },
  imageButton: {
    backgroundColor: '#D2B48C',
    borderRadius: 10,
    padding: 15,
    alignItems: 'center',
    marginBottom: 15,
  },
  imageButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  imagePreview: {
    alignItems: 'center',
    marginBottom: 15,
  },
  previewImage: {
    width: 150,
    height: 150,
    borderRadius: 10,
  },
  uploadButton: {
    backgroundColor: '#4CAF50',
    borderRadius: 10,
    padding: 15,
    alignItems: 'center',
    marginBottom: 20,
  },
  uploadButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  uploadedText: {
    color: '#4CAF50',
    textAlign: 'center',
    marginBottom: 20,
    fontWeight: '500',
  },
  submitButton: {
    backgroundColor: '#D2B48C',
    borderRadius: 10,
    padding: 15,
    alignItems: 'center',
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 18,
  },
  disabledButton: {
    opacity: 0.7,
  },
});