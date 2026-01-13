import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useAuth, API_URL } from '../context/AuthContext';
import { Ionicons } from '@expo/vector-icons';

export default function AdminWithdrawalsScreen() {
  const { token } = useAuth();
  const [withdrawals, setWithdrawals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadWithdrawals();
  }, []);

  const loadWithdrawals = async () => {
    try {
      const response = await fetch(`${API_URL}/api/withdrawals/pending`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      setWithdrawals(data);
    } catch (error) {
      console.error('Error loading withdrawals:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadWithdrawals();
  };

  const handleProcess = async (withdrawalId: string, status: string) => {
    const title = status === 'approved' ? 'موافقة' : 'رفض';
    const message = status === 'approved' 
      ? 'هل تريد الموافقة على هذا السحب؟'
      : 'هل تريد رفض هذا السحب؟';

    Alert.alert(title, message, [
      { text: 'إلغاء', style: 'cancel' },
      {
        text: 'تأكيد',
        onPress: async () => {
          try {
            const response = await fetch(`${API_URL}/api/withdrawals/process`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
              },
              body: JSON.stringify({
                withdrawal_id: withdrawalId,
                status,
              }),
            });

            const data = await response.json();

            if (response.ok) {
              Alert.alert('نجاح', data.message);
              loadWithdrawals();
            } else {
              Alert.alert('خطأ', data.detail);
            }
          } catch (error) {
            Alert.alert('خطأ', 'حدث خطأ أثناء معالجة الطلب');
          }
        },
      },
    ]);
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
        <Text style={styles.headerTitle}>طلبات السحب</Text>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{withdrawals.length}</Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {withdrawals.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="checkmark-done-circle" size={64} color="#d1d5db" />
            <Text style={styles.emptyText}>لا توجد طلبات معلقة</Text>
          </View>
        ) : (
          withdrawals.map((withdrawal: any) => (
            <View key={withdrawal._id} style={styles.withdrawalCard}>
              <View style={styles.cardHeader}>
                <View>
                  <Text style={styles.userName}>{withdrawal.user_name}</Text>
                  <Text style={styles.userEmail}>{withdrawal.user_email}</Text>
                </View>
                <View style={styles.amountBadge}>
                  <Text style={styles.amountText}>${withdrawal.amount.toFixed(2)}</Text>
                </View>
              </View>

              <View style={styles.infoSection}>
                <View style={styles.infoRow}>
                  <Ionicons name="wallet" size={20} color="#6b7280" />
                  <Text style={styles.infoLabel}>عنوان المحفظة:</Text>
                </View>
                <Text style={styles.walletAddress} numberOfLines={1}>
                  {withdrawal.wallet_address}
                </Text>
              </View>

              <View style={styles.infoSection}>
                <View style={styles.infoRow}>
                  <Ionicons name="calendar" size={20} color="#6b7280" />
                  <Text style={styles.infoLabel}>تاريخ الطلب:</Text>
                </View>
                <Text style={styles.infoValue}>
                  {new Date(withdrawal.created_at).toLocaleDateString('ar-EG')}
                </Text>
              </View>

              <View style={styles.actions}>
                <TouchableOpacity
                  style={styles.approveButton}
                  onPress={() => handleProcess(withdrawal._id, 'approved')}
                >
                  <Ionicons name="checkmark-circle" size={20} color="#fff" />
                  <Text style={styles.approveButtonText}>موافقة وتحويل</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.rejectButton}
                  onPress={() => handleProcess(withdrawal._id, 'rejected')}
                >
                  <Ionicons name="close-circle" size={20} color="#ef4444" />
                  <Text style={styles.rejectButtonText}>رفض</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}
      </ScrollView>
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
  badge: {
    backgroundColor: '#8b5cf6',
    borderRadius: 16,
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badgeText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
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
  withdrawalCard: {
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
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  userName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  userEmail: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 2,
  },
  amountBadge: {
    backgroundColor: '#dcfce7',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#10b981',
  },
  amountText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#065f46',
  },
  infoSection: {
    marginBottom: 12,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  infoLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6b7280',
  },
  walletAddress: {
    fontSize: 13,
    color: '#1f2937',
    fontFamily: 'monospace',
    backgroundColor: '#f9fafb',
    padding: 8,
    borderRadius: 6,
  },
  infoValue: {
    fontSize: 14,
    color: '#1f2937',
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  approveButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#10b981',
    padding: 12,
    borderRadius: 8,
  },
  approveButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  rejectButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#fff',
    padding: 12,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#fecaca',
    minWidth: 80,
  },
  rejectButtonText: {
    color: '#ef4444',
    fontSize: 14,
    fontWeight: 'bold',
  },
});