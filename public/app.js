{
const $=s=>document.querySelector(s);
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const url=u=>{if(!u)return "";try{const x=new URL(u,location.href);return ["http:","https:","mailto:"].includes(x.protocol)?x.href:""}catch{return ""}};
const slug=s=>String(s||"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const still=matchMedia("(prefers-reduced-motion: reduce)").matches;
const st={all:[],tag:"all",q:""};

const getJson=async()=>{
  const r=await fetch("projects.json",{cache:"no-cache"});
  if(!r.ok)throw new Error(`projects.json returned ${r.status}`);
  return r.json();
};

const getRepos=async org=>{
  if(!org)return [];
  try{
    const r=await fetch(`https://api.github.com/orgs/${encodeURIComponent(org)}/repos?per_page=100&type=public&sort=pushed`,{headers:{Accept:"application/vnd.github+json"}});
    if(!r.ok)return [];
    const d=await r.json();
    return Array.isArray(d)?d:[];
  }catch{return []}
};

const merge=(data,gh)=>{
  const org=data.github?.org||"";
  const hide=new Set((data.github?.hide||[]).map(s=>String(s).toLowerCase()));
  hide.add(`${org}.github.io`.toLowerCase());
  const map=new Map(gh.filter(r=>!r.fork&&!r.private).map(r=>[r.name.toLowerCase(),r]));
  const fromGh=r=>[...(r?.topics||[]),...(r?.language?[r.language.toLowerCase()]:[])];
  const out=(data.projects||[]).map(p=>{
    const k=String(p.repo||"").toLowerCase();
    const r=k?map.get(k):null;
    if(r)map.delete(k);
    return {
      title:p.title||p.repo||"untitled",
      desc:p.desc||r?.description||"",
      status:p.status||(r?(r.archived?"archived":"active"):""),
      tags:(p.tags&&p.tags.length?p.tags:fromGh(r)).map(String),
      repo:r?.html_url||(p.repo&&org?`https://github.com/${org}/${p.repo}`:""),
      link:p.link||r?.homepage||"",
      date:p.date||(r?.pushed_at||"").slice(0,7)
    };
  });
  for(const [k,r] of map){
    if(hide.has(k))continue;
    out.push({title:r.name,desc:r.description||"",status:r.archived?"archived":"active",tags:fromGh(r),repo:r.html_url,link:r.homepage||"",date:(r.pushed_at||"").slice(0,7)});
  }
  return out;
};

const line=(cls,text)=>{
  const d=document.createElement("div");
  if(cls)d.className=cls;
  if(text!==undefined)d.textContent=text;
  return d;
};

const type=async(site,count)=>{
  const term=$("#term");
  const who=`${site.handle||"guest"}@${site.host||"pointkelvin"}`;
  $("#winTitle").textContent=`${who}: ~`;
  term.textContent="";
  const cur=document.createElement("span");
  cur.className="cur";
  const seq=[
    ["whoami",[site.owner||site.handle||"guest"]],
    ["cat about.txt",site.about||[]],
    ["ls projects | wc -l",[String(count)]]
  ];
  for(const [cmd,outs] of seq){
    const row=line("");
    const p=document.createElement("span");
    p.className="p";
    p.textContent=`${who}:~$ `;
    const c=document.createElement("span");
    row.append(p,c,cur);
    term.append(row);
    if(still)c.textContent=cmd;
    else{for(const ch of cmd){c.textContent+=ch;await wait(38+Math.random()*50)}await wait(220)}
    for(const o of outs)term.append(line("o",o));
    if(!still)await wait(260);
  }
  const end=line("");
  const p=document.createElement("span");
  p.className="p";
  p.textContent=`${who}:~$ `;
  end.append(p,cur);
  term.append(end);
};

const chips=()=>{
  const n=new Map();
  for(const p of st.all)for(const t of p.tags)n.set(t,(n.get(t)||0)+1);
  const list=[["all",st.all.length],...[...n].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))];
  $("#chips").innerHTML=list.map(([t,c])=>`<button type="button" data-t="${esc(t)}" aria-pressed="${t===st.tag}">${t==="all"?"all":"#"+esc(t)}<b>${c}</b></button>`).join("");
};

