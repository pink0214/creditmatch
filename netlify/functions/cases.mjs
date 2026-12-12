export default async (req) => {
 const reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}});
 if(req.method!=='POST')return reply({error:'POST required'},405);
 try{
 const {university,major}=await req.json();
 if(typeof university!=='string'||!university.trim()||university.length>80||typeof major!=='string'||major.length>80)return reply({error:'대학 및 전공을 확인하세요.'},400);
 const key=process.env.TAVILY_API_KEY;if(!key)return reply({error:'TAVILY_API_KEY 설정이 필요합니다.'},503);
 const r=await fetch('https://api.tavily.com/search',{method:'POST',headers:{Authorization:`Bearer ${key}`,'Content-Type':'application/json'},body:JSON.stringify({query:`${university} ${major} 편입생 전적대 학점 인정 졸업 학기 실제 후기 블로그`,search_depth:'basic',max_results:8,include_answer:false,include_raw_content:false}),signal:AbortSignal.timeout(18000)});
 if(!r.ok)return reply({error:r.status===429?'검색 한도에 도달했습니다.':'검색 서비스 오류 ('+r.status+')'},502);
 const d=await r.json();return reply({results:(d.results||[]).map(x=>({title:x.title,url:x.url,content:x.content})),summary:'검색 결과의 발췌문입니다. 실제 인정 학점과 졸업 기간은 원문에서 확인해야 합니다.'});
 }catch{return reply({error:'검색 요청을 처리하지 못했습니다.'},502)}
};
