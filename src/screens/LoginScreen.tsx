import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
  Linking,
} from 'react-native';
import InAppBrowser from 'react-native-inappbrowser-reborn';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getGoogleRedirect, getMe, login } from '../services/api';
import { useAuth } from '../navigation/AppNavigator';
import { parseAuthCallbackUrl } from '../utils/authCallback';

export default function LoginScreen() {
  const { signIn } = useAuth();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [adminMode, setAdminMode] = useState(false);
  const logoTapCountRef = useRef(0);
  const logoTapTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (logoTapTimeoutRef.current) {
        clearTimeout(logoTapTimeoutRef.current);
      }
    };
  }, []);

  const buildErrorDetail = (error: any) => {
    const status = error?.response?.status;
    const data = error?.response?.data;
    const message = error?.message || 'unknown error';
    if (status) {
      return `status=${status}\nmessage=${message}\nresponse=${JSON.stringify(data)}`;
    }
    return `message=${message}`;
  };

  const handleLogoTap = () => {
    if (logoTapTimeoutRef.current) {
      clearTimeout(logoTapTimeoutRef.current);
    }

    logoTapCountRef.current += 1;
    if (logoTapCountRef.current >= 7) {
      logoTapCountRef.current = 0;
      setAdminMode(true);
      Alert.alert('관리자 모드', '관리자 로그인 모드가 활성화되었습니다.');
      return;
    }

    logoTapTimeoutRef.current = setTimeout(() => {
      logoTapCountRef.current = 0;
    }, 1800);
  };

  const handleLogin = async () => {
    if (!phone || !password) {
      Alert.alert('입력 오류', '전화번호와 비밀번호를 입력해주세요.');
      return;
    }

    setLoading(true);
    try {
      const res = await login(phone.replace(/-/g, ''), password);
      const { token, user } = res.data;

      if (user?.role === 'admin' && !adminMode) {
        Alert.alert('로그인 제한', '관리자 로그인은 숨김 모드에서만 가능합니다.');
        return;
      }

      await signIn(user, token);
    } catch (e: any) {
      const msg = e.response?.data?.message || '로그인 실패. 정보를 확인해주세요.';
      Alert.alert('로그인 오류', msg);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    try {
      const res = await getGoogleRedirect();
      const url = res.data?.url ?? res.data?.data?.url;
      console.log('[GOOGLE_AUTH] redirect url from API:', url);

      if (!url) {
        Alert.alert('로그인 오류', '구글 로그인 URL을 불러오지 못했습니다.');
        return;
      }

      const redirectUrl = 'daeshinman://auth';
      const hasInAppBrowser =
        !!InAppBrowser && typeof (InAppBrowser as any).isAvailable === 'function';
      console.log('[GOOGLE_AUTH] InAppBrowser module attached:', hasInAppBrowser);

      if (hasInAppBrowser) {
        try {
          const isAvailable = await InAppBrowser.isAvailable();
          console.log('[GOOGLE_AUTH] InAppBrowser available:', isAvailable);
          if (!isAvailable) {
            console.log('[GOOGLE_AUTH] InAppBrowser unavailable, fallback to Linking.openURL');
            await Linking.openURL(url);
            return;
          }

          const result = await InAppBrowser.openAuth(url, redirectUrl, {
            showTitle: false,
            enableUrlBarHiding: true,
            enableDefaultShare: false,
            ephemeralWebSession: true,
          });

          console.log('[GOOGLE_AUTH] openAuth result type:', result.type);
          console.log('[GOOGLE_AUTH] openAuth result url:', result.type === 'success' ? result.url : null);
          if (result.type === 'cancel') {
            Alert.alert('구글 로그인 취소', '브라우저에서 로그인이 취소되었습니다.');
            return;
          }

          if (result.type === 'success' && result.url) {
            const parsed = parseAuthCallbackUrl(result.url);
            console.log('[GOOGLE_AUTH] parsed token exists:', !!parsed.token);
            console.log('[GOOGLE_AUTH] parsed user exists:', !!parsed.user);

            if (parsed.token) {
              await AsyncStorage.setItem('token', parsed.token);
              const meRes = await getMe();
              const nextUser = (meRes.data?.data ?? meRes.data) as any;
              await signIn(nextUser, parsed.token);
            } else {
              console.log('[GOOGLE_AUTH] token missing after openAuth success');
              Alert.alert('로그인 오류', '콜백 URL에서 토큰을 찾지 못했습니다.\n콘솔의 result url 로그를 확인해주세요.');
            }
          }
        } catch (inAppError: any) {
          console.log('[GOOGLE_AUTH] InAppBrowser failed, fallback to Linking.openURL:', inAppError?.message ?? inAppError);
          await Linking.openURL(url);
        }
      } else {
        console.log('[GOOGLE_AUTH] InAppBrowser missing, fallback Linking.openURL start:', url);
        await Linking.openURL(url);
        console.log('[GOOGLE_AUTH] fallback Linking.openURL done (callback expected via Linking listener)');
      }
    } catch (e: any) {
      console.log('[GOOGLE_AUTH] handleGoogleLogin error:', e?.message ?? e);
      console.log('[GOOGLE_AUTH] error status:', e?.response?.status ?? null);
      console.log('[GOOGLE_AUTH] error response:', e?.response?.data ?? null);
      const msg = e.response?.data?.message || '구글 로그인에 실패했습니다.';
      const detail = buildErrorDetail(e);
      Alert.alert('로그인 오류', `${msg}\n\n${detail}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.inner}>
        <TouchableOpacity activeOpacity={1} onPress={handleLogoTap}>
          <Text style={styles.logo}>대신맨</Text>
        </TouchableOpacity>
        <Text style={styles.sub}>오더 관리 앱</Text>

        {adminMode ? (
          <View style={styles.adminModeRow}>
            <Text style={styles.adminModeBadge}>관리자 모드 ON</Text>
            <TouchableOpacity onPress={() => setAdminMode(false)}>
              <Text style={styles.adminModeOffText}>끄기</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {adminMode ? (
          <>
            <TextInput
              style={styles.input}
              placeholder="관리자 전화번호"
              placeholderTextColor="#555"
              keyboardType="phone-pad"
              value={phone}
              onChangeText={setPhone}
              autoCapitalize="none"
            />
            <TextInput
              style={styles.input}
              placeholder="관리자 비밀번호"
              placeholderTextColor="#555"
              secureTextEntry
              value={password}
              onChangeText={setPassword}
            />

            <TouchableOpacity style={styles.btn} onPress={handleLogin} disabled={loading}>
              {loading ? <ActivityIndicator color="#0f0f0f" /> : <Text style={styles.btnText}>관리자 로그인</Text>}
            </TouchableOpacity>
          </>
        ) : null}

        <TouchableOpacity style={styles.googleBtn} onPress={handleGoogleLogin} disabled={loading}>
          <Text style={styles.googleBtnText}>Google로 로그인</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f0f0f' },
  inner: { flex: 1, justifyContent: 'center', padding: 28 },
  logo: { fontSize: 44, fontWeight: '900', color: '#facc15', textAlign: 'center', marginBottom: 6 },
  sub: { fontSize: 15, color: '#666', textAlign: 'center', marginBottom: 48 },
  adminModeRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
    gap: 10,
  },
  adminModeBadge: {
    backgroundColor: '#2d1f00',
    color: '#facc15',
    borderColor: '#facc15',
    borderWidth: 1,
    borderRadius: 99,
    paddingHorizontal: 10,
    paddingVertical: 4,
    fontSize: 12,
    fontWeight: '800',
  },
  adminModeOffText: { color: '#888', fontSize: 13, fontWeight: '700' },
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
  googleBtn: {
    backgroundColor: '#111',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 12,
    borderWidth: 1.5,
    borderColor: '#2a2a2a',
  },
  googleBtnText: { fontSize: 15, fontWeight: '800', color: '#fff' },
});
