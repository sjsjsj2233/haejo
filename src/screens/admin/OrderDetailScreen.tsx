import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Modal, FlatList, Alert, ActivityIndicator,
} from 'react-native';
import { getOrder, getDaeshinman, dispatchOrder } from '../../services/api';

const STATUS_COLOR: Record<string, string> = {
  pending: '#facc15', dispatched: '#60a5fa', accepted: '#34d399',
  in_progress: '#fb923c', done: '#a3a3a3', cancelled: '#f87171',
};
const STATUS_LABEL: Record<string, string> = {
  pending: '대기중', dispatched: '발송됨', accepted: '수락됨',
  in_progress: '진행중', done: '완료', cancelled: '취소',
};

export default function AdminOrderDetailScreen({ route, navigation }: any) {
  const { orderId } = route.params;
  const [order, setOrder] = useState<any>(null);
  const [daeshinmen, setDaeshinmen] = useState<any[]>([]);
  const [showDispatch, setShowDispatch] = useState(false);
  const [dispatching, setDispatching] = useState(false);

  useEffect(() => {
    loadOrder();
    getDaeshinman().then((r) => setDaeshinmen(r.data));
  }, []);

  const loadOrder = async () => {
    const res = await getOrder(orderId);
    setOrder(res.data);
  };

  const handleDispatch = async (daeshinmanId: number, name: string) => {
    Alert.alert('오더 발송', `${name}에게 오더를 배정하시겠습니까?`, [
      { text: '취소', style: 'cancel' },
      {
        text: '발송',
        onPress: async () => {
          setDispatching(true);
          setShowDispatch(false);
          try {
            await dispatchOrder(orderId, daeshinmanId);
            await loadOrder();
            Alert.alert('완료', `${name}에게 오더가 배정되었습니다.`);
          } catch (e: any) {
            Alert.alert('오류', e.response?.data?.message || '배정 실패');
          } finally {
            setDispatching(false);
          }
        },
      },
    ]);
  };

  if (!order) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator color="#facc15" />
      </View>
    );
  }

  const statusColor = STATUS_COLOR[order.status] ?? '#fff';

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 20 }}>
      {/* 헤더 */}
      <View style={styles.headerRow}>
        <Text style={styles.orderId}>오더 #{order.id}</Text>
        <View style={[styles.badge, { backgroundColor: statusColor + '33' }]}>
          <Text style={[styles.badgeText, { color: statusColor }]}>
            {STATUS_LABEL[order.status] ?? order.status}
          </Text>
        </View>
      </View>

      {/* 내용 */}
      <View style={styles.section}>
        <Row label="종류" value={order.order_type} />
        <Row label="요청 내용" value={order.issue} />
        <Row label="위치" value={order.location} />
        <Row label="고객명" value={order.customer_name} />
        <Row label="고객 연락처" value={order.customer_phone} />
        {order.note ? <Row label="요청사항" value={order.note} /> : null}
        <Row label="접수 시각" value={order.created_at?.slice(0, 16).replace('T', ' ')} />
      </View>

      {/* 배정 정보 */}
      {order.assignee && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>배정된 대신맨</Text>
          <Row label="이름" value={order.assignee.name} />
          <Row label="연락처" value={order.assignee.phone} />
          {order.dispatched_at && <Row label="발송 시각" value={order.dispatched_at?.slice(0, 16).replace('T', ' ')} />}
          {order.accepted_at && <Row label="수락 시각" value={order.accepted_at?.slice(0, 16).replace('T', ' ')} />}
          {order.completed_at && <Row label="완료 시각" value={order.completed_at?.slice(0, 16).replace('T', ' ')} />}
        </View>
      )}

      {/* 배정 버튼 */}
      {['pending', 'dispatched'].includes(order.status) && (
        <TouchableOpacity
          style={styles.dispatchBtn}
          onPress={() => setShowDispatch(true)}
          disabled={dispatching}>
          {dispatching ? (
            <ActivityIndicator color="#0f0f0f" />
          ) : (
            <Text style={styles.dispatchBtnText}>
              {order.assignee ? '대신맨 변경' : '대신맨에게 발송'}
            </Text>
          )}
        </TouchableOpacity>
      )}

      {/* 대신맨 선택 모달 */}
      <Modal visible={showDispatch} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>대신맨 선택</Text>
            <FlatList
              data={daeshinmen.filter((d) => d.is_active)}
              keyExtractor={(d) => String(d.id)}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.dmItem}
                  onPress={() => handleDispatch(item.id, item.name)}>
                  <Text style={styles.dmName}>{item.name}</Text>
                  <Text style={styles.dmPhone}>{item.phone}</Text>
                </TouchableOpacity>
              )}
            />
            <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowDispatch(false)}>
              <Text style={styles.cancelBtnText}>취소</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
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
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  orderId: { fontSize: 22, fontWeight: '900', color: '#facc15' },
  badge: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 99 },
  badgeText: { fontSize: 13, fontWeight: '700' },
  section: {
    backgroundColor: '#1a1a1a', borderRadius: 16, padding: 18,
    marginBottom: 16, borderWidth: 1, borderColor: '#2a2a2a',
  },
  sectionTitle: { fontSize: 14, fontWeight: '800', color: '#facc15', marginBottom: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  rowLabel: { fontSize: 13, color: '#888', flex: 1 },
  rowValue: { fontSize: 14, color: '#fff', fontWeight: '600', flex: 2, textAlign: 'right' },
  dispatchBtn: {
    backgroundColor: '#facc15', borderRadius: 14, padding: 18,
    alignItems: 'center', marginTop: 8,
  },
  dispatchBtnText: { fontSize: 17, fontWeight: '900', color: '#0f0f0f' },
  modalOverlay: { flex: 1, backgroundColor: '#000a', justifyContent: 'flex-end' },
  modalBox: {
    backgroundColor: '#1a1a1a', borderTopLeftRadius: 24, borderTopRightRadius: 24,
    padding: 24, maxHeight: '70%',
  },
  modalTitle: { fontSize: 18, fontWeight: '900', color: '#fff', marginBottom: 20 },
  dmItem: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: '#2a2a2a',
  },
  dmName: { fontSize: 16, fontWeight: '800', color: '#fff' },
  dmPhone: { fontSize: 14, color: '#888' },
  cancelBtn: { backgroundColor: '#2a2a2a', borderRadius: 12, padding: 16, alignItems: 'center', marginTop: 16 },
  cancelBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});
