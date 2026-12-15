const source = 'https://www.data.go.kr/data/15158666/openapi.do';
const version = '4.0';

const decode = s => s.replace(
  /&(?:amp|lt|gt|quot|apos);/g,
  x => ({
    '&amp;': '&',
    '&lt;': '<',
    '&gt;': '>',
    '&quot;': '"',
    '&apos;': "'"
  }[x])
);

const field = (s, n) => decode(
  (s.match(new RegExp(
    '<' + n + '(?:\\s[^>]*)?>([\\s\\S]*?)</' + n + '>',
    'i'
  ))?.[1] || '').trim()
);

const normalize = s => s.replace(/\s/g, '');

export async function onRequestGet({request, env}) {
  const reply = (data, status = 200) =>
    Response.json(data, {
      status,
      headers: {
        'Cache-Control':
          status === 200 && data.majors?.length
            ? 'public, max-age=3600'
            : 'no-store'
      }
    });

  const university = new URL(request.url)
    .searchParams.get('university')?.trim();

  if (!university || university.length > 80)
    return reply({error: '대학명 확인'}, 400);

  if (!env.DATA_GO_KR_API_KEY)
    return reply({error: '인증키 미설정'}, 503);

  try {
    const key = env.DATA_GO_KR_API_KEY;
    const majors = new Set();

    for (let page = 1; page <= 10; page++) {
      const url = new URL(
        'https://apis.data.go.kr/B340014/SchoolMajorInfoService/getSchoolMajorInfo'
      );

      url.search = new URLSearchParams({
        serviceKey: key.includes('%')
          ? decodeURIComponent(key) : key,
        pageNo: String(page),
        numOfRows: '999',
        svyYr: '2025',
        schlKrnNm: university
      });

      const response = await fetch(url, {
        signal: AbortSignal.timeout(10000)
      });

      if (!response.ok)
        throw Error('upstream');

      const xml = await response.text();
      const code = field(xml, 'resultCode');

      if (code && !['00', '0', '0000'].includes(code))
        throw Error('API error');

      const items = [...xml.matchAll(
        /<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/gi
      )].map(x => x[1]);

      for (const item of items) {
        const school = field(item, 'schlNm');
        const major = field(item, 'korMjrNm');
        const degree = field(item, 'pbnfDgriCrseDivNm');
        const status = field(item, 'schlMjrStatNm');

        if (normalize(school) !== normalize(university))
          continue;

        if (!major) continue;
        if (/폐지|폐과/.test(status)) continue;
        if (!/학사/.test(degree)) continue;
        if (/석사|박사/.test(degree)) continue;

        majors.add(major);
      }

      if (items.length < 999) break;
    }

    return reply({
      majors: [...majors].sort(
        (a, b) => a.localeCompare(b, 'ko')
      ),
      version,
      source
    });

  } catch {
    return reply({
      error: '공공데이터 조회 실패',
      version
    }, 502);
  }
}
