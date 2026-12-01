/* ───────── Seguridad · CrowdSec (solo PVEMon, solo administradores) ─────────
 * Se carga bajo demanda (index.html: secLoad). Usa los helpers globales de index.html (h, api, T, shell, ago, route…).
 */
let CSR='24h',CSQ='',CSF='todos';
const csDur=s=>s<=0?'—':s<90?T('{0} s', s):s<5400?T('{0} min', Math.round(s/60)):s<172800?T('{0} h', (s/3600).toFixed(1).replace('.',DEC).replace(/[.,]0$/,'')):T('{0} d', Math.round(s/86400));
const csN=n=>(n==null?'—':n.toLocaleString(LOC));
const csTipo=t=>({ban:T('Bloqueo'),captcha:T('Captcha'),throttle:T('Limitar')}[t]||t);
const csOrig=o=>({crowdsec:T('Detectada aquí'),cscli:T('Manual')}[o]||o);

/* Gráfico de barras: bloqueos nuevos por hora (el hueco de horas sin datos se rellena con ceros) */
function csChart(hours){
  const now=Math.floor(Date.now()/1000),cur=Math.floor(now/3600)*3600,n=CSR==='24h'?24:CSR==='7d'?168:720,map=new Map(hours.map(x=>[x.h,x]));
  const pts=[];for(let i=n-1;i>=0;i--){const t=cur-i*3600;pts.push({t,n:(map.get(t)||{}).n||0})}
  const buckets=CSR==='30d'?24:1,pp=[];for(let i=0;i<pts.length;i+=buckets){const g=pts.slice(i,i+buckets);pp.push({t:g[0].t,n:g.reduce((s,x)=>s+x.n,0),span:buckets})}
  const max=Math.max(1,...pp.map(x=>x.n)),W=640,Hh=150,bw=W/pp.length;
  const sv=h('div',{class:'cs-chart'});
  sv.innerHTML='<svg viewBox="0 0 '+W+' '+(Hh+22)+'" role="img" aria-label="'+T('Bloqueos nuevos por hora')+'" preserveAspectRatio="none">'+
    [0,.5,1].map(f=>'<line x1="0" x2="'+W+'" y1="'+(Hh-f*Hh)+'" y2="'+(Hh-f*Hh)+'" class="g"/>').join('')+
    pp.map((x,i)=>{const bh=x.n?Math.max(2,x.n/max*(Hh-6)):0;return '<rect x="'+(i*bw+bw*.12).toFixed(1)+'" y="'+(Hh-bh).toFixed(1)+'" width="'+(bw*.76).toFixed(1)+'" height="'+bh.toFixed(1)+'" rx="2" data-i="'+i+'"><title>'+new Date(x.t*1000).toLocaleString(LOC,{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'})+' · '+x.n+'</title></rect>'}).join('')+
    '</svg>';
  const lab=h('div',{class:'cs-ax mu'},h('span',{},CSR==='24h'?T('hace 24 h'):CSR==='7d'?T('hace 7 d'):T('hace 30 d')),h('span',{},T('máx. {0} por {1}', max, CSR==='30d'?T('día'):T('hora'))),h('span',{},T('ahora')));
  return h('div',{},sv,lab)
}

function csCfgCard(cfg,after){
  const msg=h('div',{class:'mu'}),F={};
  const inp=(k,t,v,extra={})=>(F[k]=h('input',{type:t,value:v??'',autocomplete:'off',...extra}));
  const url=inp('url','text',cfg.url,{placeholder:'http://192.168.1.10:8080',inputmode:'url'});
  const key=inp('key','password',cfg.hasKey?'':'',{placeholder:cfg.hasKey?T('•••• guardada (déjala en blanco para no cambiarla)'):T('Clave del bouncer'),autocomplete:'new-password'});
  const sel=(k,opts,v)=>(F[k]=h('select',{},...opts.map(([a,b])=>h('option',{value:a,...(String(a)===String(v)?{selected:true}:{})},b))));
  const every=sel('every',[1,2,5,10,15].map(m=>[m,T('{0} min', m)]),cfg.decisionsEvery),days=sel('days',[7,30,60,90].map(d=>[d,T('{0} días', d)]),cfg.historyDays);
  const own=inp('own','text',cfg.ownIps,{placeholder:T('Tu IP pública, p. ej. 88.1.2.3 (la LAN ya cuenta siempre)')});
  const spike=inp('spike','number',cfg.spikeCount,{min:1,max:10000,style:'width:90px'}),spmin=inp('spmin','number',cfg.spikeMinutes,{min:1,max:120,style:'width:90px'});
  const en=h('input',{type:'checkbox',...(cfg.enabled?{checked:true}:{})});
  const AL=[['down',T('CrowdSec no responde (crítica, a los 3 min)')],['spike',T('Pico de bloqueos')],['self',T('Se bloquea una IP propia (crítica)')],['scenario',T('Aparece un motivo de bloqueo nuevo')],['nodata',T('Sin datos recientes o clave no válida')]];
  const al=Object.fromEntries(AL.map(([k])=>[k,h('input',{type:'checkbox',...(cfg.alerts[k]?{checked:true}:{})})]));
  const read=()=>({enabled:en.checked,url:url.value.trim(),...(key.value.trim()?{key:key.value.trim()}:{}),decisionsEvery:+every.value,historyDays:+days.value,ownIps:own.value.trim(),spikeCount:+spike.value||15,spikeMinutes:+spmin.value||10,alerts:Object.fromEntries(AL.map(([k])=>[k,al[k].checked]))});
  const row=(l,...c)=>h('label',{class:'cs-f'},h('span',{},l),...c);
  return h('details',{class:'card cs-cfg',...(cfg.url?{}:{open:true})},h('summary',{},h('b',{},T('Conexión y avisos'))),
    h('div',{class:'mu'},T('La clave del bouncer solo permite leer. Se guarda cifrada y no se vuelve a mostrar. Créala en CrowdSec con «cscli bouncers add pvemon».')),
    h('label',{class:'cs-f cs-sw'},en,h('span',{},T('Vigilar CrowdSec'))),
    row(T('Dirección de la API local'),url),row(T('Clave del bouncer'),key),
    row(T('Consultar bloqueos cada'),every),row(T('Guardar historial'),days),row(T('IPs propias'),own),
    h('div',{class:'mu',style:'margin-top:8px'},T('Una consulta de bloqueos son unos pocos KB. La lista de la comunidad (unos 15 000 bloqueos) pesa varios MB: solo se cuenta una vez cada 6 horas.')),
    h('b',{style:'display:block;margin-top:12px'},T('Avisar de')),
    ...AL.map(([k,l])=>h('label',{class:'cs-f cs-sw'},al[k],h('span',{},l))),
    h('div',{class:'cs-f'},h('span',{},T('Pico: más de')),spike,h('span',{class:'mu'},T('IPs nuevas en')),spmin,h('span',{class:'mu'},T('min'))),
    h('div',{class:'cs-bt'},
      h('button',{type:'button',onclick:async()=>{msg.className='mu';msg.textContent='…';try{const r=await api('/crowdsec/test',{method:'POST',body:{url:url.value.trim(),...(key.value.trim()?{key:key.value.trim()}:{})}});msg.className=r.ok?'ok':'err';msg.textContent=(r.ok?'✔ ':'✖ ')+r.message+(r.ms?' · '+r.ms+' ms':'')}catch(x){msg.className='err';msg.textContent=x.message}}},T('Probar conexión')),
      h('button',{type:'button',class:'p',onclick:async()=>{msg.className='mu';msg.textContent='…';try{await api('/crowdsec/config',{method:'PUT',body:read()});msg.className='ok';msg.textContent=T('Guardado');setTimeout(after,600)}catch(x){msg.className='err';msg.textContent=x.message}}},T('Guardar'))),msg)
}

async function seguridadScr(){
  clearInterval(timer);
  const [d,cfg]=await Promise.all([api('/crowdsec'),api('/crowdsec/config')]);
  const up=d.status.up,configured=d.configured&&d.enabled;
  const state=!configured?['wa',T('Sin configurar')]:up===false?['cr',T('CrowdSec no responde')]:d.status.keyOk===false?['cr',T('Clave no válida')]:up?['ok',T('Funcionando')]:['wa',T('Comprobando…')];
  const metric=(v,l,s)=>h('div',{class:'cs-m'},h('div',{class:'cs-v'},v),h('div',{class:'mu'},l),s?h('div',{class:'mu cs-s'},s):null);
  const act=d.events.active;
  const head=h('div',{class:'card cs-head'},h('div',{class:'cs-t'},h('b',{},'CrowdSec'),h('span',{class:'pill '+state[0]},(state[0]==='ok'?'● ':state[0]==='cr'?'▲ ':'')+state[1]),
    configured?h('button',{type:'button',class:'cs-rf',title:T('Consultar ahora'),onclick:async e=>{e.target.disabled=true;try{await api('/crowdsec/refresh',{method:'POST'})}catch{}route()}},T('Actualizar')):null),
    d.status.dataAt?h('div',{class:'mu'},T('Última consulta {0}', ago(d.status.dataAt))+' · '+d.polling.ms+' ms · '+d.polling.kb+' KB · '+T('cada {0} min', d.polling.everyMin)):null,
    d.status.dataError&&configured?h('div',{class:'err'},d.status.dataError):null);
  const kpis=configured?h('div',{class:'cs-ms'},
    metric(csN(d.total),T('IPs bloqueadas ahora'),T('{0} nuevas en 24 h', csN(d.new24h))),
    metric(csN(d.capi&&d.capi.count),T('Lista de la comunidad'),d.capi?T('contada {0}', ago(d.capi.at)):T('pendiente')),
    metric(d.last?d.last.ip:'—',T('Último bloqueo'),d.last?d.last.scenario+' · '+ago(d.last.ts):T('desde que se abrió PVEMon'))):null;
  const alerts=act.length||d.events.recent.length?h('div',{class:'card'},h('b',{},T('Avisos de seguridad')),...act.map(a=>h('div',{class:'row'},h('span',{class:'dot '+(a.severity==='critical'?'cr':'wa')}),h('div',{class:'grow'},h('div',{},a.title),h('div',{class:'mu'},a.text),h('div',{class:'mu'},T('desde {0}', ago(a.start)))))),
    ...(d.events.recent.slice(0,5).map(a=>h('div',{class:'row'},h('span',{class:'dot ok'}),h('div',{class:'grow'},h('div',{},a.title),h('div',{class:'mu'},T('resuelto {0}', ago(a.end)))))))):null;
  const chart=configured?h('div',{class:'card'},h('div',{class:'cs-t'},h('b',{},T('Bloqueos nuevos por hora')),h('div',{class:'tg',role:'tablist'},...[['24h','24 h'],['7d',T('7 d')],['30d',T('30 d')]].map(([k,l])=>h('button',{type:'button',role:'tab','aria-selected':String(CSR===k),class:CSR===k?'on':'',onclick:()=>{CSR=k;route()}},l)))),
    d.hours.length<2?h('div',{class:'mu'},T('El historial empieza a llenarse desde ahora: vuelve dentro de unas horas.')):null,csChart(d.hours)):null;
  const maxS=Math.max(1,...d.scenarios.map(x=>x.count));
  const scen=configured?h('div',{class:'card'},h('b',{},T('Por qué se bloquea')),...(d.scenarios.length?d.scenarios.slice(0,10).map(x=>h('div',{class:'cs-bar'+(CSF===x.name?' on':''),role:'button',tabindex:'0',title:T('Filtrar la tabla por este motivo'),onclick:()=>{CSF=CSF===x.name?'todos':x.name;route()}},h('span',{class:'n'},x.name),h('span',{class:'bar'},h('i',{style:'width:'+Math.max(3,x.count/maxS*100)+'%'})),h('span',{class:'q'},x.count))):[h('div',{class:'mu'},T('Ahora mismo no hay bloqueos.'))])):null;
  const search=h('input',{type:'search',class:'cs-q',placeholder:T('Buscar IP o motivo'),value:CSQ,'aria-label':T('Buscar IP o motivo'),oninput:e=>{CSQ=e.target.value;const t=document.getElementById('cs-tb');if(t)t.replaceWith(tbl())}});
  const tbl=()=>{const t=h('div',{class:'cs-tbl',id:'cs-tb'});const r2=d.decisions.filter(x=>(CSF==='todos'||x.scenario===CSF)&&(!CSQ.trim()||x.ip.toLowerCase().includes(CSQ.trim().toLowerCase())||x.scenario.toLowerCase().includes(CSQ.trim().toLowerCase())));
    t.append(h('div',{class:'mu cs-cnt'},T('{0} de {1}', Math.min(r2.length,200), csN(d.total))+(CSF!=='todos'?' · '+CSF:'')),h('table',{},h('thead',{},h('tr',{},...[T('IP'),T('Motivo'),T('Tipo'),T('Queda'),T('Origen')].map(x=>h('th',{},x)))),h('tbody',{},...r2.slice(0,200).map(x=>h('tr',{},h('td',{class:'ip'},x.ip),h('td',{},x.scenario),h('td',{},csTipo(x.type)),h('td',{},csDur(x.remaining)),h('td',{},csOrig(x.origin)))))));return t};
  const ips=configured?h('div',{class:'card'},h('div',{class:'cs-t'},h('b',{},T('IPs bloqueadas')),CSF!=='todos'?h('button',{type:'button',onclick:()=>{CSF='todos';route()}},T('Quitar filtro')):null),search,d.total?tbl():h('div',{class:'mu'},T('No hay IPs bloqueadas por tu CrowdSec ahora mismo.')),
    d.total>1000?h('div',{class:'mu'},T('Se muestran las 1000 con más tiempo restante.')):null):null;
  shell(T('Seguridad'),true,head,alerts,kpis,chart,scen,ips,csCfgCard(cfg,()=>route()));
  timer=setInterval(()=>{const ae=document.activeElement;if(document.hidden||(ae&&/^(INPUT|SELECT|TEXTAREA)$/.test(ae.tagName))||document.querySelector('details[open]'))return;seguridadScr().catch(()=>{})},60000);
}
window.seguridadScr=seguridadScr;
