import data from '../data/codes.json' with { type: 'json' };
import { findPhone } from './phones.ts';

const codes = data as Record<string, string>;

/** "SM-S931N" 같은 기종 코드로 찾는다. 코드표가 커서 서버에서만 쓴다. */
export const phoneByCode = (code: string | null | undefined) =>
  code ? findPhone(codes[code.trim().toUpperCase()] ?? '') : undefined;
