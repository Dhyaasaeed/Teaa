import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useAuth, API_URL } from '../context/AuthContext';
import { Ionicons } from '@expo/vector-icons';

export default function AdminEarningsScreen() {
  const { token } = useAuth();
  const [purchases, setPurchases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedPurchase, setSelectedPurchase] = useState<any>(null);
  const [earningAmount, setEarningAmount] = useState('');

  useEffect(() => {
    loadPurchases();
  }, []);

  const loadPurchases = async () => {
    try {
      // Get all active purchases
      const response = await fetch(`${API_URL}/api/purchases/pending`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      // Filter only active status
      setPurchases(data.filter((p: any) => p.status === 'active'));
    } catch (error) {
      console.error('Error loading purchases:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadPurchases();
  };

  const handleAddEarning = async () => {
    const amount = parseFloat(earningAmount);

    if (!earningAmount || isNaN(amount) || amount <= 0) {
      Alert.alert('خطأ', 'الرجاء إدخال مبلغ صحيح');
      return;
    }

    try {
      const response = await fetch(`${API_URL}/api/earnings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          purchase_id: selectedPurchase._id,
          amount,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        Alert.alert('نجاح', data.message);
        setModalVisible(false);
        setEarningAmount('');
      } else {
        Alert.alert('خطأ', data.detail);
      }
    } catch (error) {
      Alert.alert('خطأ', 'حدث خطأ أثناء إضافة الأرباح');
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#f59e0b" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>إدارة الأرباح</Text>
        <Text style={styles.headerSubtitle}>إضافة العوائد اليومية</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {purchases.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="server-outline" size={64} color="#d1d5db" />
            <Text style={styles.emptyText}>لا توجد أجهزة نشطة</Text>
          </View>
        ) : (
          purchases.map((purchase: any) => (
            <View key={purchase._id} style={styles.purchaseCard}>
              <View style={styles.cardHeader}>
                <View>
                  <Text style={styles.userName}>{purchase.user_name}</Text>
                  <Text style={styles.planName}>{purchase.plan_name}</Text>
                </View>
                <View style={styles.deviceBadge}>
                  <Ionicons name="server" size={16} color="#10b981" />
                  <Text style={styles.deviceText}>{purchase.device_id}</Text>
                </View>
              </View>

              <View style={styles.infoGrid}>
                <View style={styles.infoItem}>
                  <Ionicons name="cash-outline" size={20} color="#6b7280" />
                  <View>
                    <Text style={styles.infoLabel}>العائد اليومي</Text>
                    <Text style={styles.infoValue}>${purchase.daily_return}</Text>
                  </View>
                </View>

                <View style={styles.infoItem}>
                  <Ionicons name="calendar-outline" size={20} color="#6b7280" />
                  <View>
                    <Text style={styles.infoLabel}>المدة</Text>
                    <Text style={styles.infoValue}>{purchase.plan_duration} يوم</Text>
                  </View>
                </View>
              </View>

              <TouchableOpacity
                style={styles.addButton}
                onPress={() => {
                  setSelectedPurchase(purchase);
                  setEarningAmount(purchase.daily_return.toString());
                  setModalVisible(true);
                }}
              >
                <Ionicons name="add-circle" size={20} color="#fff" />
                <Text style={styles.addButtonText}>إضافة أرباح</Text>
              </TouchableOpacity>
            </View>
          ))
        )}
      </ScrollView>

      {/* Add Earnings Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>إضافة أرباح</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color="#6b7280" />
              </TouchableOpacity>
            </View>

            {selectedPurchase && (
              <View style={styles.purchaseInfo}>
                <Text style={styles.purchaseInfoLabel}>المستخدم:</Text>
                <Text style={styles.purchaseInfoValue}>{selectedPurchase.user_name}</Text>
                <Text style={styles.purchaseInfoLabel}>الخطة:</Text>
                <Text style={styles.purchaseInfoValue}>{selectedPurchase.plan_name}</Text>
              </View>
            )}

            <Text style={styles.modalLabel}>مبلغ الأرباح (USDT)</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="0.00"
              value={earningAmount}
              onChangeText={setEarningAmount}
              keyboardType="decimal-pad"
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelButton}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.modalCancelText}>إلغاء</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalConfirmButton} onPress={handleAddEarning}>
                <Text style={styles.modalConfirmText}>إضافة</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f9fafb',
  },
  header: {
    padding: 20,
    paddingTop: 50,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 4,
  },
  scrollContent: {
    padding: 16,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 16,
    color: '#6b7280',
    marginTop: 16,
  },
  purchaseCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  userName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 4,
  },
  planName: {
    fontSize: 14,
    color: '#6b7280',
  },
  deviceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#d1fae5',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  deviceText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#065f46',
  },
  infoGrid: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 16,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  infoLabel: {
    fontSize: 12,
    color: '#6b7280',
  },
  infoValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#10b981',
    padding: 12,
    borderRadius: 8,
  },
  addButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  purchaseInfo: {
    backgroundColor: '#f9fafb',
    padding: 16,
    borderRadius: 8,
    marginBottom: 20,
  },
  purchaseInfoLabel: {
    fontSize: 13,
    color: '#6b7280',
    marginBottom: 4,
  },
  purchaseInfoValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 12,
  },
  modalLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 8,
  },
  modalInput: {
    backgroundColor: '#f9fafb',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 20,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
  },
  modalCancelButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    alignItems: 'center',
  },
  modalCancelText: {
    fontSize: 16,
    color: '#6b7280',
  },
  modalConfirmButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#10b981',
    alignItems: 'center',
  },
  modalConfirmText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
  },
});