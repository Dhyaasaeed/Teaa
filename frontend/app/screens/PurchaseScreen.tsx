import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Image,
} from 'react-native';
import { useAuth, API_URL } from '../context/AuthContext';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';

export default function PurchaseScreen({ route, navigation }: any) {
  const { plan } = route.params;
  const { token } = useAuth();
  const [paymentProof, setPaymentProof] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('خطأ', 'نحتاج إذن الوصول إلى المعرض');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.7,
      base64: true,
    });

    if (!result.canceled && result.assets[0].base64) {
      setPaymentProof(`data:image/jpeg;base64,${result.assets[0].base64}`);
    }
  };

  const handlePurchase = async () => {
    if (!paymentProof) {
      Alert.alert('خطأ', 'الرجاء رفع صورة إثبات الدفع');
      return;
    }

    setLoading(true);
    try {
      console.log('Sending purchase request...');
      const response = await fetch(`${API_URL}/api/purchases`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          plan_id: plan._id,
          payment_proof: paymentProof,
        }),
      });

      const data = await response.json();
      console.log('Purchase response:', data);

      if (response.ok) {
        // Reset the image and show success
        setPaymentProof(null);
        Alert.alert(
          'نجاح ✅', 
          data.message || 'تم إرسال الطلب بنجاح، سيتم مراجعته خلال 24 ساعة',
          [
            { 
              text: 'حسناً', 
              onPress: () => {
                // Navigate back to home
                if (navigation.canGoBack()) {
                  navigation.goBack();
                  navigation.goBack();
                }
              }
            },
          ]
        );
      } else {
        Alert.alert('خطأ', data.detail || 'فشل إرسال الطلب');
      }
    } catch (error) {
      console.error('Purchase error:', error);
      Alert.alert('خطأ', 'حدث خطأ أثناء إرسال الطلب');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#1f2937" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>إتمام الشراء</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.planSummary}>
          <Text style={styles.summaryTitle}>ملخص الطلب</Text>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>الخطة</Text>
            <Text style={styles.summaryValue}>{plan.name}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>السعر</Text>
            <Text style={styles.summaryValue}>${plan.price}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>المدة</Text>
            <Text style={styles.summaryValue}>{plan.duration_days} يوم</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>العائد اليومي</Text>
            <Text style={styles.summaryValue}>${plan.daily_return}</Text>
          </View>
        </View>

        <View style={styles.instructionsCard}>
          <View style={styles.instructionsHeader}>
            <Ionicons name="information-circle" size={32} color="#3b82f6" />
            <Text style={styles.instructionsTitle}>تعليمات الدفع</Text>
          </View>
          <Text style={styles.instructionText}>1. قم بتحويل ${plan.price} USDT إلى عنوان محفظتنا</Text>
          <View style={styles.walletAddress}>
            <Text style={styles.walletAddressText}>TXa1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6</Text>
          </View>
          <Text style={styles.instructionText}>2. التقط صورة لإثبات التحويل</Text>
          <Text style={styles.instructionText}>3. ارفع الصورة أدناه</Text>
          <Text style={styles.instructionText}>4. سيتم مراجعة طلبك خلال 24 ساعة</Text>
        </View>

        <View style={styles.uploadSection}>
          <Text style={styles.uploadTitle}>رفع إثبات الدفع</Text>
          
          {paymentProof ? (
            <View style={styles.imagePreview}>
              <Image source={{ uri: paymentProof }} style={styles.previewImage} />
              <TouchableOpacity style={styles.removeButton} onPress={() => setPaymentProof(null)}>
                <Ionicons name="close-circle" size={32} color="#ef4444" />
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity style={styles.uploadButton} onPress={pickImage}>
              <Ionicons name="cloud-upload" size={48} color="#f59e0b" />
              <Text style={styles.uploadButtonText}>اضغط لرفع الصورة</Text>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.confirmButton, (!paymentProof || loading) && styles.confirmButtonDisabled]}
          onPress={handlePurchase}
          disabled={!paymentProof || loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Text style={styles.confirmButtonText}>تأكيد الطلب</Text>
              <Ionicons name="checkmark-circle" size={20} color="#fff" />
            </>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    paddingTop: 50,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 100,
  },
  planSummary: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  summaryTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 16,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  summaryLabel: {
    fontSize: 15,
    color: '#6b7280',
  },
  summaryValue: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1f2937',
  },
  instructionsCard: {
    backgroundColor: '#eff6ff',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#bfdbfe',
  },
  instructionsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  instructionsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1e40af',
  },
  instructionText: {
    fontSize: 14,
    color: '#1e40af',
    marginBottom: 12,
    lineHeight: 20,
  },
  walletAddress: {
    backgroundColor: '#fff',
    padding: 12,
    borderRadius: 8,
    marginVertical: 12,
    borderWidth: 1,
    borderColor: '#93c5fd',
  },
  walletAddressText: {
    fontSize: 12,
    color: '#1e40af',
    fontFamily: 'monospace',
  },
  uploadSection: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  uploadTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 16,
  },
  uploadButton: {
    borderWidth: 2,
    borderColor: '#f59e0b',
    borderStyle: 'dashed',
    borderRadius: 12,
    padding: 40,
    alignItems: 'center',
    backgroundColor: '#fef3c7',
  },
  uploadButtonText: {
    fontSize: 16,
    color: '#92400e',
    marginTop: 12,
  },
  imagePreview: {
    position: 'relative',
    borderRadius: 12,
    overflow: 'hidden',
  },
  previewImage: {
    width: '100%',
    height: 300,
    borderRadius: 12,
  },
  removeButton: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: '#fff',
    borderRadius: 16,
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  confirmButton: {
    backgroundColor: '#f59e0b',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    padding: 16,
    borderRadius: 12,
  },
  confirmButtonDisabled: {
    opacity: 0.5,
  },
  confirmButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
});