# 이 폰, 언제까지

링크를 열면 갤럭시 기종을 알아보고 **보안 업데이트가 언제 끝나는지** 알려 주는 웹 서비스입니다. 부모님께 링크만 보내면 부모님 폰의 날짜가 나옵니다. AI 답변에 나온 폰 가운데 이미 지원이 끝난 폰을 매주 찾아 보여 주고, 갈아탈 폰은 이번 주 AI가 추천한 폰을 남은 기간과 한 달 값으로 견줍니다.

**바로 보기: https://this-phone-until.vercel.app**

GenRank.com 개발·영상 공모전 2027 개발 트랙 출품작 (참가번호 0926). 데이터 출처: [GenRank.com](https://www.genrank.com)

![내 폰 결과, 이미 끝난 폰, 가격 비교, 가족 폰 화면](docs/screens.jpg)

## GenRank.com 답변에서 찾은 것

2026년 12월 6일부터 27일까지 시작한 4주, 폰 추천 답변 120편을 셌습니다(`data/weeks.json`, `lib/ended.ts`).

- 10편에 **보안 업데이트가 이미 끝난 폰**이 나왔습니다. 갤럭시 폴더2는 "부모님 쓰시기 좋은 효도폰 추천해 줘"에 4주 내내 나왔습니다. 곁들여 말한 폰도 포함한 수입니다.
- 업데이트가 **끝나는 때를 말한 답은 1편**이었습니다.

그래서 AI가 말한 폰마다 끝나는 때를 붙이고, 이미 끝난 폰은 매주 따로 모아 보여 줍니다.

## 누가 언제 쓰나

- 부모님 폰을 바꿔 드려야 할지 고민하는 자녀가, 명절 전에 링크를 보내 확인할 때
- 중고폰이나 보급형 폰을 결제하기 직전에, 싼 폰이 정말 싼지 따져 볼 때

## 하는 일

| 화면 | 주소 | 내용 |
|---|---|---|
| 내 폰 | `/` | 브라우저가 알려 준 기종으로 끝나는 때를 보여 줍니다. 아이폰은 기종을 알려 주지 않아 직접 고릅니다. |
| 기종 | `/phone/galaxy-a17` | 끝나는 때, 근거, 이번 주 이 폰을 추천한 AI 질문, 캘린더 알림(.ics) |
| 갈아탈 폰 | `/pick`, `/pick/{질문}` | 두 폰을 골라 가격을 넣으면 한 달 값으로 견주고, AI가 추천한 폰을 남은 기간 순으로 세웁니다. |
| 이미 끝난 폰 | `/ended` | 최근 4주의 AI 답변에 나온 폰 중, 답변을 받은 주에 이미 지원이 끝나 있던 폰을 질문, AI, 측정 주와 함께 보여 줍니다. |
| 가족 폰 | `/family` | 엄마, 아빠, 내 폰을 담아 두면 먼저 끝나는 순서로 세웁니다. 목록은 브라우저(localStorage)에만 저장합니다. |

지원 기간은 산 날이 아니라 **출시한 때부터** 셉니다. AI 답변이 지원 기간이나 끝나는 때를 말했는지는 `lib/talk.ts`의 규칙으로 찾아 매주 다시 셉니다.

## 실행 방법

Node.js 24 이상이 필요합니다.

```bash
npm install
echo "GENRANK_API_KEY=발급받은_키" > .env
npm run dev      # http://localhost:3000
npm test         # 계산 규칙 테스트
npm run build && npm start
npm run weeks    # 측정이 끝난 주의 답변(data/weeks.json) 보태기
npm run phones   # 기종 데이터(data/phones.json) 새로 만들기
```

키는 서버에서만 읽습니다. 배포할 때는 환경 변수 `GENRANK_API_KEY`에 넣습니다. 주소를 직접 정하려면 `SITE_URL`을 씁니다.

## 쓴 GenRank.com API (v2)

| 경로 | 쓰는 곳 |
|---|---|
| `GET /runs?language=ko` | 가장 최근에 끝난 측정 주 확인 (6시간마다) |
| `GET /categories/products-electronics-phones/questions` | 이번 주 폰 추천 질문 목록 |
| `GET /questions/results?slugs=…` | 질문별 AI 답변 원문과 추천된 폰 |
| `GET /questions/{slug}/results?week=…` | 지난 주의 답변 |

측정이 끝난 주의 답변은 바뀌지 않으므로 `data/weeks.json`에 저장해 두고, 새 주의 측정이 끝나면 그 주만 API로 읽습니다(키 한도: 분당 10회, 하루 100회, 한 달 1,000회). API가 답하지 않으면 저장해 둔 마지막 주를 측정 날짜와 함께 보여 주고 5분 뒤에 다시 읽습니다.

## 그 밖의 자료

- 끝나는 때: [endoflife.date](https://endoflife.date) (MIT)
- 기종 코드와 이름: [구글 플레이 지원 기기 목록](https://support.google.com/googleplay/answer/1727131)
- 지원 대상 대조: [삼성 모바일 보안](https://security.samsungmobile.com/workScope.smsb)
- 글꼴: Inter, Noto Sans KR (OFL)
- 폰 그림: three.js로 직접 만든 공통 모양입니다. 특정 기종의 사진이 아닙니다. 원본은 `scripts/phone-art`에 있습니다.

## 알아 둘 점

- 삼성은 기종별 종료 날짜를 따로 적어 알리지 않습니다. 그래서 “2031년 8월쯤”처럼 달까지만 쓰고, 실제와 몇 달 다를 수 있습니다.
- 애플은 끝나는 날을 미리 알리지 않아, 2015년부터 나온 아이폰 중 지원이 끝난 기종의 가장 짧은 기간으로 어림합니다.
- AI가 추천했다는 것은 품질이나 판매 순위가 아닙니다.
- 기종은 화면을 보여 줄 때만 쓰고 저장하지 않습니다.
- 개발에 Claude Code를 썼습니다.
