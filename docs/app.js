const $ = (s) => document.querySelector(s);
const [all, report, effects] = window.snapshot;
const main = $("main"),
  modal = $("dialog"),
  W = "웹툰",
  orange = "var(--orange)";
const verified = all.filter((r) => r.status === "VERIFIED" && r.type === W);
// A shared story does not by itself establish a direct webtoon adaptation.
const shared = all.filter((r) => r.ip_relation === "SAME_IP");
const archiveRows = all.filter((r) => verified.includes(r) || r.ip_relation === "SAME_IP");
const archiveScopes = {
  "웹툰 전체": archiveRows,
  "웹툰 원작": verified,
  "같은 IP": shared,
  "비교군 포함": all,
};
const searchKey = (s) => String(s ?? "").normalize("NFC").toLowerCase().replace(/[\s\p{P}]+/gu, "");
const platformOf = (r) => r.webtoon_platform || r.platform;
function originLabel(r) {
  const type = r.source_type;
  if (!type) return "";
  if (type === "동시 기획") return "웹툰·드라마 동시 기획";
  const label = type === "창작 극본" ? "드라마 극본" : type + " 원작";
  return [label, r.source_author].filter(Boolean).join(" · ");
}
const uniq = (xs) => [...new Set(xs.filter(Boolean))];
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
function quant(a, q) {
  a = [...a].sort((x, y) => x - y);
  let i = (a.length - 1) * q,
    n = Math.floor(i);
  return a[n] + (i - n) * ((a[n + 1] ?? a[n]) - a[n]);
}
const median = (a) => quant(a, 0.5);
const num = (n) =>
  Number.isFinite(n)
    ? n.toLocaleString("ko", { maximumFractionDigits: 1 })
    : "—";
const esc = (s) =>
  String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const label = (r) => (esc(r.title));
const mark = (r) =>
  r.status === "VERIFIED"
    ? "확인"
    : r.status === "PROVISIONAL"
      ? "잠정"
      : "미확인";
const nav = {
  home: "홈",
  archive: "아카이브",
  dna: "웹툰 DNA",
  ranking: "IP 순위",
};
const link = (hash, name, light = false) =>
  `<a href="#${hash}" class="btn ${light ? "light" : ""}">${name}<span>↗</span></a>`;
const intro = (en, title, desc) =>
  `<div class="intro"><div class="eyebrow">${en}</div><h1>${title}</h1><p>${desc}</p></div>`;
const table = (head, arr) =>
  `<div class="table"><table><thead><tr>${head.map((x) => "<th>" + x + "</th>").join("")}</tr></thead><tbody>${arr.map((row) => "<tr>" + row.map((x) => "<td>" + (x ?? "—") + "</td>").join("") + "</tr>").join("")}</tbody></table></div>`;
const bar = (name, x, max, text, color = orange, id) =>
  `<${id ? 'button data-id="' + id + '"' : "div"} class="bar"><span>${name}</span><i style="--w:${(100 * x) / (max || 1)}%;--c:${color}"></i><b>${text}</b></${id ? "button" : "div"}>`;
const kpi = (label, n, unit, desc, accent = false) =>
  `<div><b>${label}</b><div class="number ${accent ? "accent" : ""}">${n}<em>${unit}</em></div><small>${desc}</small></div>`;
const openTitle = (r) => `<button data-id="${r.id}">${label(r)}</button>`;
const velocity = verified.filter((r) => r.days),
  average = mean(velocity.map((x) => x.days)) / 365.2425;
