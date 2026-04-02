# 대신맨 모바일 앱

기존 Flask 웹 서비스 `https://haejo.ogrima.co.kr` 를 기반으로 Android/iOS 앱 셸을 만드는 Capacitor 프로젝트입니다.

## 현재 구조

- 웹 서비스: Flask 서버에서 직접 렌더링
- 모바일 앱: Capacitor WebView 셸
- 앱 이름: `대신맨`
- 앱 ID: `com.ogrima.daeshinman`

앱은 기본적으로 원격 서버 `https://haejo.ogrima.co.kr` 를 로드합니다.

## 준비물

- Node.js 20+
- npm 10+
- Android Studio
- Xcode (iOS 빌드는 macOS 필요)

## 설치

```bash
cd /var/www/bicycle-repair/mobile-app
npm install
```

## 플랫폼 추가

Android:

```bash
npm run cap:add:android
```

Android 빌드:

```bash
cd /var/www/bicycle-repair/mobile-app/android
./gradlew assembleDebug
```

릴리스 AAB:

```bash
cd /var/www/bicycle-repair/mobile-app/android
./gradlew bundleRelease
```

iOS:

```bash
npm run cap:add:ios
```

## 설정 반영

```bash
npm run cap:sync
```

## IDE에서 열기

Android Studio:

```bash
npm run cap:open:android
```

Xcode:

```bash
npm run cap:open:ios
```

## 출시 전 꼭 할 일

1. 로그인/세션 유지 흐름 확인
2. 외부 링크 처리 정책 정리
3. 푸시 알림 추가
4. 앱 전용 홈 또는 오더 화면 추가
5. 앱 아이콘, 스플래시, 스토어 이미지 제작
6. 개인정보 노출 없는 테스트 데이터로 스크린샷 준비

## 다음 추천 작업

1. Android 플랫폼 추가
2. 앱 아이콘/스플래시 적용
3. 푸시 알림 연동
4. 대신맨 전용 로그인/오더 화면 분리
