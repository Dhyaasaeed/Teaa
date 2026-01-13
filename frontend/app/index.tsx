import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { View, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AuthProvider, useAuth } from './context/AuthContext';

// Screens
import LoginScreen from './screens/LoginScreen';
import RegisterScreen from './screens/RegisterScreen';
import HomeScreen from './screens/HomeScreen';
import PlansScreen from './screens/PlansScreen';
import WalletScreen from './screens/WalletScreen';
import ProfileScreen from './screens/ProfileScreen';
import PlanDetailsScreen from './screens/PlanDetailsScreen';
import PurchaseScreen from './screens/PurchaseScreen';
import WithdrawalScreen from './screens/WithdrawalScreen';
import AdminDashboardScreen from './screens/AdminDashboardScreen';
import AdminPurchasesScreen from './screens/AdminPurchasesScreen';
import AdminWithdrawalsScreen from './screens/AdminWithdrawalsScreen';
import AdminEarningsScreen from './screens/AdminEarningsScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function UserTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: any;

          if (route.name === 'الرئيسية') {
            iconName = focused ? 'home' : 'home-outline';
          } else if (route.name === 'الخطط') {
            iconName = focused ? 'grid' : 'grid-outline';
          } else if (route.name === 'المحفظة') {
            iconName = focused ? 'wallet' : 'wallet-outline';
          } else if (route.name === 'الملف الشخصي') {
            iconName = focused ? 'person' : 'person-outline';
          }

          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#f59e0b',
        tabBarInactiveTintColor: 'gray',
        headerShown: false,
      })}
    >
      <Tab.Screen name="الرئيسية" component={HomeScreen} />
      <Tab.Screen name="الخطط" component={PlansScreen} />
      <Tab.Screen name="المحفظة" component={WalletScreen} />
      <Tab.Screen name="الملف الشخصي" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

function AdminTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: any;

          if (route.name === 'لوحة التحكم') {
            iconName = focused ? 'grid' : 'grid-outline';
          } else if (route.name === 'الطلبات') {
            iconName = focused ? 'cart' : 'cart-outline';
          } else if (route.name === 'السحوبات') {
            iconName = focused ? 'cash' : 'cash-outline';
          } else if (route.name === 'الأرباح') {
            iconName = focused ? 'trending-up' : 'trending-up-outline';
          }

          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#f59e0b',
        tabBarInactiveTintColor: 'gray',
        headerShown: false,
      })}
    >
      <Tab.Screen name="لوحة التحكم" component={AdminDashboardScreen} />
      <Tab.Screen name="الطلبات" component={AdminPurchasesScreen} />
      <Tab.Screen name="السحوبات" component={AdminWithdrawalsScreen} />
      <Tab.Screen name="الأرباح" component={AdminEarningsScreen} />
    </Tab.Navigator>
  );
}

function AppNavigator() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#f59e0b" />
      </View>
    );
  }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {!user ? (
        <>
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Register" component={RegisterScreen} />
        </>
      ) : user.role === 'admin' ? (
        <>
          <Stack.Screen name="AdminHome" component={AdminTabs} />
        </>
      ) : (
        <>
          <Stack.Screen name="UserHome" component={UserTabs} />
          <Stack.Screen name="PlanDetails" component={PlanDetailsScreen} />
          <Stack.Screen name="Purchase" component={PurchaseScreen} />
          <Stack.Screen name="Withdrawal" component={WithdrawalScreen} />
        </>
      )}
    </Stack.Navigator>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <NavigationContainer independent={true}>
        <AppNavigator />
      </NavigationContainer>
    </AuthProvider>
  );
}