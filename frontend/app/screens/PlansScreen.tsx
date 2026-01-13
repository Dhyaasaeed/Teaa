import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useAuth, API_URL } from '../context/AuthContext';
import { Ionicons } from '@expo/vector-icons';

export default function PlansScreen({ navigation }: any) {
  const { token } = useAuth();
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadPlans();
  }, []);

  const loadPlans = async () => {
    try {
      const response = await fetch(`${API_URL}/api/plans`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      setPlans(data);
    } catch (error) {
      console.error('Error loading plans:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadPlans();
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
        <Text style={styles.headerTitle}>خطط التعدين</Text>
        <Text style={styles.headerSubtitle}>اختر الخطة المناسبة لك</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {plans.map((plan: any) => (
          <TouchableOpacity
            key={plan._id}
            style={styles.planCard}
            onPress={() => navigation.navigate('PlanDetails', { plan })}
          >
            <View style={styles.planHeader}>
              <View style={styles.planBadge}>
                <Ionicons name="server" size={24} color="#f59e0b" />
              </View>
              <View style={styles.planTitleContainer}>
                <Text style={styles.planName}>{plan.name}</Text>
                <Text style={styles.planHash}>{plan.hash_rate}</Text>
              </View>
              <Text style={styles.planPrice}>${plan.price}</Text>
            </View>

            <View style={styles.planStats}>
              <View style={styles.planStat}>
                <Ionicons name="calendar" size={16} color="#6b7280" />
                <Text style={styles.planStatText}>{plan.duration_days} يوم</Text>
              </View>
              <View style={styles.planStat}>
                <Ionicons name="trending-up" size={16} color="#10b981" />
                <Text style={[styles.planStatText, { color: '#10b981' }]}>
                  ${plan.daily_return}/يوم
                </Text>
              </View>
            </View>

            <Text style={styles.planDescription} numberOfLines={2}>
              {plan.description}
            </Text>

            <View style={styles.planFeatures}>
              {plan.features.slice(0, 2).map((feature: string, index: number) => (
                <View key={index} style={styles.featureItem}>
                  <Ionicons name="checkmark-circle" size={16} color="#10b981" />
                  <Text style={styles.featureText}>{feature}</Text>
                </View>
              ))}
            </View>

            <View style={styles.planFooter}>
              <View style={styles.returnInfo}>
                <Text style={styles.returnLabel}>العائد المتوقع</Text>
                <Text style={styles.returnValue}>
                  ${(plan.daily_return * plan.duration_days).toFixed(2)}
                </Text>
              </View>
              <TouchableOpacity
                style={styles.selectButton}
                onPress={() => navigation.navigate('PlanDetails', { plan })}
              >
                <Text style={styles.selectButtonText}>اختر</Text>
                <Ionicons name="arrow-forward" size={16} color="#fff" />
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        ))}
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
  headerSubtitle: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 4,
  },
  scrollContent: {
    padding: 16,
  },
  planCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  planHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  planBadge: {
    width: 48,
    height: 48,
    backgroundColor: '#fef3c7',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  planTitleContainer: {
    flex: 1,
  },
  planName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  planHash: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 2,
  },
  planPrice: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#f59e0b',
  },
  planStats: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 12,
  },
  planStat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  planStatText: {
    fontSize: 14,
    color: '#6b7280',
  },
  planDescription: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 12,
    lineHeight: 20,
  },
  planFeatures: {
    marginBottom: 16,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  featureText: {
    fontSize: 13,
    color: '#4b5563',
  },
  planFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  returnInfo: {
    flex: 1,
  },
  returnLabel: {
    fontSize: 12,
    color: '#6b7280',
  },
  returnValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#10b981',
    marginTop: 2,
  },
  selectButton: {
    backgroundColor: '#f59e0b',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  selectButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});