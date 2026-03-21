import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { getOrders } from '../../services/api';

const STATUS_COLOR: Record<string, string> = {
  done: '#a3a3a3',
  rejected: '#f87171',
  cancelled: '#f87171',
};

const STATUS_LABEL: Record<string, string> = {
  done: '완료',
  rejected: '거절',
  cancelled: '취소',
};

export default function MyResolvedOrderListScreen({ navigation }: any) {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadOrders = async () => {
    try {
      const res = await getOrders();
      const all = res.data?.data ?? res.data ?? [];
      const resolved = all.filter((order: any) =>
        ['done', 'rejected', 'cancelled'].includes(order.status)
      );
      setOrders(resolved);
    } catch (e: any) {
      Alert.alert('오류', e.response?.data?.message || '완료/해결 오더를 불러오지 못했습니다.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadOrders();
    }, [])
  );

  const renderItem = ({ item }: { item: any }) => {
    const color = STATUS_COLOR[item.status] ?? '#a3a3a3';
    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => navigation.navigate('MyOrderDetail', { orderId: item.id })}>
        <View style={styles.cardTop}>
          <Text style={styles.orderId}>#{item.id}</Text>
          <View style={[styles.badge, { backgroundColor: `${color}33` }]}>
            <Text style={[styles.badgeText, { color }]}>
              {STATUS_LABEL[item.status] ?? item.status}
            </Text>
          </View>
        </View>
        <Text style={styles.issue} numberOfLines={2}>
          {item.issue || item.order_type}
        </Text>
        <Text style={styles.meta}>{item.location}</Text>
        <Text style={styles.time}>{item.created_at?.slice(0, 16).replace('T', ' ')}</Text>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {loading ? (
        <ActivityIndicator color="#facc15" style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderItem}
          contentContainerStyle={{ padding: 16 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadOrders();
              }}
              tintColor="#facc15"
            />
          }
          ListEmptyComponent={
            <View style={{ alignItems: 'center', marginTop: 80 }}>
              <Text style={{ fontSize: 32, marginBottom: 12 }}>✅</Text>
              <Text style={styles.empty}>완료/해결된 오더가 없습니다.</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f0f0f' },
  card: {
    backgroundColor: '#1a1a1a',
    borderRadius: 16,
    padding: 18,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  orderId: { fontSize: 14, fontWeight: '800', color: '#facc15' },
  badge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 99 },
  badgeText: { fontSize: 12, fontWeight: '700' },
  issue: { fontSize: 16, fontWeight: '800', color: '#fff', marginBottom: 6 },
  meta: { fontSize: 13, color: '#888', marginBottom: 4 },
  time: { fontSize: 12, color: '#555' },
  empty: { color: '#555', fontSize: 15 },
});

