import React, { createContext, useContext, useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Text, ActivityIndicator, View, Linking } from 'react-native';

import LoginScreen from '../screens/LoginScreen';
import PhoneInputScreen from '../screens/PhoneInputScreen';
import AdminOrderListScreen from '../screens/admin/OrderListScreen';
import AdminOrderDetailScreen from '../screens/admin/OrderDetailScreen';
import AdminDaeshinmanScreen from '../screens/admin/DaeshinmanScreen';
import MyOrderListScreen from '../screens/daeshinman/MyOrderListScreen';
import MyOrderDetailScreen from '../screens/daeshinman/MyOrderDetailScreen';
import MyProfileScreen from '../screens/daeshinman/MyProfileScreen';
import MyResolvedOrderListScreen from '../screens/daeshinman/MyResolvedOrderListScreen';
import { getMe } from '../services/api';
import { syncFcmTokenToServer, watchFcmTokenRefresh } from '../services/fcm';
import { parseAuthCallbackUrl } from '../utils/authCallback';

type AuthUser = {
  id: number;
  name: string;
  email?: string | null;
  phone?: string | null;
  role: string;
  provider?: string;
  auth_provider?: string;
  needs_phone_input?: boolean;
};

type AuthCtx = {
  user: AuthUser | null;
  signIn: (user: AuthUser, token: string) => Promise<void>;
  updateUser: (patch: Partial<AuthUser>) => Promise<void>;
  signOut: () => Promise<void>;
};

export const AuthContext = createContext<AuthCtx>({
  user: null,
  signIn: async () => {},
  updateUser: async () => {},
  signOut: async () => {},
});

export const useAuth = () => useContext(AuthContext);

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const darkHeader = {
  headerStyle: { backgroundColor: '#0f0f0f' },
  headerTintColor: '#fff' as const,
  headerTitleStyle: { fontWeight: '800' as const },
};

function AdminTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        tabBarStyle: { backgroundColor: '#0f0f0f', borderTopColor: '#222' },
        tabBarActiveTintColor: '#facc15',
        tabBarInactiveTintColor: '#666',
        ...darkHeader,
      }}>
      <Tab.Screen
        name="AdminOrders"
        component={AdminOrderListScreen}
        options={{
          title: '오더 관리',
          tabBarLabel: '오더',
          tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 20 }}>📥</Text>,
        }}
      />
      <Tab.Screen
        name="AdminDaeshinman"
        component={AdminDaeshinmanScreen}
        options={{
          title: '대신맨 관리',
          tabBarLabel: '대신맨',
          tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 20 }}>👥</Text>,
        }}
      />
    </Tab.Navigator>
  );
}

function DaeshinmanTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        tabBarStyle: { backgroundColor: '#0f0f0f', borderTopColor: '#222' },
        tabBarActiveTintColor: '#facc15',
        tabBarInactiveTintColor: '#666',
        ...darkHeader,
      }}>
      <Tab.Screen
        name="MyOrders"
        component={MyOrderListScreen}
        options={{
          title: '내 오더',
          tabBarLabel: '내오더',
          tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 20 }}>📦</Text>,
        }}
      />
      <Tab.Screen
        name="MyResolvedOrders"
        component={MyResolvedOrderListScreen}
        options={{
          title: '완료/해결',
          tabBarLabel: '완료목록',
          tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 20 }}>✅</Text>,
        }}
      />
      <Tab.Screen
        name="MyProfile"
        component={MyProfileScreen}
        options={{
          title: '내 정보',
          tabBarLabel: '내정보',
          tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 20 }}>👤</Text>,
        }}
      />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<AuthUser | null>(null);

  const signIn = async (newUser: AuthUser, token: string) => {
    await AsyncStorage.setItem('token', token);
    await AsyncStorage.setItem('user', JSON.stringify(newUser));
    setUser(newUser);
  };

  const updateUser = async (patch: Partial<AuthUser>) => {
    if (!user) return;
    const next = { ...user, ...patch };
    await AsyncStorage.setItem('user', JSON.stringify(next));
    setUser(next);
  };

  const signOut = async () => {
    await AsyncStorage.multiRemove(['token', 'user']);
    setUser(null);
  };

  const handleAuthUrl = async (incomingUrl: string) => {
    console.log('[AUTH_LINK] handleAuthUrl called with:', incomingUrl);
    const parsed = parseAuthCallbackUrl(incomingUrl);
    const token = parsed.token;
    console.log('[AUTH_LINK] parsed token exists:', !!token);
    console.log('[AUTH_LINK] parsed user exists:', !!parsed.user);

    if (!token) {
      console.log('[AUTH_LINK] token missing, skipping signIn');
      return;
    }

    let nextUser: AuthUser | null = (parsed.user as AuthUser | null) ?? null;

    try {
      if (!nextUser) {
        console.log('[AUTH_LINK] user missing in URL, calling /auth/me');
        await AsyncStorage.setItem('token', token);
        const meRes = await getMe();
        nextUser = (meRes.data?.data ?? meRes.data) as AuthUser;
      }

      await signIn(nextUser, token);
      console.log('[AUTH_LINK] signIn completed');
    } catch (error: any) {
      console.log('[AUTH_LINK] signIn failed:', error?.message ?? error);
    }
  };

  useEffect(() => {
    let mounted = true;

    const init = async () => {
      try {
        const val = await AsyncStorage.getItem('user');
        if (mounted && val) setUser(JSON.parse(val));
      } finally {
        if (mounted) setLoading(false);
      }

      const initialUrl = await Linking.getInitialURL();
      console.log('[AUTH_LINK] getInitialURL result:', initialUrl);
      if (initialUrl) handleAuthUrl(initialUrl);
    };

    init();

    const sub = Linking.addEventListener('url', ({ url }) => {
      console.log('[AUTH_LINK] Linking listener fired with URL:', url);
      handleAuthUrl(url);
    });

    return () => {
      mounted = false;
      sub.remove();
    };
  }, []);

  useEffect(() => {
    if (!user || user.role === 'admin') return;

    syncFcmTokenToServer().catch((error: any) => {
      console.log('[FCM] initial token sync failed:', error?.message ?? error);
    });

    const unsubscribe = watchFcmTokenRefresh();
    return unsubscribe;
  }, [user?.id, user?.role]);

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0f0f0f' }}>
        <ActivityIndicator color="#facc15" size="large" />
      </View>
    );
  }

  return (
    <AuthContext.Provider value={{ user, signIn, updateUser, signOut }}>
      <NavigationContainer>
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          {!user ? (
            <Stack.Screen name="Login" component={LoginScreen} />
          ) : user.needs_phone_input ? (
            <Stack.Screen
              name="PhoneInput"
              component={PhoneInputScreen}
              options={{ headerShown: true, title: '휴대폰 번호', ...darkHeader }}
            />
          ) : user.role === 'admin' ? (
            <>
              <Stack.Screen name="AdminMain" component={AdminTabs} />
              <Stack.Screen
                name="AdminOrderDetail"
                component={AdminOrderDetailScreen}
                options={{ headerShown: true, title: '오더 상세', ...darkHeader }}
              />
            </>
          ) : (
            <>
              <Stack.Screen name="DaeshinmanMain" component={DaeshinmanTabs} />
              <Stack.Screen
                name="MyOrderDetail"
                component={MyOrderDetailScreen}
                options={{ headerShown: true, title: '오더 상세', ...darkHeader }}
              />
            </>
          )}
        </Stack.Navigator>
      </NavigationContainer>
    </AuthContext.Provider>
  );
}
