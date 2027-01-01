type Headers = { get(name: string): string | null };

// 크롬은 UA의 기종을 "K"로 가리므로 그 값은 버린다. 카카오톡은 가리지 않는다.
export const modelFromUserAgent = (ua: string) => {
  const m = /Android [\d.]+; (?:[a-z]{2}-[a-z]{2}; )?([^;)]+?)(?: Build\/[^;)]*)?(?:; wv)?\)/i.exec(ua);
  return m && m[1] !== 'K' ? m[1].trim() : '';
};

export function detect(h: Headers) {
  const ua = h.get('user-agent') ?? '';
  const hint = (h.get('sec-ch-ua-model') ?? '').replace(/^"|"$/g, '').trim();
  return { model: hint || modelFromUserAgent(ua), iphone: /iPhone/.test(ua), kakao: /Android/.test(ua) && /KAKAOTALK/i.test(ua) };
}

/** 안드로이드에서 같은 주소를 기본 브라우저로 여는 링크. 카카오톡 안에서는 마이크를 허용해도 막히는 일이 있다. */
export const outside = (host: string, path: string) =>
  `intent://${host}${path}#Intent;scheme=https;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;end`;
