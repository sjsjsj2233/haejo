import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { updateMyPhone } from '../services/api';
import { useAuth } from '../navigation/AppNavigator';

export default function PhoneInputScreen() {
  const { user, updateUser, signOut } = useAuth();
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [loading, setLoading] = useState(false);

  const normalized = useMemo(() => phone.replace(/[^0-9]/g, ''), [phone]);

  const handleSave = async () => {
    if (!normalized || normalized.length < 10) {
      Alert.alert('입력 오류', '휴대폰 번호를 확인해주세요.');
      return;
    }

    setLoading(true);
    try {
      const res = await updateMyPhone(normalized);
      const payload = res.data?.data ?? res.data;
      const nextPhone = payload?.phone ?? normalized;
      await updateUser({ phone: nextPhone, needs_phone_input: false });
    } catch (e: any) {
      const msg = e.response?.data?.message || '휴대폰 번호 저장에 실패했습니다.';
      Alert.alert('오류', msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.inner}>
        <Text style={styles.title}>휴대폰 번호 입력</Text>
        <Text style={styles.sub}>오더 배정을 받기 위해 휴대폰 번호가 필요합니다.</Text>

        <TextInput
          style={styles.input}
          placeholder="전화번호 (01011112222)"
          placeholderTextColor="#555"
          keyboardType="phone-pad"
          value={phone}
          onChangeText={setPhone}
        />

        <TouchableOpacity style={styles.btn} onPress={handleSave} disabled={loading}>
          {loading ? <ActivityIndicator color="#0f0f0f" /> : <Text style={styles.btnText}>저장</Text>}
        </TouchableOpacity>

        <TouchableOpacity style={styles.logoutBtn} onPress={signOut} disabled={loading}>
          <Text style={styles.logoutText}>로그아웃</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f0f0f' },
  inner: { flex: 1, justifyContent: 'center', padding: 28 },
  title: { fontSize: 26, fontWeight: '900', color: '#facc15', textAlign: 'center', marginBottom: 10 },
  sub: { fontSize: 14, color: '#666', textAlign: 'center', marginBottom: 30 },
  input: {
    backgroundColor: '#1a1a1a',
    borderWidth: 1.5,
    borderColor: '#2a2a2a',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: '#fff',
    marginBottom: 14,
  },
  btn: {
    backgroundColor: '#facc15',
    borderRadius: 12,
    padding: 18,
    alignItems: 'center',
    marginTop: 8,
  },
  btnText: { fontSize: 17, fontWeight: '900', color: '#0f0f0f' },
  logoutBtn: { alignItems: 'center', marginTop: 18, padding: 10 },
  logoutText: { color: '#666', fontSize: 13, fontWeight: '700' },
});

