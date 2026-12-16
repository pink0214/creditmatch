export async function onRequestGet({ request, env }) {
  const reply = (data, status = 200) =>
    Response.json(data, {
      status,
      headers: {
        'Cache-Control': 'no-store'
      }
    });

  if (!env.DB) {
    return reply({
      error: '데이터베이스 연결 실패'
    }, 503);
  }

  try {
    const params = new URL(request.url).searchParams;

    if (params.get('test') === '1') {
      const row = await env.DB.prepare(
        'SELECT COUNT(*) AS count FROM competitions'
      ).first();

      return reply({
        connected: true,
        totalRecords: row.count,
        message: '편입이음 경쟁률 DB 연결 성공'
      });
    }

    const university = params.get('university')?.trim();
    const major = params.get('major')?.trim();
    const type = params.get('type')?.trim();
    const subtype = params.get('subtype')?.trim();
    const campus = params.get('campus')?.trim();

    if (!university) {
      return reply({
        error: '대학명을 입력해주세요.'
      }, 400);
    }

    let sql = `
      SELECT *
      FROM competitions
      WHERE university = ?
        AND verified = 1
    `;

    const values = [university];

    if (major) {
      sql += ' AND major = ?';
      values.push(major);
    }

    if (type) {
      sql += ' AND admission_type = ?';
      values.push(type);
    }

    if (subtype) {
      sql += ' AND admission_subtype = ?';
      values.push(subtype);
    }

    if (campus) {
      sql += ' AND campus = ?';
      values.push(campus);
    }

    sql += ' ORDER BY admission_year DESC LIMIT 1000';

    const { results } = await env.DB
      .prepare(sql)
      .bind(...values)
      .all();

    return reply({
      university,
      major: major || null,
      count: results.length,
      competitions: results
    });

  } catch {
    return reply({
      error: '경쟁률 데이터 조회 실패'
    }, 500);
  }
}
