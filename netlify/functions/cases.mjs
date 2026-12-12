const schools = [
  ['서울대','snu.ac.kr','snunews.com','대학신문'],
  ['성균관대','skku.edu','skku.ac.kr','skkuw.com','성대신문'],
  ['서강대','sogang.ac.kr','sgunews.com','서강학보'],
  ['연세대','yonsei.ac.kr','chunchu.yonsei.ac.kr','연세춘추'],
  ['고려대','korea.ac.kr','kunews.ac.kr','고대신문'],
  ['한양대','hanyang.ac.kr','hynews.ac.kr','한대신문'],
  ['중앙대','cau.ac.kr','news.cauon.net','중대신문'],
  ['경희대','khu.ac.kr','khunews.co.kr','대학주보'],
  ['이화여대','ewha.ac.kr','inews.ewha.ac.kr','이대학보'],
  ['한국외대','hufs.ac.kr','외대학보'],
  ['건국대','konkuk.ac.kr','건대신문'],
  ['동국대','dongguk.edu','동대신문'],
  ['홍익대','hongik.ac.kr','홍대신문'],
  ['명지대','mju.ac.kr','명대신문']
];

const blocked = [
  'namu.wiki',
  'wikipedia.org',
  'koreawiki.net',
  'linkareer.com',
  'wevity.com',
  'thinkcontest.com',
  'campuspick.com',
  'all-con.co.kr',
  'contestkorea.com',
  'detizen.com',
  'kimyoung.co.kr',
  'hackers.com',
  'megastudy.net',
  'univtransfer.com'
];

const hostIs = (h,d) =>
  h === d || h.endsWith('.' + d);

const compact = s =>
  String(s || '').replace(/\s/g,'').toLowerCase();

const schoolKey = s =>
  compact(s)
    .replace(/대학교/g,'대')
    .replace(/여자대/g,'여대')
    .replace(/^snu$/,'서울대');

