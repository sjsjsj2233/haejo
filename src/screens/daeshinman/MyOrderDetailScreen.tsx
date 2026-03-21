import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { getOrder, updateOrderStatus } from '../../services/api';

const STATUS_COLOR: Record<string, string> = {
  dispatched: '#60a5fa',
  accepted: '#34d399',
  in_progress: '#fb923c',
  done: '#a3a3a3',
  rejected: '#f87171',
  cancelled: '#f87171',
};

const STATUS_LABEL: Record<string, string> = {
  dispatched: '배정됨',
  accepted: '수락됨',
  in_progress: '진행중',
  done: '완료',
  rejected: '거절',
  cancelled: '취소',
};

export default function MyOrderDetailScreen({ route, navigation }: any) {
  const { orderId } = route.params;
  const [order, setOrder] = useState<any>(null);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    loadOrder();
  }, []);

  const loadOrder = async () => {
    try {
      const res = await getOrder(orderId);
      setOrder(res.data?.data ?? res.data);
    } catch (e: any) {
      Alert.alert('오류', e.response?.data?.message || '오더를 불러오지 못했습니다.');
      navigation.goBack();
    }
  };

  const confirmAndUpdateStatus = (nextStatus: 'accepted' | 'rejected' | 'in_progress' | 'done', label: string) => {
    Alert.alert('상태 변경', `"${label}" 처리하시겠습니까?`, [
      { text: '취소', style: 'cancel' },
      {
        text: '확인',
        onPress: async () => {
          setUpdating(true);
          try {
            await updateOrderStatus(orderId, nextStatus);
            await loadOrder();
          } catch (e: any) {
            Alert.alert('오류', e.response?.data?.message || '상태 변경에 실패했습니다.');
          } finally {
            setUpdating(false);
          }
        },
      },
    ]);
  };

  const actionConfig = useMemo(() => {
    if (!order) return null;

    if (order.status === 'dispatched') {
      return {
        primary: { label: '수락', status: 'accepted' as const, color: '#34d399' },
        secondary: { label: '거절', status: 'rejected' as const, color: '#f87171' },
      };
    }

    if (order.status === 'accepted') {
      return {
        primary: { label: '진행중', status: 'in_progress' as const, color: '#fb923c' },
      };
    }

    if (order.status === 'in_progress') {
      return {
        primary: { label: '완료', status: 'done' as const, color: '#a3a3a3' },
      };
    }

    return null;
  }, [order]);

  if (!order) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator color="#facc15" />
      </View>
    );
  }

  const statusColor = STATUS_COLOR[order.status] ?? '#fff';

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 20 }}>
      <View style={styles.headerRow}>
        <Text style={styles.orderId}>오더 #{order.id}</Text>
        <View style={[styles.badge, { backgroundColor: `${statusColor}33` }]}>
          <Text style={[styles.badgeText, { color: statusColor }]}>
            {STATUS_LABEL[order.status] ?? order.status}
          </Text>
        </View>
      </View>

      <View style={styles.section}>
        <Row label="요청 내용" value={order.issue || order.order_type} />
        <Row label="위치" value={order.location} />
        <Row label="고객 연락처" value={order.customer_phone} />
        {order.note ? <Row label="요청사항" value={order.note} /> : null}
        <Row label="접수 시간" value={order.created_at?.slice(0, 16).replace('T', ' ')} />
      </View>

      {actionConfig?.primary ? (
        <TouchableOpacity
          style={[styles.actionBtn, { backgroundColor: actionConfig.primary.color }]}
          onPress={() => confirmAndUpdateStatus(actionConfig.primary.status, actionConfig.primary.label)}
          disabled={updating}>
          {updating ? (
            <ActivityIndicator color="#0f0f0f" />
          ) : (
            <Text style={styles.actionBtnText}>{actionConfig.primary.label}</Text>
          )}
        </TouchableOpacity>
      ) : null}

      {actionConfig?.secondary ? (
        <TouchableOpacity
          style={styles.rejectBtn}
          onPress={() => confirmAndUpdateStatus(actionConfig.secondary.status, actionConfig.secondary.label)}
          disabled={updating}>
          <Text style={styles.rejectBtnText}>{actionConfig.secondary.label}</Text>
        </TouchableOpacity>
      ) : null}

      {order.status === 'done' ? (
        <View style={styles.doneBox}>
          <Text style={styles.doneText}>완료 처리된 오더입니다.</Text>
        </View>
      ) : null}
    </ScrollView>
  );
}

function Row({ label, value }: { label: string; value?: string }) {
  if (!value) return null;
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f0f0f' },
  center: { justifyContent: 'center', alignItems: 'center' },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  orderId: { fontSize: 22, fontWeight: '900', color: '#facc15' },
  badge: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 99 },
  badgeText: { fontSize: 13, fontWeight: '700' },
  section: {
    backgroundColor: '#1a1a1a',
    borderRadius: 16,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  rowLabel: { fontSize: 13, color: '#888', flex: 1 },
  rowValue: { fontSize: 14, color: '#fff', fontWeight: '600', flex: 2, textAlign: 'right' },
  actionBtn: { borderRadius: 14, padding: 18, alignItems: 'center', marginBottom: 12 },
  actionBtnText: { fontSize: 17, fontWeight: '900', color: '#0f0f0f' },
  rejectBtn: {
    backgroundColor: '#3f1a1a',
    borderRadius: 14,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#f87171',
  },
  rejectBtnText: { color: '#f87171', fontWeight: '700', fontSize: 15 },
  doneBox: {
    backgroundColor: '#1a3a1a',
    borderRadius: 14,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#34d399',
  },
  doneText: { color: '#34d399', fontWeight: '800', fontSize: 16 },
});
