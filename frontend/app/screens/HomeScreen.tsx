import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useAuth, API_URL } from '../context/AuthContext';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';

export default function HomeScreen({ navigation }: any) {
  const { user, token } = useAuth();
  const [stats, setStats] = useState<any>(null);
  const [purchases, setPurchases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(
    React.useCallback(() => {
      loadData();
    }, [])
  );

  const loadData = async () => {
    try {
      const [statsRes, purchasesRes] = await Promise.all([
        fetch(`${API_URL}/api/dashboard/stats`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${API_URL}/api/purchases/my`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      const statsData = await statsRes.json();
      const purchasesData = await purchasesRes.json();

      setStats(statsData);
      setPurchases(purchasesData.filter((p: any) => p.status === 'active'));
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
      case 'active': return '#10b981';
      case 'pending': return '#f59e0b';
      case 'stopped': return '#ef4444';
      case 'maintenance': return '#8b5cf6';
      default: return '#6b7280';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'active': return 'نشط';
      case 'pending': return 'قيد المراجعة';
      case 'stopped': return 'متوقف';
      case 'maintenance': return 'صيانة';
      default: return status;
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
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <View style={styles.header}>
        <Text style={styles.greeting}>مرحباً {user?.name}</Text>
        <Ionicons name="notifications-outline" size={24} color="#1f2937" />
      </View>

      {/* Stats Cards */}
      <View style={styles.statsContainer}>
        <View style={[styles.statCard, styles.balanceCard]}>
          <Ionicons name="wallet" size={32} color="#fff" />
          <Text style={styles.statValue}>${stats?.balance?.toFixed(2) || '0.00'}</Text>
          <Text style={styles.statLabel}>الرصيد المتاح</Text>
        </View>

        <View style={styles.statCard}>
          <Ionicons name="trending-up" size={24} color="#f59e0b" />
          <Text style={[styles.statValue, styles.statValueSmall]}>
            ${stats?.today_earnings?.toFixed(2) || '0.00'}
          </Text>
          <Text style={styles.statLabel}>أرباح اليوم</Text>
        </View>

        <View style={styles.statCard}>
          <Ionicons name="cash" size={24} color="#10b981" />
          <Text style={[styles.statValue, styles.statValueSmall]}>
            ${stats?.total_earnings?.toFixed(2) || '0.00'}
          </Text>
          <Text style={styles.statLabel}>إجمالي الأرباح</Text>
        </View>
      </View>

      {/* Quick Actions */}
      <View style={styles.actionsContainer}>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => navigation.navigate('الخطط')}
        >
          <Ionicons name="add-circle" size={24} color="#fff" />
          <Text style={styles.actionButtonText}>شراء خطة</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionButton, styles.actionButtonSecondary]}
          onPress={() => navigation.navigate('Withdrawal')}
        >
          <Ionicons name="arrow-up-circle" size={24} color="#f59e0b" />
          <Text style={[styles.actionButtonText, styles.actionButtonTextSecondary]}>سحب الأرباح</Text>
        </TouchableOpacity>
      </View>

      {/* Active Plans */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>الخطط النشطة</Text>
          <Text style={styles.sectionCount}>({purchases.length})</Text>
        </View>

        {purchases.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="cloud-offline-outline" size={64} color="#d1d5db" />
            <Text style={styles.emptyText}>لا توجد خطط نشطة</Text>
            <TouchableOpacity
              style={styles.emptyButton}
              onPress={() => navigation.navigate('الخطط')}
            >
              <Text style={styles.emptyButtonText}>تصفح الخطط</Text>
            </TouchableOpacity>
          </View>
        ) : (
          purchases.map((purchase: any) => (
            <View key={purchase._id} style={styles.planCard}>
              <View style={styles.planHeader}>
                <View>
                  <Text style={styles.planName}>{purchase.plan_name}</Text>
                  <View style={[styles.statusBadge, { backgroundColor: getStatusColor(purchase.status) }]}>
                    <Text style={styles.statusText}>{getStatusText(purchase.status)}</Text>
                  </View>
                </View>
                <Text style={styles.planPrice}>${purchase.plan_price}</Text>
              </View>
              <View style={styles.planDetails}>
                <View style={styles.planDetailItem}>
                  <Ionicons name="calendar-outline" size={16} color="#6b7280" />
                  <Text style={styles.planDetailText}>
                    {purchase.plan_duration} يوم
                  </Text>
                </View>
                <View style={styles.planDetailItem}>
                  <Ionicons name="trending-up-outline" size={16} color="#6b7280" />
                  <Text style={styles.planDetailText}>
                    ${purchase.daily_return}/يوم
                  </Text>
                </View>
              </View>
            </View>
          ))
        )}
      </View>

      {/* Referral Section */}
      <View style={styles.referralCard}>
        <View style={styles.referralHeader}>
          <Ionicons name="gift" size={32} color="#f59e0b" />
          <Text style={styles.referralTitle}>اربح مع الإحالة</Text>
        </View>
        <Text style={styles.referralText}>كود الإحالة الخاص بك</Text>
        <View style={styles.referralCode}>
          <Text style={styles.referralCodeText}>{stats?.referral_code}</Text>
        </View>
      </View>
    </ScrollView>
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
  },
  greeting: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  statsContainer: {
    flexDirection: 'row',
    padding: 16,
    gap: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  balanceCard: {
    backgroundColor: '#f59e0b',
    flex: 1.5,
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    marginTop: 8,
  },
  statValueSmall: {
    fontSize: 16,
    color: '#1f2937',
  },
  statLabel: {
    fontSize: 12,
    color: '#fff',
    marginTop: 4,
  },
  actionsContainer: {
    flexDirection: 'row',
    padding: 16,
    gap: 12,
  },
  actionButton: {
    flex: 1,
    backgroundColor: '#f59e0b',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  actionButtonSecondary: {
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: '#f59e0b',
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  actionButtonTextSecondary: {
    color: '#f59e0b',
  },
  section: {
    padding: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  sectionCount: {
    fontSize: 16,
    color: '#6b7280',
    marginLeft: 8,
  },
  planCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  planHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  planName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 4,
  },
  planPrice: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#f59e0b',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  statusText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  planDetails: {
    flexDirection: 'row',
    gap: 16,
  },
  planDetailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  planDetailText: {
    fontSize: 14,
    color: '#6b7280',
  },
  emptyState: {
    alignItems: 'center',
    padding: 32,
  },
  emptyText: {
    fontSize: 16,
    color: '#6b7280',
    marginTop: 16,
  },
  emptyButton: {
    backgroundColor: '#f59e0b',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 16,
  },
  emptyButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  referralCard: {
    backgroundColor: '#fff',
    margin: 16,
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  referralHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  referralTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  referralText: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 8,
  },
  referralCode: {
    backgroundColor: '#fef3c7',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#f59e0b',
    borderStyle: 'dashed',
  },
  referralCodeText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#f59e0b',
    letterSpacing: 2,
  },
});