const clean = s =>
  String(s || '')
    .replace(/\[([^\]]+)\]\(https?:\/\/[^)]+\)/g,'$1')
    .replace(/\[\s*(?:\.{3}|…)\s*\]/g,' ')
    .replace(/[#*_`~|◆◇■□●○▶▷※]+/g,' ')
    .replace(/\s+/g,' ')
    .trim();

const ad = /학점\s*은행제|학은제|교육원|편입\s*학원|편입\s*인강|김영편입|해커스편입|편입\s*컨설팅|수강\s*상담|무료\s*상담|수강생\s*모집|원고료|협찬|스폰서|광고|제휴\s*마케팅|추천인|수강료|대외활동|공모전|서포터즈|홍보대사|기자단\s*모집/;

const credit = /학점\s*인정|인정\s*학점|학점.{0,12}인정|인정받|전적대.{0,10}학점|추가\s*학기|초과\s*학기|졸업.{0,12}(학기|학점)|[0-9]+\s*학기.{0,8}졸업/;

const personal = /저는|제가|제 경우|내 경우|받았|받았습니다|인정됐|인정받았|편입했|편입했다|수강했|졸업했|다녔|다니고 있/;

export function filterResults(items, university, major) {
  const target = schoolKey(university);
  const m = compact(major).replace(/학과$|학부$|전공$/,'');
  const own = schools.find(s => s[0] === target);
  const seen = new Set();
  const out = [];

  for (const x of items || []) {
    const title = clean(x.title);
    const body = clean(x.content);
    const text = title + ' ' + body;

    let u;

    try {
      u = new URL(x.url);
    } catch {
      continue;
    }

    const h = u.hostname.toLowerCase();

    if (
      !['https:','http:'].includes(u.protocol) ||
      blocked.some(d => hostIs(h,d)) ||
      ad.test(text)
    ) continue;

    if (
      /모집\s*요강|전형\s*요강|입학전형|경쟁률|합격자\s*발표|편입\s*공부법|편입\s*준비|합격\s*후기|합격\s*수기/.test(title)
    ) continue;

    const foreign = schools.some(s =>
      s[0] !== target &&
      s.slice(1).some(v =>
        v.includes('.')
          ? hostIs(h,v)
          : title.includes(v)
      )
    );

    if (foreign) continue;

    const official = !!own &&
      own.slice(1).some(v =>
        v.includes('.') && hostIs(h,v)
      );

    const institutional =
      /(^|\.)ac\.kr$|(^|\.)edu$/.test(h) ||
      /학보|대학신문|대신문|대학주보/.test(title);

    if (institutional && !official) continue;

    const t = schoolKey(title);
    const b = schoolKey(body);

    if (
      !t.includes(target) &&
      !b.includes(target) &&
      !official
    ) continue;

    if (
      !/편입|전적대/.test(text) ||
      !credit.test(text)
    ) continue;

    if (
      m &&
      !compact(text).includes(m) &&
      !official
    ) continue;

    const first = personal.test(text);

    const review =
      /후기|경험담|경험기/.test(title);

    const qa =
      /질문|궁금|문의|알려주|가능할까요/.test(text);

    if (
      !official &&
      !t.includes(target) &&
      !new RegExp(
        target.replace(/[.*+?^${}()|[\]\\]/g,'\\$&') +
        '.{0,20}편입|편입.{0,20}' +
        target.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')
      ).test(b)
    ) continue;

    if (
      !official &&
      !first &&
      !review &&
      !qa
    ) continue;

    if (
      official &&
      !first &&
      !review &&
      !/학점|졸업/.test(title)
    ) continue;

    const id = u.origin + u.pathname + u.search;

    if (seen.has(id)) continue;
    seen.add(id);

    let content = body.startsWith(title)
      ? body.slice(title.length).trim()
      : body;

    if (!content) continue;

    if (content.length > 350) {
      content = content.slice(0,347).trimEnd() + '…';
    }

    const tier =
      first && !official ? 3 :
      review && !official ? 2 :
      qa && !official ? 1 : 0;

    out.push({
      title,
      content,
      url: u.href,
      rank:
        tier * 100 +
        Number(x.score || 0) +
        (/\d+\s*(학점|학기)/.test(text) ? 5 : 0)
    });
  }

  return out
    .sort((a,b) => b.rank - a.rank)
    .slice(0,8)
    .map(({rank,...x}) => x);
}

export default async req => {
  const reply = (data,status = 200) =>
    new Response(JSON.stringify(data),{
      status,
      headers:{
        'Content-Type':'application/json; charset=utf-8',
        'Cache-Control':'no-store'
      }
    });

  if (req.method !== 'POST') {
    return reply({error:'POST required'},405);
  }

  try {
    const {university,major} = await req.json();

    if (
      typeof university !== 'string' ||
      !university.trim() ||
      university.length > 80 ||
      typeof major !== 'string' ||
      !major.trim() ||
      major.length > 80
    ) {
      return reply({
        error:'대학 및 전공을 입력하세요.'
      },400);
    }

    const key = process.env.TAVILY_API_KEY;

    if (!key) {
      return reply({
        error:'API 키 설정이 필요합니다.'
      },503);
    }

    const r = await fetch(
      'https://api.tavily.com/search',
      {
        method:'POST',
        headers:{
          Authorization:`Bearer ${key}`,
          'Content-Type':'application/json'
        },
        body:JSON.stringify({
          query:`${schoolKey(university)} ${major} ${schoolKey(university)==='서울대'?'학사편입':'편입생'} 실제 학점 인정 후기 전적대 인정받은 학점 추가 학기 졸업 경험담`,
          search_depth:'basic',
          max_results:20,
          include_answer:false,
          include_raw_content:false,
          exclude_domains:blocked
        }),
        signal:AbortSignal.timeout(18000)
      }
    );

    if (!r.ok) {
      return reply({
        error:'검색 서비스 오류 ('+r.status+')'
      },502);
    }

    const d = await r.json();

    const results = filterResults(
      d.results,
      university,
      major
    );

    return reply({
      results,
      summary:results.length
        ? '실제 경험담을 우선 표시합니다. 인정 학점은 개인마다 다를 수 있습니다.'
        : '현재 공개된 자료에서 해당 대학 및 전공의 학점 인정 사례를 찾지 못했습니다.'
    });

  } catch {
    return reply({
      error:'검색 요청을 처리하지 못했습니다.'
    },502);
  }
};
