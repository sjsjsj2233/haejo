import React, { useCallback, useState } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet,
  Modal, TextInput, Alert, ActivityIndicator, RefreshControl,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { getDaeshinman, addDaeshinman, deleteDaeshinman } from '../../services/api';
import { useAuth } from '../../navigation/AppNavigator';

export default function AdminDaeshinmanScreen({ navigation }: any) {
  const { signOut } = useAuth();
  const [list, setList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [adding, setAdding] = useState(false);

  const fetch = async () => {
    try {
      const res = await getDaeshinman();
      setList(res.data);
    } catch {
      Alert.alert('오류', '목록을 불러올 수 없습니다.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(useCallback(() => { fetch(); }, []));

  const handleAdd = async () => {
    if (!name || !phone || !password) {
      Alert.alert('입력 오류', '이름, 연락처, 임시 비밀번호를 입력해주세요.');
      return;
    }
    setAdding(true);
    try {
      await addDaeshinman(name, phone, password);
      setShowAdd(false);
      setName(''); setPhone(''); setPassword('');
      fetch();
    } catch (e: any) {
      Alert.alert('오류', e.response?.data?.message || '추가 실패');
    } finally {
      setAdding(false);
    }
  };

  const handleDelete = (id: number, n: string) => {
    Alert.alert('비활성화', `${n}을 비활성화하시겠습니까?`, [
      { text: '취소', style: 'cancel' },
      {
        text: '비활성화',
        style: 'destructive',
        onPress: async () => {
          await deleteDaeshinman(id);
          fetch();
        },
      },
    ]);
  };

  const handleLogout = async () => {
    await signOut();
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.addBtn} onPress={() => setShowAdd(true)}>
        <Text style={styles.addBtnText}>+ 대신맨 추가</Text>
      </TouchableOpacity>

      {loading ? (
        <ActivityIndicator color="#facc15" style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={list}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ padding: 16, paddingTop: 8 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetch(); }} tintColor="#facc15" />}
          renderItem={({ item }) => (
            <View style={[styles.card, !item.is_active && styles.cardInactive]}>
              <View>
                <Text style={styles.name}>{item.name}</Text>
                <Text style={styles.phone}>{item.phone}</Text>
                {!item.is_active && <Text style={styles.inactive}>비활성</Text>}
              </View>
              {item.is_active && (
                <TouchableOpacity style={styles.delBtn} onPress={() => handleDelete(item.id, item.name)}>
                  <Text style={styles.delBtnText}>비활성화</Text>
                </TouchableOpacity>
              )}
            </View>
          )}
          ListEmptyComponent={<Text style={styles.empty}>등록된 대신맨이 없습니다</Text>}
          ListFooterComponent={
            <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
              <Text style={styles.logoutText}>로그아웃</Text>
            </TouchableOpacity>
          }
        />
      )}

      {/* 추가 모달 */}
      <Modal visible={showAdd} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>대신맨 추가</Text>
            <TextInput style={styles.input} placeholder="이름" placeholderTextColor="#555" value={name} onChangeText={setName} />
            <TextInput style={styles.input} placeholder="전화번호" placeholderTextColor="#555" keyboardType="phone-pad" value={phone} onChangeText={setPhone} />
            <TextInput style={styles.input} placeholder="임시 비밀번호" placeholderTextColor="#555" secureTextEntry value={password} onChangeText={setPassword} />
            <TouchableOpacity style={styles.confirmBtn} onPress={handleAdd} disabled={adding}>
              {adding ? <ActivityIndicator color="#0f0f0f" /> : <Text style={styles.confirmBtnText}>추가</Text>}
            </TouchableOpacity>
            <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowAdd(false)}>
              <Text style={styles.cancelBtnText}>취소</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f0f0f' },
  addBtn: {
    margin: 16, marginBottom: 8, backgroundColor: '#facc15',
    borderRadius: 12, padding: 16, alignItems: 'center',
  },
  addBtnText: { fontSize: 16, fontWeight: '900', color: '#0f0f0f' },
  card: {
    backgroundColor: '#1a1a1a', borderRadius: 16, padding: 18,
    marginBottom: 12, flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', borderWidth: 1, borderColor: '#2a2a2a',
  },
  cardInactive: { opacity: 0.4 },
  name: { fontSize: 16, fontWeight: '800', color: '#fff', marginBottom: 4 },
  phone: { fontSize: 14, color: '#888' },
  inactive: { fontSize: 12, color: '#f87171', marginTop: 4 },
  delBtn: { backgroundColor: '#3f1a1a', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8 },
  delBtnText: { color: '#f87171', fontWeight: '700', fontSize: 13 },
  empty: { textAlign: 'center', color: '#555', marginTop: 60, fontSize: 15 },
  logoutBtn: {
    margin: 16, marginTop: 24, backgroundColor: '#1a1a1a',
    borderRadius: 12, padding: 16, alignItems: 'center',
  },
  logoutText: { color: '#888', fontWeight: '700', fontSize: 15 },
  modalOverlay: { flex: 1, backgroundColor: '#000a', justifyContent: 'flex-end' },
  modalBox: {
    backgroundColor: '#1a1a1a', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24,
  },
  modalTitle: { fontSize: 18, fontWeight: '900', color: '#fff', marginBottom: 20 },
  input: {
    backgroundColor: '#0f0f0f', borderWidth: 1.5, borderColor: '#2a2a2a',
    borderRadius: 12, padding: 16, fontSize: 15, color: '#fff', marginBottom: 12,
  },
  confirmBtn: { backgroundColor: '#facc15', borderRadius: 12, padding: 16, alignItems: 'center', marginBottom: 10 },
  confirmBtnText: { fontSize: 16, fontWeight: '900', color: '#0f0f0f' },
  cancelBtn: { backgroundColor: '#2a2a2a', borderRadius: 12, padding: 16, alignItems: 'center' },
  cancelBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});
