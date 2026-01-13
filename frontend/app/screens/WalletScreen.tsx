import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { useAuth, API_URL } from '../context/AuthContext';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';

export default function WalletScreen({ navigation }: any) {
  const { token, user } = useAuth();
  const [stats, setStats] = useState<any>(null);
  const [earnings, setEarnings] = useState([]);
  const [withdrawals, setWithdrawals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [statsRes, earningsRes, withdrawalsRes] = await Promise.all([
        fetch(`${API_URL}/api/dashboard/stats`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${API_URL}/api/earnings/my`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${API_URL}/api/withdrawals/my`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      const [statsData, earningsData, withdrawalsData] = await Promise.all([
        statsRes.json(),
        earningsRes.json(),
        withdrawalsRes.json(),
      ]);

      setStats(statsData);
      setEarnings(earningsData);
      setWithdrawals(withdrawalsData);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const loadData = async () => {
    try {
      const [statsRes, earningsRes, withdrawalsRes] = await Promise.all([
        fetch(`${API_URL}/api/dashboard/stats`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${API_URL}/api/earnings/my`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${API_URL}/api/withdrawals/my`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      const [statsData, earningsData, withdrawalsData] = await Promise.all([
        statsRes.json(),
        earningsRes.json(),
        withdrawalsRes.json(),
      ]);

      setStats(statsData);
      setEarnings(earningsData);
      setWithdrawals(withdrawalsData);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
      case 'approved':
        return '#10b981';
      case 'pending':
        return '#f59e0b';
      case 'rejected':
        return '#ef4444';
      default:
        return '#6b7280';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'completed':
      case 'approved':
        return 'مكتمل';
      case 'pending':
        return 'قيد المعالجة';
      case 'rejected':
        return 'مرفوض';
      default:
        return status;
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('ar-EG', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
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
        <Text style={styles.headerTitle}>المحفظة</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Balance Card */}
        <View style={styles.balanceCard}>
          <View style={styles.balanceHeader}>
            <Ionicons name="wallet" size={32} color="#fff" />
            <Text style={styles.balanceLabel}>الرصيد المتاح</Text>
          </View>
          <Text style={styles.balanceAmount}>${stats?.balance?.toFixed(2) || '0.00'}</Text>
          <View style={styles.balanceStats}>
            <View>
              <Text style={styles.balanceStatLabel}>إجمالي الأرباح</Text>
              <Text style={styles.balanceStatValue}>${stats?.total_earnings?.toFixed(2) || '0.00'}</Text>
            </View>
            <View>
              <Text style={styles.balanceStatLabel}>أرباح اليوم</Text>
              <Text style={styles.balanceStatValue}>${stats?.today_earnings?.toFixed(2) || '0.00'}</Text>
            </View>
          </View>
        </View>

        {/* Withdrawal Button */}
        <TouchableOpacity
          style={styles.withdrawButton}
          onPress={() => navigation.navigate('Withdrawal')}
        >
          <Ionicons name="arrow-up-circle" size={24} color="#fff" />
          <Text style={styles.withdrawButtonText}>سحب الأرباح</Text>
        </TouchableOpacity>

        {/* Tabs */}
        <View style={styles.tabs}>
          <View style={[styles.tab, styles.tabActive]}>
            <Text style={[styles.tabText, styles.tabTextActive]}>الأرباح</Text>
          </View>
          <View style={styles.tab}>
            <Text style={styles.tabText}>السحوبات</Text>
          </View>
        </View>

        {/* Earnings List */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>آخر الأرباح</Text>
          {earnings.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="cash-outline" size={48} color="#d1d5db" />
              <Text style={styles.emptyText}>لا توجد أرباح بعد</Text>
            </View>
          ) : (
            earnings.slice(0, 10).map((earning: any) => (
              <View key={earning._id} style={styles.transactionCard}>
                <View style={styles.transactionIcon}>
                  <Ionicons name="trending-up" size={24} color="#10b981" />
                </View>
                <View style={styles.transactionDetails}>
                  <Text style={styles.transactionTitle}>ربح يومي</Text>
                  <Text style={styles.transactionDate}>{formatDate(earning.date)}</Text>
                </View>
                <Text style={styles.transactionAmount}>+${earning.amount.toFixed(2)}</Text>
              </View>
            ))
          )}
        </View>

        {/* Withdrawals List */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>طلبات السحب</Text>
          {withdrawals.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="arrow-up-circle-outline" size={48} color="#d1d5db" />
              <Text style={styles.emptyText}>لا توجد طلبات سحب</Text>
            </View>
          ) : (
            withdrawals.map((withdrawal: any) => (
              <View key={withdrawal._id} style={styles.transactionCard}>
                <View style={[styles.transactionIcon, { backgroundColor: '#fef3c7' }]}>
                  <Ionicons name="arrow-up" size={24} color="#f59e0b" />
                </View>
                <View style={styles.transactionDetails}>
                  <Text style={styles.transactionTitle}>طلب سحب</Text>
                  <Text style={styles.transactionDate}>{formatDate(withdrawal.created_at)}</Text>
                </View>
                <View style={styles.transactionRight}>
                  <Text style={[styles.transactionAmount, { color: '#f59e0b' }]}>
                    -${withdrawal.amount.toFixed(2)}
                  </Text>
                  <View style={[styles.statusBadge, { backgroundColor: getStatusColor(withdrawal.status) }]}>
                    <Text style={styles.statusText}>{getStatusText(withdrawal.status)}</Text>
                  </View>
                </View>
              </View>
            ))
          )}
        </View>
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
  scrollContent: {
    padding: 16,
  },
  balanceCard: {
    backgroundColor: '#f59e0b',
    borderRadius: 16,
    padding: 24,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  balanceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  balanceLabel: {
    fontSize: 16,
    color: '#fff',
  },
  balanceAmount: {
    fontSize: 40,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 20,
  },
  balanceStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.3)',
  },
  balanceStatLabel: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  balanceStatValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginTop: 4,
  },
  withdrawButton: {
    backgroundColor: '#10b981',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
  },
  withdrawButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  tabs: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 4,
    marginBottom: 20,
  },
  tab: {
    flex: 1,
    padding: 12,
    alignItems: 'center',
    borderRadius: 8,
  },
  tabActive: {
    backgroundColor: '#f59e0b',
  },
  tabText: {
    fontSize: 15,
    color: '#6b7280',
  },
  tabTextActive: {
    color: '#fff',
    fontWeight: 'bold',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 12,
  },
  transactionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  transactionIcon: {
    width: 48,
    height: 48,
    backgroundColor: '#d1fae5',
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  transactionDetails: {
    flex: 1,
  },
  transactionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 4,
  },
  transactionDate: {
    fontSize: 13,
    color: '#6b7280',
  },
  transactionAmount: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#10b981',
  },
  transactionRight: {
    alignItems: 'flex-end',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    marginTop: 4,
  },
  statusText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: 'bold',
  },
  emptyState: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 12,
  },
});