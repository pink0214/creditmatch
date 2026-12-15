const source = 'https://www.data.go.kr/data/15158666/openapi.do';
const version = '3.0-diagnostic';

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

export async function onRequestGet({request, env}) {
  const reply = (data, status = 200) =>
    Response.json(data, {
      status,
      headers: {
        'Cache-Control': 'no-store'
      }
    });

  const params = new URL(request.url).searchParams;
  const university = params.get('university')?.trim();
  const debug = params.get('debug') === '1';

  if (!university || university.length > 80)
    return reply({error: '대학명 확인', version}, 400);

  if (!env.DATA_GO_KR_API_KEY)
    return reply({error: '인증키 미설정', version}, 503);

  try {
    const key = env.DATA_GO_KR_API_KEY;
    const majors = new Set();
    const diagnostics = [];

    for (let page = 1; page <= (debug ? 1 : 5); page++) {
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

      const xml = await response.text();

      const code = field(xml, 'resultCode');
      const totalCount = field(xml, 'totalCount');

      const items = [...xml.matchAll(
        /<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/gi
      )].map(x => x[1]);

      const fields = [...new Set(
        [...xml.matchAll(/<([a-zA-Z_][\w:.-]*)\b[^>]*>/g)]
          .map(x => x[1])
      )];

      if (debug) {
        const samples = items.slice(0, 3).map(item => {
          const result = {};

          for (const name of fields) {
            if (/key|token|secret|password|auth|url/i.test(name))
              continue;

            const value = field(item, name);

            if (value && !value.includes('<')) {
              result[name] = value
                .split(key).join('[REDACTED]')
                .slice(0, 150);
            }
          }

          return result;
        });

        diagnostics.push({
          page,
          httpStatus: response.status,
          resultCode: code,
          totalCount,
          itemCount: items.length,
          xmlFields: fields,
          samples
        });

        return reply({
          version,
          university,
          diagnostics,
          source
        });
      }

      if (!response.ok)
        throw Error('upstream');

      if (code && !['00', '0', '0000'].includes(code))
        throw Error('API error');

      for (const item of items) {
        const school = field(item, 'SCHL_NM');
        const major = field(item, 'SCSBJT_NM');
        const degree = field(item, 'DEG_CRSE_CRS_NM');
        const status = field(item, 'SCSBJT_STTS_NM');

        if (
          school.replace(/\s/g, '') !==
            university.replace(/\s/g, '') ||
          !major ||
          /폐지|폐과/.test(status) ||
          !/^학사$/.test(degree)
        ) continue;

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
