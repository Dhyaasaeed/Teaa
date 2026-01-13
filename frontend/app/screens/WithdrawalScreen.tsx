import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { useAuth, API_URL } from '../context/AuthContext';
import { Ionicons } from '@expo/vector-icons';

export default function WithdrawalScreen({ navigation }: any) {
  const { token } = useAuth();
  const [balance, setBalance] = useState(0);
  const [amount, setAmount] = useState('');
  const [walletAddress, setWalletAddress] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadBalance();
  }, []);

  const loadBalance = async () => {
    try {
      const response = await fetch(`${API_URL}/api/dashboard/stats`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      setBalance(data.balance || 0);
    } catch (error) {
      console.error('Error loading balance:', error);
    }
  };

  const handleWithdrawal = async () => {
    const withdrawAmount = parseFloat(amount);

    if (!amount || isNaN(withdrawAmount)) {
      Alert.alert('خطأ', 'الرجاء إدخال مبلغ صحيح');
      return;
    }

    if (withdrawAmount < 10) {
      Alert.alert('خطأ', 'الحد الأدنى للسحب هو 10 USDT');
      return;
    }

    if (withdrawAmount > balance) {
      Alert.alert('خطأ', 'الرصيد غير كافي');
      return;
    }

    if (!walletAddress || walletAddress.length < 20) {
      Alert.alert('خطأ', 'الرجاء إدخال عنوان محفظة صحيح');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/api/withdrawals`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          amount: withdrawAmount,
          wallet_address: walletAddress,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        Alert.alert('نجاح', data.message, [
          { text: 'حسناً', onPress: () => navigation.goBack() },
        ]);
      } else {
        Alert.alert('خطأ', data.detail || 'فشل إرسال طلب السحب');
      }
    } catch (error) {
      Alert.alert('خطأ', 'حدث خطأ أثناء إرسال الطلب');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#1f2937" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>سحب الأرباح</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.balanceCard}>
          <Ionicons name="wallet" size={40} color="#f59e0b" />
          <Text style={styles.balanceLabel}>الرصيد المتاح</Text>
          <Text style={styles.balanceAmount}>${balance.toFixed(2)}</Text>
        </View>

        <View style={styles.form}>
          <Text style={styles.label}>المبلغ المراد سحبه (USDT)</Text>
          <View style={styles.inputContainer}>
            <Ionicons name="cash-outline" size={20} color="#6b7280" style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="10.00"
              value={amount}
              onChangeText={setAmount}
              keyboardType="decimal-pad"
              placeholderTextColor="#9ca3af"
            />
            <TouchableOpacity
              style={styles.maxButton}
              onPress={() => setAmount(balance.toFixed(2))}
            >
              <Text style={styles.maxButtonText}>الكل</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.hint}>الحد الأدنى: $10.00</Text>

          <Text style={styles.label}>عنوان محفظة USDT (TRC20)</Text>
          <View style={styles.inputContainer}>
            <Ionicons name="card-outline" size={20} color="#6b7280" style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="TXa1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6"
              value={walletAddress}
              onChangeText={setWalletAddress}
              autoCapitalize="none"
              placeholderTextColor="#9ca3af"
            />
          </View>
          <Text style={styles.hint}>تأكد من عنوان المحفظة قبل الإرسال</Text>
        </View>

        <View style={styles.infoCard}>
          <Ionicons name="information-circle" size={24} color="#3b82f6" />
          <View style={styles.infoText}>
            <Text style={styles.infoTitle}>ملاحظات مهمة</Text>
            <Text style={styles.infoItem}>• سيتم معالجة الطلب خلال 24 ساعة</Text>
            <Text style={styles.infoItem}>• يجب أن يكون عنوان المحفظة TRC20</Text>
            <Text style={styles.infoItem}>• الحد الأدنى للسحب 10 USDT</Text>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.submitButton, loading && styles.submitButtonDisabled]}
          onPress={handleWithdrawal}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Text style={styles.submitButtonText}>إرسال طلب السحب</Text>
              <Ionicons name="arrow-up-circle" size={20} color="#fff" />
            </>
          )}
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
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
  },
  balanceCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 32,
    alignItems: 'center',
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  balanceLabel: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 12,
  },
  balanceAmount: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#f59e0b',
    marginTop: 8,
  },
  form: {
    marginBottom: 20,
  },
  label: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 8,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    marginBottom: 8,
  },
  inputIcon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    height: 50,
    fontSize: 16,
    color: '#1f2937',
  },
  maxButton: {
    backgroundColor: '#f59e0b',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  maxButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  hint: {
    fontSize: 12,
    color: '#6b7280',
    marginBottom: 20,
  },
  infoCard: {
    flexDirection: 'row',
    backgroundColor: '#eff6ff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#bfdbfe',
  },
  infoText: {
    flex: 1,
    marginLeft: 12,
  },
  infoTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#1e40af',
    marginBottom: 8,
  },
  infoItem: {
    fontSize: 13,
    color: '#1e40af',
    marginBottom: 4,
    lineHeight: 20,
  },
  submitButton: {
    backgroundColor: '#10b981',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    padding: 16,
    borderRadius: 12,
  },
  submitButtonDisabled: {
    opacity: 0.5,
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
});