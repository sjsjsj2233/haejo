import React, { useCallback, useState } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet,
  RefreshControl, ActivityIndicator, Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { getOrders } from '../../services/api';
import { useAuth } from '../../navigation/AppNavigator';

const STATUS_COLOR: Record<string, string> = {
  dispatched: '#60a5fa',
  accepted: '#34d399',
  in_progress: '#fb923c',
  done: '#a3a3a3',
  cancelled: '#f87171',
};
const STATUS_LABEL: Record<string, string> = {
  dispatched: '확인 필요',
  accepted: '수락됨',
  in_progress: '진행중',
  done: '완료',
  cancelled: '취소',
};

export default function MyOrderListScreen({ navigation }: any) {
  const { user, signOut } = useAuth();
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(useCallback(() => {
    loadOrders();
  }, []));

  const loadOrders = async () => {
    try {
      const res = await getOrders();
      const active = (res.data.data ?? res.data).filter(
        (o: any) => !['done', 'cancelled', 'rejected'].includes(o.status)
      );
      setOrders(active);
    } catch {
      Alert.alert('오류', '오더를 불러올 수 없습니다.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleLogout = async () => {
    await signOut();
  };

  const renderItem = ({ item }: { item: any }) => (
    <TouchableOpacity
      style={[styles.card, item.status === 'dispatched' && styles.cardNew]}
      onPress={() => navigation.navigate('MyOrderDetail', { orderId: item.id })}>
      {item.status === 'dispatched' && (
        <View style={styles.newBadge}><Text style={styles.newBadgeText}>새 오더!</Text></View>
      )}
      <View style={styles.cardTop}>
        <Text style={styles.orderId}>#{item.id}</Text>
        <View style={[styles.badge, { backgroundColor: (STATUS_COLOR[item.status] ?? '#fff') + '33' }]}>
          <Text style={[styles.badgeText, { color: STATUS_COLOR[item.status] ?? '#fff' }]}>
            {STATUS_LABEL[item.status] ?? item.status}
          </Text>
        </View>
      </View>
      <Text style={styles.issue} numberOfLines={2}>{item.issue || item.order_type}</Text>
      <Text style={styles.meta}>{item.location}</Text>
      <Text style={styles.time}>{item.created_at?.slice(0, 16).replace('T', ' ')}</Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      {user && (
        <View style={styles.userBar}>
          <Text style={styles.userName}>{user.name}님</Text>
          <TouchableOpacity onPress={handleLogout}>
            <Text style={styles.logoutText}>로그아웃</Text>
          </TouchableOpacity>
        </View>
      )}

      {loading ? (
        <ActivityIndicator color="#facc15" style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderItem}
          contentContainerStyle={{ padding: 16 }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadOrders(); }} tintColor="#facc15" />
          }
          ListEmptyComponent={
            <View style={{ alignItems: 'center', marginTop: 80 }}>
              <Text style={{ fontSize: 32, marginBottom: 12 }}>📭</Text>
              <Text style={styles.empty}>배정된 오더가 없습니다</Text>
              <Text style={{ color: '#555', fontSize: 13, marginTop: 6 }}>당겨서 새로고침</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f0f0f' },
  userBar: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    padding: 16, paddingBottom: 8,
  },
  userName: { fontSize: 15, fontWeight: '800', color: '#fff' },
  logoutText: { fontSize: 13, color: '#666' },
  card: {
    backgroundColor: '#1a1a1a', borderRadius: 16, padding: 18,
    marginBottom: 12, borderWidth: 1, borderColor: '#2a2a2a',
  },
  cardNew: { borderColor: '#facc15' },
  newBadge: {
    alignSelf: 'flex-start', backgroundColor: '#facc15', borderRadius: 99,
    paddingHorizontal: 10, paddingVertical: 3, marginBottom: 8,
  },
  newBadgeText: { fontSize: 11, fontWeight: '900', color: '#0f0f0f' },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  orderId: { fontSize: 14, fontWeight: '800', color: '#facc15' },
  badge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 99 },
  badgeText: { fontSize: 12, fontWeight: '700' },
  issue: { fontSize: 16, fontWeight: '800', color: '#fff', marginBottom: 6 },
  meta: { fontSize: 13, color: '#888', marginBottom: 4 },
  time: { fontSize: 12, color: '#555' },
  empty: { color: '#555', fontSize: 15 },
});
