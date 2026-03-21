import React, { useCallback, useState } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet,
  RefreshControl, ActivityIndicator, Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { getOrders } from '../../services/api';

const STATUS_TABS = [
  { key: '', label: '전체' },
  { key: 'pending', label: '대기중' },
  { key: 'dispatched', label: '발송됨' },
  { key: 'accepted', label: '수락됨' },
  { key: 'in_progress', label: '진행중' },
  { key: 'done', label: '완료' },
];

const STATUS_COLOR: Record<string, string> = {
  pending: '#facc15',
  dispatched: '#60a5fa',
  accepted: '#34d399',
  in_progress: '#fb923c',
  done: '#a3a3a3',
  cancelled: '#f87171',
};

const STATUS_LABEL: Record<string, string> = {
  pending: '대기중',
  dispatched: '발송됨',
  accepted: '수락됨',
  in_progress: '진행중',
  done: '완료',
  cancelled: '취소',
};

export default function AdminOrderListScreen({ navigation }: any) {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState('');

  const fetch = useCallback(async (status = activeTab) => {
    try {
      const res = await getOrders(status || undefined);
      setOrders(res.data.data ?? res.data);
    } catch {
      Alert.alert('오류', '오더 목록을 불러올 수 없습니다.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [activeTab]);

  useFocusEffect(useCallback(() => {
    setLoading(true);
    fetch(activeTab);
  }, [activeTab]));

  const onRefresh = () => {
    setRefreshing(true);
    fetch(activeTab);
  };

  const renderItem = ({ item }: { item: any }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => navigation.navigate('AdminOrderDetail', { orderId: item.id })}>
      <View style={styles.cardTop}>
        <Text style={styles.orderId}>#{item.id}</Text>
        <View style={[styles.badge, { backgroundColor: STATUS_COLOR[item.status] + '33' }]}>
          <Text style={[styles.badgeText, { color: STATUS_COLOR[item.status] }]}>
            {STATUS_LABEL[item.status] ?? item.status}
          </Text>
        </View>
      </View>
      <Text style={styles.issue} numberOfLines={2}>{item.issue || item.order_type}</Text>
      <Text style={styles.meta}>{item.location}</Text>
      {item.assignee && (
        <Text style={styles.assignee}>→ {item.assignee.name}</Text>
      )}
      <Text style={styles.time}>{item.created_at?.slice(0, 16).replace('T', ' ')}</Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      {/* 상태 탭 */}
      <FlatList
        data={STATUS_TABS}
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.tabs}
        renderItem={({ item: tab }) => (
          <TouchableOpacity
            style={[styles.tab, activeTab === tab.key && styles.tabActive]}
            onPress={() => setActiveTab(tab.key)}>
            <Text style={[styles.tabText, activeTab === tab.key && styles.tabTextActive]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        )}
        keyExtractor={(t) => t.key}
      />

      {loading ? (
        <ActivityIndicator color="#facc15" style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderItem}
          contentContainerStyle={{ padding: 16, paddingTop: 8 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#facc15" />}
          ListEmptyComponent={
            <Text style={styles.empty}>오더가 없습니다</Text>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f0f0f' },
  tabs: { paddingHorizontal: 12, paddingVertical: 10, flexGrow: 0 },
  tab: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 99,
    backgroundColor: '#1a1a1a', marginRight: 8,
  },
  tabActive: { backgroundColor: '#facc15' },
  tabText: { color: '#888', fontSize: 13, fontWeight: '700' },
  tabTextActive: { color: '#0f0f0f' },
  card: {
    backgroundColor: '#1a1a1a', borderRadius: 16, padding: 18,
    marginBottom: 12, borderWidth: 1, borderColor: '#2a2a2a',
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  orderId: { fontSize: 14, fontWeight: '800', color: '#facc15' },
  badge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 99 },
  badgeText: { fontSize: 12, fontWeight: '700' },
  issue: { fontSize: 16, fontWeight: '800', color: '#fff', marginBottom: 6 },
  meta: { fontSize: 13, color: '#888', marginBottom: 4 },
  assignee: { fontSize: 13, color: '#60a5fa', marginBottom: 4 },
  time: { fontSize: 12, color: '#555' },
  empty: { textAlign: 'center', color: '#555', marginTop: 60, fontSize: 15 },
});
