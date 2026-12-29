type Headers = { get(name: string): string | null };

// 크롬은 UA의 기종을 "K"로 가리므로 그 값은 버린다. 카카오톡은 가리지 않는다.
export const modelFromUserAgent = (ua: string) => {
  const m = /Android [\d.]+; (?:[a-z]{2}-[a-z]{2}; )?([^;)]+?)(?: Build\/[^;)]*)?(?:; wv)?\)/i.exec(ua);
  return m && m[1] !== 'K' ? m[1].trim() : '';
};

export function detect(h: Headers) {
  const ua = h.get('user-agent') ?? '';
  const hint = (h.get('sec-ch-ua-model') ?? '').replace(/^"|"$/g, '').trim();
  return { model: hint || modelFromUserAgent(ua), iphone: /iPhone/.test(ua) };
}