const card=p=>{
  const repo=url(p.repo),link=url(p.link);
  return `<article class="card">
  <header><h3>${esc(p.title)}</h3>${p.status?`<span class="st st-${slug(p.status)}">${esc(p.status)}</span>`:""}</header>
  ${p.desc?`<p>${esc(p.desc)}</p>`:"<p></p>"}
  ${p.tags.length?`<ul class="tags">${p.tags.map(t=>`<li>#${esc(t)}</li>`).join("")}</ul>`:""}
  <footer><time>${esc(p.date)}</time><span>${repo?`<a href="${esc(repo)}" target="_blank" rel="noopener">repo ↗</a>`:""}${link?`<a href="${esc(link)}" target="_blank" rel="noopener">open ↗</a>`:""}</span></footer>
</article>`;
};

const render=()=>{
  const q=st.q.trim().toLowerCase();
  const show=st.all.filter(p=>(st.tag==="all"||p.tags.includes(st.tag))&&(!q||[p.title,p.desc,p.status,...p.tags].join(" ").toLowerCase().includes(q)));
  $("#grid").innerHTML=show.map(card).join("");
  const e=$("#empty");
  if(show.length){e.hidden=true;return}
  e.hidden=false;
  if(!st.all.length){e.textContent="no projects yet. add some to projects.json.";return}
  e.innerHTML=`no matches for "${esc(st.q||"#"+st.tag)}". <button type="button" id="clear">clear filters</button>`;
};

const contact=(site,org)=>{
  const items=[...(site.links||[])];
  if(org&&!items.some(l=>/github\.com/i.test(l.url||"")))items.unshift({label:"github",url:`https://github.com/${org}`});
  const ok=items.map(l=>({label:l.label,url:url(l.url),text:l.text})).filter(l=>l.url);
  const out=$("#out");
  if(!ok.length){$("#contact").hidden=true;$("#navContact").hidden=true;return}
  out.innerHTML=ok.map(l=>`<li>${esc(l.label)}: <a href="${esc(l.url)}"${l.url.startsWith("mailto:")?"":` target="_blank" rel="noopener"`}>${esc(l.text||l.url.replace(/^mailto:|^https?:\/\//,""))}</a></li>`).join("");
};

const init=async()=>{
  $("#copy").textContent=`© ${new Date().getFullYear()} Point Kelvin`;
  let data;
  try{data=await getJson()}catch(err){
    $("#term").innerHTML="";
    $("#term").append(line("err",`error: couldn't load projects.json (${err.message}). serve the folder over http, not file://`));
    render();
    return;
  }
  const site=data.site||{};
  if(site.name){$("#name").textContent=site.name;document.title=site.name;$("#copy").textContent=`© ${new Date().getFullYear()} ${site.name}`}
  if(site.tagline)$("#tagline").textContent=site.tagline;
  if(site.logo)$("#logo").textContent=site.logo;
  st.all=merge(data,[]);
  chips();render();
  contact(site,data.github?.org||"");
  const typing=type(site,st.all.length);
  const gh=await getRepos(data.github?.org);
  if(gh.length){st.all=merge(data,gh);chips();render()}
  await typing;
};

$("#chips").addEventListener("click",e=>{
  const b=e.target.closest("button");
  if(!b)return;
  st.tag=b.dataset.t;
  chips();render();
});
$("#q").addEventListener("input",e=>{st.q=e.target.value;render()});
$("#empty").addEventListener("click",e=>{
  if(e.target.id!=="clear")return;
  st.tag="all";st.q="";$("#q").value="";
  chips();render();
});
init();
}
