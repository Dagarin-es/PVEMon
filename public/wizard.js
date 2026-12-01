/* ───────── Asistente de formatos de correo ─────────
 * Se carga bajo demanda (index.html: wzLoad). Guía paso a paso para enseñar a la app a leer los correos de un programa de copias:
 * pegar un correo de ejemplo, señalar el nombre, el origen y las palabras de «bien» y «mal», probar y guardar. Todo local, sin IA.
 */
function wizardOpen(done){
  closeM();
  const W={step:0,raw:'',from:'',subject:'',body:'',addr:'',sg:{names:[],ok:[],fail:[],source:[]},fixed:false,task:'',taskRx:null,source:'',ok:'',fail:'',failRaw:'',fmtName:'',res:null};
  const NAMES=[T('Pegar correo'),T('Nombre'),T('Origen'),T('Va bien'),T('Falla'),T('Probar')];
  const bk=h('div',{class:'modalbk',role:'dialog','aria-modal':'true','aria-label':T('Asistente de formatos'),onclick:e=>{if(e.target===bk)close()}});BKM=bk;
  const close=()=>closeM();
  const full=()=>W.subject+'\n'+W.body;
  /* Correo con textos marcados y seleccionable con el ratón o el dedo */
  const mailBox=(text,marks,id)=>{const pre=h('div',{class:'wz-mail',id:id||null,tabindex:'0'});const pos=[];for(const m of marks){if(!m.t)continue;const i=text.indexOf(m.t);if(i>=0)pos.push([i,i+m.t.length,m.c])}pos.sort((a,b)=>a[0]-b[0]);let c=0;for(const[a,b,k]of pos){if(a<c)continue;pre.append(text.slice(c,a),h('mark',{class:k},text.slice(a,b)));c=b}pre.append(text.slice(c));return pre};
  const picked=el=>{const s=window.getSelection();if(!s||s.isCollapsed||!el)return'';const t=s.toString().replace(/\s+/g,' ').trim();return el.contains(s.anchorNode)&&el.contains(s.focusNode)?t:''};
  const chips=(list,cur,on)=>h('div',{class:'chips'},...list.map(x=>h('button',{type:'button',class:x===cur?'on':'',onclick:()=>on(x)},x)));
  const err=h('div',{class:'err'});
  const head=()=>h('div',{class:'mh'},h('div',{class:'tl'},h('b',{},T('Crear formato con el asistente'))),h('button',{type:'button','aria-label':T('Cerrar'),onclick:close},'✕'));
  const bar=()=>h('div',{class:'wz-st'},...NAMES.map((n,k)=>h('span',{class:k===W.step?'on':k<W.step?'dn':''},(k<W.step?'✓ ':(k+1)+'. ')+n)));
  const nav=(next,label,back=true)=>h('div',{class:'chips wz-nav'},back&&W.step>0?h('button',{type:'button',onclick:()=>{err.textContent='';W.step--;draw()}},T('Atrás')):null,h('button',{type:'button',class:'p',onclick:next},label));
  const pickBtn=(boxId,set)=>h('button',{type:'button',onclick:()=>{const t=picked(document.getElementById(boxId));if(!t){err.textContent=T('Selecciona primero el texto en el correo (con el ratón o el dedo), o pulsa una de las opciones.');return}err.textContent='';set(t)}},T('Usar lo que he seleccionado'));
  const ask=(q,hint)=>[h('div',{class:'wz-q'},q),h('div',{class:'mu'},hint)];
  const go=(n)=>{err.textContent='';W.step=n;draw()};

  /* 0 · pegar */
  const s0=()=>{const ta=h('textarea',{rows:9,'aria-label':T('Correo de ejemplo'),placeholder:T('Pega aquí el correo completo, con De, Asunto y el texto'),style:'width:100%;box-sizing:border-box'});ta.value=W.raw;
    return[...ask(T('Pega un correo de ejemplo'),T('Elige un correo de una copia que haya ido BIEN y pégalo entero. Se queda en tu servidor: nada sale de aquí y no se usa inteligencia artificial.')),ta,
      nav(async()=>{if(!ta.value.trim()){err.textContent=T('Pega primero el correo.');return}try{const r=await api('/mail/wizard/analyze',{method:'POST',body:{raw:ta.value}});Object.assign(W,{raw:ta.value,from:r.from,subject:r.subject,body:r.body,addr:r.addr,sg:r.suggestions});W.source=W.source||(r.suggestions.source[0]||'');W.fmtName=W.fmtName||(r.suggestions.source[0]||T('Mi programa'));go(1)}catch(x){err.textContent=x.message}},T('Empezar'),false)]};

  /* 1 · nombre */
  const s1=()=>{const fx=h('input',{type:'checkbox',...(W.fixed?{checked:true}:{}),onchange:()=>{W.fixed=fx.checked}});
    const use=async t=>{try{const r=await api('/mail/wizard/capture',{method:'POST',body:{subject:W.subject,body:W.body,selection:t}});W.task=t;W.taskRx=r.regex;if(!r.regex)W.fixed=true;draw()}catch(x){err.textContent=x.message}};
    return[...ask(T('1 de 4 · Señala el nombre de la copia'),T('Selecciona en el correo la palabra o frase que dice cómo se llama esta copia o tarea (con el ratón o el dedo) y pulsa el botón, o elige una de las sugerencias.')),
      mailBox(full(),[{t:W.task,c:'n'}],'wz-box'),pickBtn('wz-box',use),
      W.sg.names.length?h('div',{class:'mu'},T('Sugerencias:')):null,W.sg.names.length?chips(W.sg.names,W.task,use):null,
      W.task?h('div',{class:'wz-say'},T('He marcado: {0}', W.task)):null,
      W.task&&W.taskRx?h('label',{class:'wz-ck'},fx,h('span',{},T('Es siempre el mismo nombre (si el programa solo tiene una copia)'))):null,
      W.task&&!W.taskRx?h('div',{class:'mu'},T('No he podido sacar un patrón fiable de ese texto, así que se usará siempre ese nombre.')):null,
      nav(()=>{if(!W.task){err.textContent=T('Señala el nombre de la copia para continuar.');return}go(2)},T('Sí, es ese'))]};

  /* 2 · origen */
  const s2=()=>{const inp=h('input',{type:'text',value:W.source,'aria-label':T('Equipo o programa de origen'),placeholder:'NAS-Oficina',oninput:()=>{W.source=inp.value}});
    return[...ask(T('2 de 4 · ¿De qué equipo viene?'),T('Es el nombre con el que verás agrupadas sus copias en el panel (por ejemplo, el nombre del PC o del NAS). Escríbelo o elige una sugerencia.')),
      inp,W.sg.source.length?chips(W.sg.source,W.source,x=>{W.source=x;draw()}):null,
      nav(()=>{if(!W.source.trim()){err.textContent=T('Escribe el nombre del equipo.');return}go(3)},T('Sí, es ese'))]};

  /* 3 · va bien */
  const s3=()=>{const use=t=>{W.ok=t;draw()};const inp=h('input',{type:'text',value:W.ok,'aria-label':T('Palabra de copia correcta'),oninput:()=>{W.ok=inp.value}});
    return[...ask(T('3 de 4 · ¿Qué palabra indica que ha ido bien?'),T('Señala en el correo la palabra o frase que aparece cuando la copia es correcta. Los correos que la contengan contarán como copia correcta.')),
      mailBox(full(),[{t:W.task,c:'n'},{t:W.ok,c:'ok'}],'wz-box'),pickBtn('wz-box',use),
      W.sg.ok.length?chips(W.sg.ok,W.ok,use):null,h('div',{class:'mu'},T('O escríbela tú:')),inp,
      nav(()=>{if(!W.ok.trim()){err.textContent=T('Indica la palabra de «ha ido bien».');return}go(4)},T('Sí, es esa'))]};

  /* 4 · falla */
  const s4=()=>{const warn=h('div',{class:'wz-warn'});const chk=async()=>{warn.textContent='';const w=W.fail.trim();if(!w)return;try{const r=await api('/mail/wizard/word',{method:'POST',body:{subject:W.subject,body:W.body,word:w}});if(r.count)warn.textContent=T('Ojo: «{0}» sale {1} vez en tu correo de ejemplo, que es de una copia correcta. Si la usas, esa copia saldría como fallida. Elige otra palabra más concreta.', w, r.count)}catch{}};
    const use=t=>{W.fail=t;draw()};const inp=h('input',{type:'text',value:W.fail,'aria-label':T('Palabra de copia fallida'),oninput:()=>{W.fail=inp.value},onchange:chk});
    const fr=h('textarea',{rows:5,'aria-label':T('Correo de una copia fallida'),placeholder:T('Pega aquí un correo de una copia que haya fallado (opcional)'),style:'width:100%;box-sizing:border-box',onchange:()=>{W.failRaw=fr.value;draw()}});fr.value=W.failRaw;
    const fs=W.failRaw?(()=>{const m=W.failRaw.replace(/\r/g,'');return m})():'';
    setTimeout(chk,0);
    return[...ask(T('4 de 4 · ¿Qué palabra indica que ha fallado?'),T('Si tienes un correo de una copia que falló, pégalo abajo y señala la palabra. Si no, elige una habitual o escríbela. No puede aparecer en los correos que van bien.')),
      W.sg.fail.length?chips(W.sg.fail,W.fail,use):null,h('div',{class:'mu'},T('O escríbela tú:')),inp,warn,
      h('details',{class:'det',...(W.failRaw?{open:true}:{})},h('summary',{},T('Tengo un correo de una copia fallida')),fr,
        fs?mailBox(fs,[{t:W.fail,c:'er'}],'wz-box2'):null,fs?pickBtn('wz-box2',use):null),
      nav(()=>{if(!W.fail.trim()){err.textContent=T('Indica la palabra de «ha fallado».');return}go(5)},T('Probar'))]};

  /* 5 · probar y guardar */
  const buildFmt=()=>({name:W.fmtName.trim()||T('Mi programa'),fromContains:W.addr||undefined,subjectContains:W.addr?undefined:(W.subject.split(/\s+/).slice(0,2).join(' ')||undefined),ok:[W.ok.trim()],fail:[W.fail.trim()],defaultSource:W.source.trim(),...(W.fixed||!W.taskRx?{defaultTask:W.task}:{taskRegex:W.taskRx})});
  const s5=()=>{const nm=h('input',{type:'text',value:W.fmtName,'aria-label':T('Nombre del formato'),oninput:()=>{W.fmtName=nm.value}});
    const res=h('div',{class:'wz-res'},T('Probando…'));
    (async()=>{try{const smp=[{label:T('Tu correo de ejemplo'),from:W.from,subject:W.subject,body:W.body}];if(W.failRaw.trim()){const f=await api('/mail/wizard/analyze',{method:'POST',body:{raw:W.failRaw,from:W.from}});smp.push({label:T('Tu correo de fallo'),from:f.from||W.from,subject:f.subject,body:f.body})}
      const r=await api('/mail/wizard/test',{method:'POST',body:{format:buildFmt(),samples:smp}});W.res=r;const want=['ok','fail'];
      res.replaceChildren(...[h('table',{class:'wz-t'},h('thead',{},h('tr',{},...[T('Correo'),T('Lo leo como'),T('Equipo'),T('Tarea')].map(x=>h('th',{},x)))),h('tbody',{},...r.results.map((x,k)=>{const good=x.result===want[k];return h('tr',{},h('td',{},x.label),h('td',{class:good?'ok':'cr'},(good?'✓ ':'✖ ')+({ok:T('Correcta'),fail:T('Fallo'),ignored:T('Ignorado'),unknown:T('No lo reconozco')}[x.result])),h('td',{},x.source||'—'),h('td',{},x.task||'—'))}))),
        r.results[0]&&r.results[0].result!=='ok'?h('div',{class:'err'},T('Tu correo de ejemplo debería salir como correcta. Vuelve atrás y revisa el nombre y las palabras.')):null,
        r.unrecognizedFromSender?h('div',{class:'mu'},T('Hay {0} correos de este remitente sin reconocer: al guardar se volverán a leer con el formato nuevo.', r.unrecognizedFromSender)):null].filter(Boolean))}catch(x){res.replaceChildren(h('div',{class:'err'},x.message))}})();
    return[...ask(T('Prueba antes de guardar'),T('Así leería la app tus correos de ejemplo con lo que has señalado. Nada se guarda hasta que lo confirmes.')),res,h('div',{class:'mu'},T('Nombre del formato:')),nm,
      nav(async()=>{try{if(W.res&&W.res.results[0]&&W.res.results[0].result!=='ok'){err.textContent=T('El correo de ejemplo no sale como correcto: revisa los pasos anteriores.');return}const d=await api('/mail');await api('/mail/formats',{method:'PUT',body:[...(d.formats||[]),buildFmt()]});close();done&&done(T('Formato «{0}» guardado. Los correos pendientes se están leyendo de nuevo.', buildFmt().name))}catch(x){err.textContent=x.message}},T('Guardar formato'))]};

  const STEPS=[s0,s1,s2,s3,s4,s5];
  const draw=()=>{bk.replaceChildren(h('div',{class:'modal bkem wz'},head(),bar(),...STEPS[W.step](),err))};
  draw();document.body.append(bk);
}
window.wizardOpen=wizardOpen;
