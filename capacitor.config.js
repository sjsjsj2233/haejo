/** @type {import('@capacitor/cli').CapacitorConfig} */
const isDevServer = process.env.CAP_DEV_SERVER === '1';
const devServerUrl = process.env.CAP_SERVER_URL || '';

let parsedDevUrl = null;
try {
  parsedDevUrl = devServerUrl ? new URL(devServerUrl) : null;
} catch (_) {
  parsedDevUrl = null;
}

const devAllowNavigation = [
  parsedDevUrl?.hostname,
  'haejo.ogrima.co.kr',
  'open.kakao.com',
].filter(Boolean);

const isHttpDev = parsedDevUrl?.protocol === 'http:';

const config = {
  appId: 'com.ogrima.daeshinman',
  appName: '해죠',
  webDir: 'www',
  bundledWebRuntime: false,
  ...(isDevServer && parsedDevUrl
    ? {
        server: {
          // Dev server URL for remote live testing (ex: tunnel URL)
          url: devServerUrl,
          cleartext: isHttpDev,
          androidScheme: isHttpDev ? 'http' : 'https',
          allowNavigation: devAllowNavigation,
        },
      }
    : {}),
  plugins: {
    SplashScreen: {
      launchShowDuration: 1500,
      backgroundColor: '#111827',
      showSpinner: false,
    },
    StatusBar: {
      style: 'LIGHT',
      backgroundColor: '#1B3A6B',
    },
  },
};

module.exports = config;
