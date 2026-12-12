function clean(value='') {
 return String(value).replace(/\[([^\]]+)\]\(https?:\/\/[^)]+\)/g,'$1').replace(/\[\s*(?:\.{3}|…)\s*\]/g,' ').replace(/[#*_`~|]+/g,' ').replace(/[◆◇■□●○▶▷※]+/g,' ').replace(/\s+/g,' ').trim();
}
function excerpt(value,title){
 let s=clean(value); if(title && s.startsWith(title))s=s.slice(title.length).trim();
 if(s.length<=350)return s;
 let end=Math.max(s.lastIndexOf('.',347),s.lastIndexOf('다.',347)+1); if(end>180)return s.slice(0,end+1); return s.slice(0,347).trimEnd()+'…';
}
export default async (req) => {
 const reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}});
 if(req.method!=='POST')return reply({error:'POST required'},405);
 try{
 const {university,major}=await req.json();
 if(typeof university!=='string'||!university.trim()||university.length>80||typeof major!=='string'||major.length>80)return reply({error:'대학 및 전공을 확인하세요.'},400);
 const key=process.env.TAVILY_API_KEY;if(!key)return reply({error:'TAVILY_API_KEY 설정이 필요합니다.'},503);
 const r=await fetch('https://api.tavily.com/search',{method:'POST',headers:{Authorization:`Bearer ${key}`,'Content-Type':'application/json'},body:JSON.stringify({query:`${university} ${major} 일반편입 편입생 전적대학 학점 인정 전공학점 졸업 후기 학사 규정 -학점은행제 -교육원 -광고`,search_depth:'basic',max_results:12,include_answer:false,include_raw_content:false}),signal:AbortSignal.timeout(18000)});
 if(!r.ok)return reply({error:r.status===429?'검색 한도에 도달했습니다.':'검색 서비스 오류 ('+r.status+')'},502);
 const d=await r.json();
 const unwanted=/학점\s*은행제|학은제|교육원|수강\s*상담|상담\s*문의|수강생\s*모집|광고\s*문의/;
 const seen=new Set(); const results=[];
 for(const x of d.results||[]){
 const title=clean(x.title),body=clean(x.content); if(unwanted.test(title)||unwanted.test(body))continue;
 if(!/편입|전적대/.test(title+' '+body)||!/학점|졸업|학기/.test(title+' '+body))continue;
 let url;try{url=new URL(x.url);if(!['http:','https:'].includes(url.protocol))continue;}catch{continue;}
 const id=url.origin+url.pathname+url.search;if(seen.has(id))continue;seen.add(id);
 const content=excerpt(body,title);if(!content)continue;
 const official=/(^|\.)ac\.kr$/i.test(url.hostname);const target=university.replace(/\s/g,'');const short=target.replace(/대학교$/,'대');const text=(title+' '+body).replace(/\s/g,'');
 const match=text.includes(target)||text.includes(short);if(!match)continue;
 results.push({title,url:url.href,content,rank:(official?2:0)+Number(x.score||0)});
 }
 results.sort((a,b)=>b.rank-a.rank);
 return reply({results:results.slice(0,8).map(({rank,...x})=>x),summary:'관련 공개 자료의 짧은 발췌문입니다. 실제 인정 학점과 졸업 기간은 원문과 대학 규정에서 확인해야 합니다.'});
 }catch{return reply({error:'검색 요청을 처리하지 못했습니다.'},502)}
};
