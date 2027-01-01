import { getRecent, links } from '@/lib/genrank';
import EndedFinding from './EndedFinding';
import { weekLabel } from './WeekFinding';

/** AI가 카카오톡이 된다고 말한 폴더폰. 그런 답변이 없으면 이미 끝난 폰을 보여 준다. */
export default async function KakaoFinding() {
  const weeks = await getRecent();
  const said = weeks.toReversed().flatMap((w) => w.questions.flatMap((q) => (q.kakao ?? []).map((k) => ({ ...k, week: w.week, q }))));
  if (!said.length) return <EndedFinding />;
  const { q } = said[0];
  const same = said.filter((s) => s.q.slug === q.slug);
  const asked = weeks.reduce((n, w) => n + (w.questions.find((x) => x.slug === q.slug)?.answers.length ?? 0), 0);
  return (
    <section className="wrap block">
      <div className="head">
        <h2>카톡이 된다던 효도폰,<br />이제는 안 돼요</h2>
        <p>‘<a href={links.question(q.slug)}>{q.text}</a>’에 답한 {asked}편 중 {same.length}편이 갤럭시 폴더2에서 카카오톡이 된다고 했어요.</p>
      </div>
      <div>
        <ul className="seen">
          {same.filter((s, i) => same.findIndex((o) => o.model === s.model) === i).slice(0, 2).map((s) => (
            <li key={s.week + s.model}><blockquote>{s.line}</blockquote><p className="src"><b>{s.model}</b>. {weekLabel(s.week)}</p></li>
          ))}
        </ul>
        <p>카카오톡은 2026년 4월 13일부터 안드로이드 9 이상에서만 돼요. 2017년에 나온 폴더2는 안드로이드 6으로 나왔고 9를 받지 못했어요.</p>
        <p className="src">근거: <a href="https://view.asiae.co.kr/article/2026041417004722565">아시아경제</a>, <a href="https://www.ytn.co.kr/_ln/0134_202603150817301085">YTN</a>, <a href="https://en.wikipedia.org/wiki/Samsung_Galaxy_Folder_2">위키백과</a>. 폴더2로 직접 시험한 결과는 아니에요. AI 답변 출처: <a href={links.category}>GenRank.com</a></p>
        <a className="btn quiet" href="/ended">업데이트가 끝난 폰과 답변 모두 보기</a>
      </div>
    </section>
  );
}
