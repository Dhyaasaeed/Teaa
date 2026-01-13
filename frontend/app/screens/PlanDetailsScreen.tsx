import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export default function PlanDetailsScreen({ route, navigation }: any) {
  const { plan } = route.params;

  const totalReturn = (plan.daily_return * plan.duration_days).toFixed(2);
  const profit = (totalReturn - plan.price).toFixed(2);
  const profitPercentage = ((profit / plan.price) * 100).toFixed(1);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#1f2937" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>تفاصيل الخطة</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.planHeader}>
          <View style={styles.iconContainer}>
            <Ionicons name="server" size={48} color="#f59e0b" />
          </View>
          <Text style={styles.planName}>{plan.name}</Text>
          <Text style={styles.planHash}>{plan.hash_rate}</Text>
          <Text style={styles.planPrice}>${plan.price}</Text>
        </View>

        <View style={styles.statsGrid}>
          <View style={styles.statBox}>
            <Ionicons name="calendar" size={28} color="#f59e0b" />
            <Text style={styles.statValue}>{plan.duration_days}</Text>
            <Text style={styles.statLabel}>يوم</Text>
          </View>
          <View style={styles.statBox}>
            <Ionicons name="trending-up" size={28} color="#10b981" />
            <Text style={styles.statValue}>${plan.daily_return}</Text>
            <Text style={styles.statLabel}>يومياً</Text>
          </View>
          <View style={styles.statBox}>
            <Ionicons name="cash" size={28} color="#8b5cf6" />
            <Text style={styles.statValue}>${totalReturn}</Text>
            <Text style={styles.statLabel}>إجمالي</Text>
          </View>
          <View style={styles.statBox}>
            <Ionicons name="stats-chart" size={28} color="#ef4444" />
            <Text style={styles.statValue}>{profitPercentage}%</Text>
            <Text style={styles.statLabel}>ربح</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>الوصف</Text>
          <Text style={styles.description}>{plan.description}</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>مميزات الخطة</Text>
          {plan.features.map((feature: string, index: number) => (
            <View key={index} style={styles.featureItem}>
              <Ionicons name="checkmark-circle" size={20} color="#10b981" />
              <Text style={styles.featureText}>{feature}</Text>
            </View>
          ))}
        </View>

        <View style={styles.profitCard}>
          <Text style={styles.profitTitle}>توقعات الربح</Text>
          <View style={styles.profitRow}>
            <Text style={styles.profitLabel}>الاستثمار</Text>
            <Text style={styles.profitValue}>${plan.price}</Text>
          </View>
          <View style={styles.profitRow}>
            <Text style={styles.profitLabel}>إجمالي العوائد</Text>
            <Text style={styles.profitValue}>${totalReturn}</Text>
          </View>
          <View style={[styles.profitRow, styles.profitHighlight]}>
            <Text style={styles.profitLabelHighlight}>صافي الربح</Text>
            <Text style={styles.profitValueHighlight}>${profit}</Text>
          </View>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.buyButton}
          onPress={() => navigation.navigate('Purchase', { plan })}
        >
          <Text style={styles.buyButtonText}>شراء الآن</Text>
          <Ionicons name="cart" size={20} color="#fff" />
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
  planHeader: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  iconContainer: {
    width: 80,
    height: 80,
    backgroundColor: '#fef3c7',
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  planName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 8,
  },
  planHash: {
    fontSize: 16,
    color: '#6b7280',
    marginBottom: 16,
  },
  planPrice: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#f59e0b',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 20,
  },
  statBox: {
    flex: 1,
    minWidth: '47%',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1f2937',
    marginTop: 8,
  },
  statLabel: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 4,
  },
  section: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 12,
  },
  description: {
    fontSize: 15,
    color: '#4b5563',
    lineHeight: 22,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  featureText: {
    fontSize: 15,
    color: '#4b5563',
    flex: 1,
  },
  profitCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  profitTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 16,
    textAlign: 'center',
  },
  profitRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  profitLabel: {
    fontSize: 15,
    color: '#6b7280',
  },
  profitValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
  },
  profitHighlight: {
    backgroundColor: '#fef3c7',
    marginTop: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderBottomWidth: 0,
  },
  profitLabelHighlight: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#92400e',
  },
  profitValueHighlight: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#f59e0b',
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
  buyButton: {
    backgroundColor: '#f59e0b',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    padding: 16,
    borderRadius: 12,
  },
  buyButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
});