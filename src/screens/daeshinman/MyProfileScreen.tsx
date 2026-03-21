import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { getMe, updateMyPhone } from '../../services/api';
import { useAuth } from '../../navigation/AppNavigator';

export default function MyProfileScreen() {
  const { user, updateUser, signOut } = useAuth();
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    setPhone(user?.phone ?? '');
  }, [user?.phone]);

  const normalizedPhone = useMemo(() => phone.replace(/[^0-9]/g, ''), [phone]);
  const provider = user?.auth_provider || user?.provider || 'google';
  const email = user?.email || '-';

  const handleRefreshMe = async () => {
    setRefreshing(true);
    try {
      const meRes = await getMe();
      const meUser = (meRes.data?.data ?? meRes.data) as any;
      await updateUser(meUser);
      Alert.alert('완료', '내 정보를 새로고침했습니다.');
    } catch (e: any) {
      const msg = e.response?.data?.message || '내 정보를 불러오지 못했습니다.';
      Alert.alert('오류', msg);
    } finally {
      setRefreshing(false);
    }
  };

  const handleSavePhone = async () => {
    if (!normalizedPhone || normalizedPhone.length < 10) {
      Alert.alert('입력 오류', '휴대폰 번호를 확인해주세요.');
      return;
    }

    setSaving(true);
    try {
      const res = await updateMyPhone(normalizedPhone);
      const payload = res.data?.data ?? res.data;
      const updatedPhone = payload?.phone ?? normalizedPhone;
      await updateUser({ phone: updatedPhone, needs_phone_input: false });
      Alert.alert('완료', '휴대폰 번호를 저장했습니다.');
    } catch (e: any) {
      const msg = e.response?.data?.message || '휴대폰 번호 저장에 실패했습니다.';
      Alert.alert('오류', msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>내 정보</Text>

        <Row label="이름" value={user?.name ?? '-'} />
        <Row label="이메일" value={email} />
        <Row label="로그인 방식" value={provider === 'google' ? 'Google' : provider} />
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>휴대폰 번호</Text>
        <TextInput
          style={styles.input}
          placeholder="전화번호 (01011112222)"
          placeholderTextColor="#555"
          keyboardType="phone-pad"
          value={phone}
          onChangeText={setPhone}
        />

        <TouchableOpacity style={styles.primaryBtn} onPress={handleSavePhone} disabled={saving}>
          {saving ? <ActivityIndicator color="#0f0f0f" /> : <Text style={styles.primaryBtnText}>번호 저장</Text>}
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.secondaryBtn} onPress={handleRefreshMe} disabled={refreshing}>
        {refreshing ? <ActivityIndicator color="#fff" /> : <Text style={styles.secondaryBtnText}>내 정보 새로고침</Text>}
      </TouchableOpacity>

      <TouchableOpacity style={styles.logoutBtn} onPress={signOut}>
        <Text style={styles.logoutText}>로그아웃</Text>
      </TouchableOpacity>
    </View>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f0f0f', padding: 16 },
  card: {
    backgroundColor: '#1a1a1a',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#2a2a2a',
    padding: 16,
    marginBottom: 14,
  },
  title: { fontSize: 24, fontWeight: '900', color: '#facc15', marginBottom: 14 },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: '#fff', marginBottom: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  rowLabel: { color: '#888', fontSize: 13 },
  rowValue: { color: '#fff', fontSize: 14, fontWeight: '700', maxWidth: '70%', textAlign: 'right' },
  input: {
    backgroundColor: '#121212',
    borderWidth: 1.5,
    borderColor: '#2a2a2a',
    borderRadius: 12,
    padding: 14,
    fontSize: 15,
    color: '#fff',
    marginBottom: 12,
  },
  primaryBtn: {
    backgroundColor: '#facc15',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  primaryBtnText: { fontSize: 15, fontWeight: '900', color: '#0f0f0f' },
  secondaryBtn: {
    backgroundColor: '#232323',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#333',
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 2,
  },
  secondaryBtnText: { fontSize: 14, fontWeight: '800', color: '#fff' },
  logoutBtn: { alignItems: 'center', marginTop: 16, paddingVertical: 8 },
  logoutText: { fontSize: 13, color: '#666', fontWeight: '700' },
});