const sorted = (rows, k) => [...rows].sort((a, b) => b[k] - a[k]);
const research = report.screening;
function shareOf(n, total) {
  return total ? num(100 * n / total) + "%" : "자료 부족";
}
function formula() {
  const p=research.pairs, g=p.all;
  const line=(name,n)=>bar(name,n,g.usable,shareOf(n,g.usable));
  return `<section class="feature"><div>
    <div class="eyebrow">웹툰 DNA · 작가 이력</div>
    <h2>드라마가 된 웹툰,<br>작가에게 전작이 있었을까?</h2>
    <p>등록 시기와 작가 수를 맞춘 ${g.usable}쌍에서 드라마화된 원작에만 앞선 작품이 확인된 경우는 <strong>${g.a_only}쌍</strong>, 비교작에만 확인된 경우는 <strong>${g.b_only}쌍</strong>이었습니다. 양쪽 모두 10화 이상인 작품으로 범위를 좁히자 원작이 더 긴 경우와 비교작이 더 긴 경우는 ${p.thresholds[0].longer}쌍씩이었습니다.</p>
    ${page==="home"?'<a class="link" href="#dna">작가 이력과 원작 분량 분석 보기 ↗</a>':""}
    </div><div class="chart"><strong>원작 첫 회보다 먼저 등록된 다른 작품이 있는 비중</strong>
    ${line("드라마화 확인",g.before_a)}${line("비교 작품",g.before_b)}
    <small>드라마화 확인 ${g.before_a}/${g.usable}편 · 비교 작품 ${g.before_b}/${g.usable}편<br>네이버 등록본 기준입니다. 비교 작품의 드라마화 여부는 미확인이며 이 비중은 드라마화 확률을 뜻하지 않습니다.</small></div></section>`;
}
function pairedEvidence(p) {
  const g=p.all;
  const ratio=(n,d)=>d?n+" / "+d+"편":"자료 부족";
  const group=(label,x)=>[label,x.usable+"쌍",ratio(x.before_a,x.usable),ratio(x.before_b,x.usable)];
  const len=(label,x)=>[label,x.n+"쌍",x.n?num(x.a)+"화":"—",x.n?num(x.b)+"화":"—",ratio(x.longer,x.n)];
  const history=(label,x)=>[label,x.n+"편",...x.thresholds.map(t=>t.count+"편")];
  return `<h3>연재가 길수록 드라마가 될까?</h3>
  <p>첫 회 등록일이 가까우며 글·그림 작가 수가 같은 작품을 한 편씩 짝지었습니다. 등록일 차이는 중앙값 ${p.gap}일이었습니다. ${g.n}쌍 가운데 양쪽 모두 완결 회차를 확인한 ${p.length.n}쌍을 분석했습니다.</p>
  <p>${p.length.n}쌍 중 ${p.length.longer}쌍에서 드라마화된 원작이 더 길었습니다. ${p.all_eight?"비교작이 8화로 끝난 "+p.eight_pairs+"쌍을 빼면":"양쪽 모두 10화 이상으로 좁히면"} ${p.thresholds[0].longer}대 ${p.thresholds[0].n-p.thresholds[0].longer-p.thresholds[0].ties}입니다.</p>
  ${table(["최소 분량","대조한 쌍","확인작 중앙값","비교작 중앙값","확인작이 더 긴 쌍"],[
      len("제한 없음",p.length),...p.thresholds.map(x=>len("양쪽 "+x.minimum+"화 이상",x))])}
  <p>완결 회차를 확인한 전체 표본에서 100화 미만인 작품은 드라마화 확인작 ${p.length.short_a}편, 비교작 ${p.length.short_b}편입니다. ${p.all_eight?"10화 미만인 비교작은 모두 8화짜리였습니다.":""} 단편을 얼마나 포함하는지에 따라 결과가 달라지므로, 연재 분량 하나로 제작 여부를 설명하기는 어렵습니다.</p>
  <small>완결 회차에는 제작 결정 이후의 연재분도 들어갈 수 있습니다. 최소 분량은 자료를 본 뒤 결과가 얼마나 바뀌는지 점검하기 위해 정했습니다.</small>
  <details><summary>장르별 구성과 반복 작가의 영향</summary>
  <p>장르를 확인한 ${p.genre_n}쌍 중 같은 장르끼리 짝지어진 경우는 ${p.same_n}쌍입니다. 장르에 따른 분량 차이도 섞일 수 있습니다.</p>
  ${table(["네이버 첫 장르 태그","드라마화 확인","비교 작품"],p.genres.map(x=>[esc(x.name),x.a,x.b]))}
  ${table(["조건","회차 확인","확인작 중앙값","비교작 중앙값","확인작이 더 긴 쌍"],[len("같은 장르",p.same_genre),len("단독 작가",p.solo_length),len("작가 중복 제외",p.unique_length)])}</details>
  <h3>작가에게 원작 등록 전부터 다른 작품이 있었을까?</h3>
  <p>현재 목록에서 다른 작품이 있는 경우는 드라마화 확인작 ${g.n}편 중 ${g.a}편, 비교작 ${g.n}편 중 ${g.b}편입니다. 하지만 드라마가 공개된 뒤 작가가 새 작품을 낸 경우도 있습니다. 그래서 두 그룹 모두 해당 웹툰의 첫 회 등록일 직전까지만 다시 셌습니다.</p>
  ${table(["표본","대조 가능","드라마화 확인","비교 작품"],[
    group("전체",g),group("작가 중복 제외",p.unique),group("등록일 차이 90일 이내",p.close),group("작가 ID 1개",p.solo),group("같은 장르",p.same_origin),group("재등록·관련작 등 제외",p.limited),
    group("공개일 검증 완료",p.strict),group("양쪽 모두 20화 이상 완결",p.regular)])}
  <p>${g.usable}쌍 중 드라마화 확인작에만 앞선 기록이 있는 경우는 ${g.a_only}쌍, 비교작에만 있는 경우는 ${g.b_only}쌍입니다. 나머지 ${g.usable-g.a_only-g.b_only}쌍은 양쪽 결과가 같았습니다.</p>
  <small>작가 ID가 하나라도 겹치는 다른 작품의 첫 등록일을 대조했습니다. 앞선 기록이 없고 날짜 누락으로 판단할 수 없는 쌍은 제외했습니다. 다른 플랫폼의 전작과 재등록 전 이력은 파악하기 어렵습니다. 작가 중복 제외 행은 원작 번호순으로 두 작품의 작가가 앞서 채택한 쌍에 등장하지 않을 때만 포함했습니다.</small>
  <h3>드라마 공개를 기준으로 시점을 바꾸면</h3>
  <p>여기서는 짝을 지을 수 없었던 작품도 포함해 네이버 원작 ${p.timing.n}편을 봅니다. 표는 공개일보다 각 기간만큼 앞선 다른 작품을 확인한 최소 편수입니다.</p>
  ${table(["범위","원작 수","공개 전","365일 전","1,095일 전","1,825일 전"],[
    history("전체",p.timing),history("단독 작가 · 관련작 근거 제외",p.solo_timing),history("그중 공개일 검증 완료",p.strict_timing)])}
  <small>단독 작가와 공개일 검증 행에서는 외전·속편, 캠페인, 같은 드라마의 공동 원작 등 관련성이 의심되는 근거도 제외했습니다. 대상 원작은 분모에 남겼습니다. 제외 사유는 공개 시점별 근거 파일에 있습니다.</small>`;
}
function evidence() {
 const x=research;
 const row=(name,g)=>[name,num(g.n),num(g.multiple),shareOf(g.multiple,g.n)];
 return formula()+pairedEvidence(x.pairs)+`
 <p>원작 ${x.screened.n}편 중 최소 ${x.prior}편에서 드라마 첫 공개일보다 앞선 다른 작품의 등록일을 찾았습니다. 최소 1년 앞선 사례도 ${x.prior_year}편 이상입니다. 공개일이 검증된 원작으로 좁히면 ${x.dated}편 중 ${x.prior_dated}편에서 앞선 기록을 확인했습니다.</p>
 <p>예를 들어 〈유미의 세포들〉의 이동건 작가는 네이버에 〈달콤한 인생〉을 2011년에 등록했습니다. 〈유미의 세포들〉이 드라마로 처음 공개된 해는 2021년입니다. 반면 〈내일〉과 〈내과 박원장〉은 조사 목록에서 같은 작가의 다른 작품을 찾지 못했습니다.</p>
 <small>별도 작품 ID에는 외전이나 후속작도 포함됩니다. 재등록, 다른 플랫폼 활동, 비공개 작품 때문에 이력에 공백이 있습니다. 계약 시점은 확인되지 않았습니다.</small>
 <h3>네이버 조사 목록 전체에서는?</h3>
 <p>현재 다른 등록작이 있는 비중은 드라마화 확인작에서 ${shareOf(x.screened.multiple,x.screened.n)}, 확인작을 포함한 전체 목록에서 ${shareOf(x.catalog.multiple,x.catalog.n)}입니다. 이 수치에는 등록 시점 제한을 두지 않았습니다.</p>
 <p>참여자가 많으면 다른 작품이 연결될 기회도 늘어납니다. 글·그림 작가 ID가 하나인 작품만 살펴봐도 차이가 남습니다.</p>
 ${table(["표본","전체(편)","다른 등록작 있음(편)","비중"],[row("드라마화 확인",x.screened),row("조사 목록",x.catalog),row("확인작 중 단독 작가",x.solo_screened),row("목록 중 단독 작가",x.solo_catalog)])}
 <h3>100화는 넘어야 드라마가 될까?</h3>
 <p>첫 시즌 ${x.first_seasons}편 중 원작이 한 편이고 등록 회차를 확인한 ${x.length_known}편을 살펴봤습니다. 그중 ${x.short}편(${shareOf(x.short,x.length_known)})은 100화 미만입니다. 〈운수 오진 날〉은 25화, 〈닭강정〉은 47화로도 드라마가 됐습니다.</p>
 <small>현재 등록본 기준입니다. 아래 장르와 회차 분포는 첫 시즌 단위로 집계합니다.</small>
 <h3>어디까지 설명할 수 있을까?</h3>
 <p>등록 시기가 비슷한 작품을 대조해도 드라마화 확인작 쪽에서 작가의 앞선 작품을 더 자주 찾았습니다. 반면 분량 차이는 짧은 작품을 얼마나 포함하느냐에 따라 방향까지 달라졌습니다. 오래 활동한 작가일수록 작품을 출간하고 영상화될 시간도 많았을 수 있습니다. 계약 전 이력과 같은 기간 드라마화되지 않은 작품을 확인하기 전에는 작가 경력이 제작 가능성을 높였다고 단정할 수 없습니다.</p>
 <a class="link" href="#method">조사 기준과 작품별 근거 내려받기 ↗</a>`;
}
function home() {
  main.innerHTML = `<div class="hero"><div><div class="eyebrow">Toon to Screen</div><h1>드라마가 되는 <br>웹툰의 성공 방정식<span class="accent">.</span></h1><p>드라마로 제작돼 공개된 웹툰의 공통점을 찾기 위해 네이버웹툰 ${research.pairs.all.n}쌍의 작가 이력과 연재 분량을 대조했습니다.</p><div class="actions">${link("archive", "아카이브 탐색")}</div></div><img src="cover.png" alt="웹툰 선화에서 실사로 이어지는 가상 인물의 얼굴. 프로젝트용 AI 일러스트"></div>
<div class="kpis">${kpi("웹툰이 있는 드라마", archiveRows.length, "편", "원작과 같은 IP 포함 · 시즌별")}${kpi("웹툰 원작", verified.length, "편", uniq(verified.flatMap((r) => r.ips)).length + "개 원작 · 후속 시즌 포함")}${kpi("같은 IP의 웹툰", shared.length, "편", "드라마 첫 공개일까지 연재 시작")}${kpi("평균 영상화 기간", num(average), "년", "웹툰 원작 · 네이버 등록일 기준 " + velocity.length + "편")}</div>
<div class="line meta"><span>${report.updated.replaceAll("-", ".")} 업데이트　·　전체 조사 ${all.length}편 · 2022년 이후 공개 확인 ${report.published}편</span><a href="#method">데이터 기준 및 출처 ↗</a></div>
${formula()}<div class="line"><h2>최근 공개된 드라마</h2><a href="#archive">전체 보기 →</a></div>${rows(archiveRows.slice(0, 4))}`;
}
function rows(data) {
  return data
    .map(
      (r) => {
        const same = r.ip_relation === "SAME_IP";
        const origin = same ? `<small class="origin">${esc(originLabel(r))}</small>` : "";
        return `<button class="row" data-id="${r.id}">
          <em>${r.release.slice(5).replace("-", ".")}</em>
          <span><b>${esc(same ? r.webtoon_title : r.original || r.type)}</b><small>${esc(same ? r.webtoon_platform : r.author || r.platform || mark(r))}</small></span>
          <span class="accent" aria-label="${same ? "같은 IP" : "드라마"}">${same ? "↔" : "→"}</span>
          <span><b>${label(r)}</b>${origin}<small>${esc(r.english)}</small></span>
          <span>${esc(r.channel)}<small>${[r.genre, r.format, same ? "같은 IP" : mark(r)].filter(Boolean).map(esc).join(" · ")}</small></span><span>↗</span></button>`;
      },
    )
    .join("");
}
function popup(html) {
  $("dialog div").innerHTML = html;
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
}
function boost() {
  return `<h3>IP BOOST · 지금 우리 학교는</h3>
<p>네이버웹툰이 2022년 2월 9일 발표한 원작 지표입니다. 기준 기간과 원수치가 공개되지 않아 다른 작품과 비교할 수 없습니다.</p>
${table(
  ["지표", "발표 배수", "관측 기간"],
  effects.map((e) => [
    e.metric,
    (e.unit.includes("약") ? "약 " : "") + e.multiple + "배",
    e.after,
  ]),
)}
<a class="link" href="${effects[0].source}" target="_blank" rel="noopener">네이버웹툰 발표 원문 ↗</a>`;
}
function detail(r) {
  const related = Boolean(r.ip_relation);
  const items = {
    ...(related ? {
      "원작 구분": originLabel(r),
      "같은 IP 웹툰": r.webtoon_title,
      "웹툰 플랫폼": r.webtoon_platform,
      "웹툰 공개 확인": r.webtoon_by,
      "드라마 첫 공개": r.release + (r.release_date_status === "VERIFIED" ? "" : " · " + mark({status:r.release_date_status})),
      "공개 순서": r.ip_relation === "SAME_IP"
        ? (r.webtoon_by === r.release ? "같은 날 공개" : "웹툰 먼저 공개")
        : "드라마 공개 후 웹툰 연재 · 기본 목록 제외",
      "작품 관계": r.ip_note,
    } : {
      "원작 유형": r.type + " · " + mark({status:r.origin_status}),
      원작: r.original,
      작가: r.author,
      "원작 플랫폼": r.platform,
      "웹툰 공개 확인": r.webtoon_by,
    }),
    "등록 회차": r.count,
    "연재 기간": r.serialPeriod,
    "공개 지역": r.territories,
    "드라마 회차": r.episodes,
    "첫 회 등록": !related && r.start,
    "마지막 등록": r.end,
    "제작 발표": r.announcement,
    공개일: !related && r.release + " · " + mark({status:r.release_date_status}),
    "실제 공개": !related && mark({status:r.release_status}),
    "전국 회차표": r.ratings_count ? r.ratings_count + "개 회차 · 가구 기준 확인 전" : "",
    "첫 회 시청률 (잠정)": r.first_pct && r.first_pct + "% · 전국",
    "최종회 시청률 (잠정)": r.last_pct && r.last_pct + "% · 전국",
    "넷플릭스 반기 자료": r.engagement_count ? r.engagement_count + "개 기록 · 판본 포함" : "",
    "소요 기간": r.days && r.days + "일",
    편성: r.channel + " · " + r.format,
    장르: r.genre,
    "참여 제작사": r.producer,
    연출: r.director,
    극본: r.writer,
    출연: r.cast,
    "검토 기록": !related && r.note,
    확인일: r.updated,
  };
  popup(`<div class="eyebrow">Season 0${r.season} · ${related ? "같은 IP" : r.status}</div><h2>${label(r)}</h2><small>${esc(r.english)}</small><dl>${Object.entries(
    items,
  )
    .filter(([, v]) => v)
    .map(([k, v]) => "<dt>" + k + "</dt><dd>" + esc(v) + "</dd>")
    .join("")}</dl>
${r.webtoon_by ? "<small>웹툰 공개 확인은 해당 시점까지 연재 사실이 확인됐다는 뜻입니다. 첫 연재일과 다를 수 있습니다.</small>" : ""}
${!related && r.start ? "<small>네이버에 현재 표시되는 날짜입니다. 최초 연재 이력과 다를 수 있습니다.</small>" : ""}
${
  r.weekly
    ? `<h3>글로벌 비영어 TV TOP 10 · 작품 연결 잠정</h3><p>최고 ${r.peak}위 · 총 ${r.weekly.length}주 진입</p>${table(
        ["종료일", "순위", "시청수", "시청 시간(h)"],
        r.weekly.map((x) => [x.week, x.rank, num(x.views), num(x.hours)]),
      )}<small>진입한 주만 표시합니다. — 표시는 시청수 미제공입니다.</small>`
    : "<p>글로벌 주간 TOP 10 연결 자료 없음</p>"
}
${r.id === "17" ? boost() : ""}<h3>근거 자료</h3>${r.sources.map((url, i) => `<a target="_blank" rel="noopener" href="${esc(url)}">${i + 1}. ${esc(new URL(url).hostname)} · ${esc(url.includes("sort=") ? url.split("sort=")[1] : url.split("?")[0].split("/").pop().slice(0,48))} ↗</a><br>`).join("")}`);
}
let page, params;
const val = (k) => params.get(k) || "";
function select(name, title, values, def = "") {
  return `<label>${title}<select name="${name}">${values.map((v) => `<option ${(val(name) || def) === v ? "selected" : ""} value="${esc(v)}">${esc(v || "전체")}</option>`).join("")}</select></label>`;
}
function filters(html) {
  return `<div class="filters">${html}</div>`;
}
function bind(fn) {
  document.querySelectorAll("main select,main input").forEach(
    (el) =>
      (el.oninput = () => {
        el.value ? params.set(el.name, el.value) : params.delete(el.name);
        history.replaceState(null, "", "#" + page + "?" + params);
        fn();
      }),
  );
  fn();
}
const empty = (msg) => `<p class="empty">${msg}</p>`;
function archive() {
  if (val("scope") === "확인 웹툰") params.set("scope", "웹툰 원작");
  main.innerHTML =
    intro(
      "Archive",
      "드라마 아카이브",
      `웹툰 원작 ${verified.length}편(→)과 첫 공개일까지 같은 IP의 웹툰이 나온 드라마 ${shared.length}편(↔)을 모았습니다.`,
    ) +
    filters(
      `<label>제목 · 작가<input type="search" name="q" placeholder="작품 검색" value="${esc(val("q"))}"></label>` +
        select("scope", "조사 범위", Object.keys(archiveScopes)) +
        [
          ["day", "연도"],
          ["platform", "웹툰 플랫폼"],
          ["channel", "방송사 · OTT"],
          ["genre", "장르"],
          ["format", "유형"],
        ]
          .map(([k, t]) =>
            select(k, t, [
              "",
              ...uniq(
                all.flatMap((x) => k === "channel" ? x[k].split(", ") : k === "platform" ? platformOf(x) : x[k]),
              ),
            ]),
          )
          .join("") +
        select("seq", "시즌", ["", "첫 시즌", "후속 시즌"]),
    ) +
    '<div id="results"></div>';
  bind(() => {
    const scope = Object.hasOwn(archiveScopes, val("scope")) ? val("scope") : "웹툰 전체";
    const q = searchKey(val("q"));
    const data = archiveScopes[scope].filter(
      (r) =>
        (!q || [r.title, r.drama, r.author, r.original, r.english, r.cast, r.webtoon_title, r.source_type, r.source_author, r.search_alias]
          .some((value) => searchKey(value).includes(q))) &&
        (!val("platform") || platformOf(r) === val("platform")) &&
        ["day", "genre", "format"].every(
          (k) => !val(k) || r[k] === val(k),
        ) &&
        (!val("channel") || r.channel.split(", ").includes(val("channel"))) &&
        (!val("seq") || r.season > 1 === (val("seq") === "후속 시즌")),
    );
    $("#results").innerHTML =
      `<div class="meta">${scope} ${data.length}편 · 최신순　<a href="#next">제작 소식 ↗</a></div>` +
      (data.length
        ? uniq(data.map((x) => x.day))
            .map(
              (y) =>
                `<h3 class="year">${y}</h3>` +
                rows(data.filter((x) => x.day === y)),
            )
            .join("")
        : empty("조건에 맞는 작품이 없습니다."));
  });
}
function breakdown(key, rows, split = false) {
  const map = new Map();
  for (const r of rows)
    for (const v of (split ? r[key]?.split(" / ") : [r[key]]) || [])
      if (v) map.set(v, [...(map.get(v) || []), r]);
  const list = [...map].sort((a, b) => b[1].length - a[1].length);
  return (
    list
      .map(([t, a]) => bar(t, a.length, list[0][1].length, a.length + "편"))
      .join("") +
    `<small>${rows.filter((x) => x[key]).length} / ${rows.length}편 확보</small>`
  );
}
function explore() {
  const dna = page === "dna";
  const tabs = {
    dna: "영상화 특성",
    ranking: "IP 순위",
    next: "다음 영상화",
  };
  const ips = verified.filter((x) => x.season === 1);
  const tab = `<div class="tabs">${Object.entries(tabs)
    .map(
      ([k, t]) =>
        `<a class="${page === k ? "active" : ""}" href="#${k}">${t}</a>`,
    )
    .join("")}</div>`;
  if (page === "next") {
    main.innerHTML =
      intro(
        "Next drama",
        tabs[page], "공식 발표와 탐색 후보를 분리합니다.",
      ) +
      tab +
        '<h3>제작 발표 기록</h3><p>〈지금 우리 학교는〉 시즌 2 · <a class="link" href="https://about.netflix.com/en/news/all-of-us-are-dead-season-2-now-in-production">넷플릭스 제작 소식 ↗</a></p><small>발표 당시 정보이며 현재 공개 상태는 재확인 중입니다.</small>' +
          empty(
            "차기 추천 보류 · 미영상화 대조군과 과거 시점의 인기도 자료가 부족합니다.",
          );
    return;
  }
  main.innerHTML =
    intro(
      dna ? "Webtoon DNA" : "IP ranking",
      tabs[page],
      dna
        ? `작가 이력과 연재 분량은 2026년 12월 13일에 선정한 네이버웹툰 ${research.pairs.all.n}쌍을 비교했습니다. 장르와 등록 회차는 현재 아카이브의 첫 시즌 기준입니다.`
        : "웹툰 원작으로 확인된 첫 시즌 기준입니다. 같은 IP의 웹툰이 있는 작품은 아카이브에서 따로 볼 수 있습니다.",
    ) +
    tab +
    (dna
      ? evidence()+`<div class="grid"><div><h3>드라마 장르 구성</h3>${breakdown("genre", ips)}</div><div><h3>원작 등록 회차</h3>${breakdown(
          "bucket",
          ips.map((r) => ({
            ...r,
            bucket: !r.count
              ? null
              : r.count < 50
                ? "50회 미만"
                : r.count < 100
                  ? "50~99회"
                  : r.count < 150
                    ? "100~149회"
                    : "150회 이상",
          })),
        )}</div></div>
<h3>등록부터 공개까지 · 평균 ${num(average)}년, 중앙값 ${num(median(velocity.map((x) => x.days)) / 365.2425)}년</h3>
<p>첫 시즌 ${ips.length}편 중 ${velocity.length}편 · 네이버 첫 회 등록일 기준 · 최초 연재일과 다를 수 있습니다.</p>
${sorted(velocity, "days")
  .map((r) =>
    bar(
      label(r),
      r.days,
      Math.max(...velocity.map((x) => x.days)),
      num(r.days / 365.2425) + "년",
      orange,
      r.id,
    ),
  )
  .join("")}
<h3>제작 발표부터 시즌 공개까지</h3>${table(
          ["드라마", "발표일", "공개일", "일수"],
          verified
            .filter((x) => x.announcement)
            .map((r) => [
              openTitle(r),
              r.announcement,
              r.release,
              num(
                (Date.parse(r.release) - Date.parse(r.announcement)) / 86400000,
              ),
            ]),
        )}
<h3>플랫폼별·연도별·장르별 소요 기간</h3>${table(
          ["구분", "표본", "평균 일수", "중앙 일수"],
          ["platform", "day", "genre"].flatMap((k) =>
            uniq(velocity.map((r) => r[k])).map((v) => {
              let a = velocity.filter((x) => x[k] === v).map((x) => x.days);
              return [v, a.length, num(mean(a)), num(median(a))];
            }),
          ),
        )}
<p>네이버웹툰 목록 ${num(report.naver)}편에는 영상화 미확인작도 있습니다. 이를 비영상화로 간주하는 회귀분석은 보류했습니다.</p>`
      : `<div class="grid"><div><h3>원작 플랫폼</h3>${breakdown("platform", ips)}<h3>참여 제작사</h3>${breakdown("producer", ips)}</div><div><h3>원작 작가 · 공동 작가 각각 집계</h3>${breakdown("author", ips, true)}</div></div>${boost()}`);
}
function method() {
  main.innerHTML = `<article>${intro("Methodology", "조사 방법과 출처", report.updated + " 기준 · 조사본")}
<p>2006년 이후 국내 실사 드라마와 웹툰의 관계를 조사합니다. 한국영상자료원 시리즈 정보 33,203행, 방송 편성표, 제작사·플랫폼 자료와 보도를 대조했습니다. 조사 편수는 전체 시장 규모를 뜻하지 않습니다.</p>
<h2>아카이브에 포함한 작품</h2>
<p><a class="link" href="#archive?scope=웹툰%20원작">웹툰 원작 ${verified.length}편 →</a> 웹툰이 원작으로 확인된 드라마입니다. 후속 시즌은 따로 세고, 여러 시즌에서 공유하는 원작 웹툰은 한 편으로 셉니다.</p>
<p><a class="link" href="#archive?scope=같은%20IP">같은 IP ${shared.length}편 ↔</a> 소설·만화·극본 등 같은 원작이나 이야기에서 출발한 웹툰이 드라마의 첫 공개일까지 나온 경우입니다. 드라마 기획에서 파생된 웹툰과 동시 기획작도 포함합니다. 작은 글씨로 원작 유형과 원작자를 표시합니다.</p>
<p>드라마의 첫 방송일과 온라인 공개일 중 빠른 날을 기준으로 삼았습니다. 같은 날 나온 웹툰도 포함합니다. 뒤늦게 나온 웹툰과 제목만 같은 작품은 기본 목록에서 뺐습니다. ‘웹툰 공개 확인’은 출처로 연재 사실을 확인할 수 있는 시점입니다. 연도나 월만 알 때는 그 기간의 마지막 날까지 드라마가 공개되지 않았거나 그날 처음 공개된 경우에만 포함합니다.</p>
<h2>검증과 결측</h2><p>웹툰 원작 집계에는 공개 여부와 원작 관계가 모두 VERIFIED인 작품을 사용합니다. 같은 IP 작품은 웹툰 공개 시점과 작품 관계를 별도로 대조해 집계합니다. 작품·시즌 파일의 ip_relation 값이 SAME_IP이면 기본 목록에 포함하며, LATER_WEBTOON은 드라마보다 늦게 연재된 작품입니다. 최초 공개일의 검증 상태는 별도입니다. 장르는 편집 분류입니다. 영문명은 검색용 병기입니다. PROVISIONAL은 추가 확인이 필요한 자료, UNVERIFIED는 조사 후보입니다. 영화와 애니메이션은 제외합니다.</p>
<p>역사 아카이브 후보 ${report.history}건을 검토했습니다. 2022년 이후 조사 ${report.recent}편 중 ${report.published}편의 공개를 확인했습니다. 미확인작은 창작으로 간주하지 않습니다. 네이버 표본 ${num(report.naver)}건은 기존 완결 목록 1~60페이지 기준입니다. 별점과 관심 수는 수집 시점 값입니다.</p>
<h2>작가 이력 조사</h2><p>작가 이력 및 연재 분량 분석은 2026년 12월 13일 조사 당시의 표본을 유지합니다. 이후 아카이브에 추가한 작품은 이 분석에 포함되지 않습니다.</p><p>2026년 12월 12일 네이버웹툰 완결 목록 1~60페이지 ${num(report.naver)}편에서 웹소설 원작자 표기가 있는 ${num(report.naver-research.catalog.n)}편을 제외했습니다. 나머지 ${num(research.catalog.n)}편과 실제 공개가 확인된 웹툰을 작품 ID로 연결했습니다. 여러 시즌은 원작 한 편으로, 서로 다른 원작은 각각 셉니다. 연결되지 않은 작품은 영상화 미확인으로 남겼습니다.</p><p>글·그림 작가 ID가 겹치는 별도 작품을 찾고, 확인작에는 네이버의 첫 등록일과 드라마 공개일을 대조했습니다. 앞선 기록을 하나 찾으면 추가 검색을 멈췄으므로 1년 이상 앞선 건수도 하한입니다. 목록의 노출 순서, 원작 표기 누락, 활동 기간, 같은 작가의 반복 등장에 따른 편향이 있습니다.</p>
<h2>비교 작품 선정</h2><p>확인작 중 현재 첫 회 등록일이 드라마 공개일보다 365일 이상 앞선 원작만 골랐습니다. 작가 수가 같고 작가 ID가 겹치지 않는 미확인작 중 작품 번호 차이가 작은 순으로 최대 네 편을 확인했습니다. 첫 회 등록일 차이가 365일 이내인 첫 작품을 한 번씩만 사용했습니다. 작품 번호는 조회 순서를 정할 때만 썼습니다. 연재 기간과 장르는 일치 조건에 포함하지 않았습니다.</p><p>두 그룹 모두 해당 원작이 등록되기 전 다른 등록작이 있는지 확인했습니다. 날짜 누락으로 판단이 어려운 쌍은 이력 집계에서만 제외했습니다. 기록이 없다는 것은 이 목록에서 더 이른 등록작을 찾지 못했다는 뜻입니다. 첫 회는 현재 공개 목록의 1번 회차 기준이며 실제 데뷔일과 다를 수 있습니다. 드라마화 미확인작에도 영상화 사례가 섞일 수 있습니다.</p>
<p>작가 수는 글·그림에 등록된 고유 ID 수입니다. 단체 계정이 하나로 잡힐 수 있습니다. 재등록·관련작 등 제외 행에서는 첫 등록일 해석에 주의가 필요한 살인자o난감·쌉니다 천리마마트·타인은 지옥이다, 후속·공동 원작인 지옥2·파이게임과 단체 계정 ‘네이버웹툰 작가’가 참여한 쌍을 뺐습니다. 공개 전 이력과 원작 등록 전 이력은 분모와 기준일이 다릅니다.</p>
<h2>작품별 시청 기록</h2><p>넷플릭스 글로벌 주간 자료는 ${report.cutoff} 종료 주까지 반영했습니다. 차트에 없는 주의 시청수는 0으로 처리하지 않습니다. TV 전국 회차표는 가구 기준 확인 전의 잠정 자료입니다.</p>
<p>닐슨 전국 가구 회차별 자료, 타 OTT 성과, 영상화 이전 인기도와 수익 자료는 미확보입니다. 시청 성과로 손익을 판정하지 않습니다. 표지는 재배포하지 않으며 메인 이미지는 가상 인물을 그린 AI 일러스트입니다.</p>
<h2>데이터 내려받기</h2>${Object.entries({
    drama_seasons: "작품·시즌",
    shared_ip: "같은 IP 웹툰 · 공개 순서와 원작 근거",
    matched_webtoons: "등록 시기와 작가 수를 맞춘 웹툰",
    release_timing: "드라마 공개 시점별 근거와 제외 사유",
    screening_evidence: "작가 ID와 드라마 공개 전 등록 근거",
    archive_review: "역사 후보 판정",
    tv_episode_ratings: "TV 전국 회차표 (잠정)",
    netflix_engagement: "넷플릭스 반기 보고서 연결 자료",
    tv_candidates: "한국어 편성 후보 (검증 전)",
    ip_economic_effects: "원작 변화 사례",
    webtoon_metrics: "원작 지표",
    creators: "작가명 색인",
    adaptation_events: "제작·공개 이력",
    webtoons: "원작·비교 후보",
    adaptation_links: "원작 연결",
    ott_performance: "주간 성과",
    sources: "출처",
    verification_logs: "검증 기록",
    leads: "위키백과 조사 후보",
    studio_review_queue: "별도 검토 목록",
  })
    .map(
      ([k, t]) =>
        `<p class="line">${t}<span><a download href="data/${k}.csv">CSV</a>　<a download href="data/${k}.json">JSON</a></span></p>`,
    )
    .join("")}
<a href="data/analysis.json">조사 현황 JSON</a> · <a href="https://www.netflix.com/tudum/top10/data/all-weeks-global.tsv">Netflix 주간 원자료</a><p class="note">후보 목록 출처는 파일의 source 열에 기록했습니다. Wikipedia 기여자 · CC BY-SA 4.0. 원문과 이미지의 권리는 각 권리자에게 있습니다.</p></article>`;
}
async function share() {
  try {
    await navigator.clipboard.writeText(location.href);
    $("output").textContent = "링크를 복사했습니다";
    setTimeout(() => ($("output").textContent = ""), 2000);
  } catch {
    popup(
      '<h3>공유 링크</h3><input readonly value="' + esc(location.href) + '">',
    );
    $("dialog input").select();
  }
}
document.addEventListener("click", (e) => {
  const target = e.target.closest("button");
  if (e.target === modal) modal.close();
  if (!target) return;
  if (target.dataset.id) detail(all.find((r) => r.id === target.dataset.id));
  if (target.id === "search") {
    location.hash = "archive?scope=비교군 포함";
    setTimeout(() => $("main input")?.focus(), 100);
  }
  if (["share", "copy"].includes(target.id)) share();
});
function render() {
  modal.close();
  const [path, query] = location.hash.slice(1).split("?");
  params = new URLSearchParams(query);
  const views = {
    home,
    archive,
    dna: explore,
    ranking: explore,
    next: explore,
    method,
  };
  page = Object.hasOwn(views, path) ? path : "home";
  $("nav").innerHTML = Object.entries(nav)
    .map(
      ([k, v]) =>
        `<a href="#${k}" class="${k === page ? "active" : ""}">${v}</a>`,
    )
    .join("");
  document.title =
    (page === "home" ? "" : (nav[page] || "조사 자료") + " · ") +
    "드라마가 되는 웹툰의 성공 방정식 | TOON TO SCREEN · databrew";
  views[page]();
  scrollTo(0, 0);
}
addEventListener("hashchange", render);
render();
