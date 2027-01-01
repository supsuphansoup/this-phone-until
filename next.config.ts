import type { NextConfig } from 'next';

const config: NextConfig = {
  poweredByHeader: false,
  async headers() {
    // 첫 요청부터 기종을 받도록 브라우저에 청한다.
    return ['/', '/my', '/checkup'].map((source) => ({ source, headers: [
      { key: 'Accept-CH', value: 'Sec-CH-UA-Model' },
      { key: 'Critical-CH', value: 'Sec-CH-UA-Model' },
    ] }));
  },
};

export default config;
