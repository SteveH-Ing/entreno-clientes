(function(){
  'use strict';

  /* ---------- Constantes ---------- */
  var DAY=864e5;
  var DIAS_NOMBRE=['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];
  var RUT=['a','b','c','d']; // orden de los días guardados en la pareja
  var WEIGHTED={sentadilla:"Sentadilla goblet",press:"Press de hombro",remo:"Remo con pesas",rumano:"Peso muerto rumano"};
  var RLABEL={a:"Rutina A",b:"Rutina B",c:"Rutina C",d:"Día 4",min:"Modo Mínimo"};
  var START_CFG={
    a:{panel:"p-a",mode:"normal",modo:"completo"},
    b:{panel:"p-b",mode:"normal",modo:"completo"},
    c:{panel:"p-c",mode:"normal",modo:"completo"},
    d:{panel:"p-c",mode:"circuit",rounds:4,modo:"casa"},
    min:{panel:"p-min",mode:"circuit",rounds:3,modo:"minimo"}
  };

  /* ---------- Estado ---------- */
  var auth=null, fdb=null, user=null, pid=null, pareja=null;
  var programa=null, EX={}, contentLoaded=false, contentLoading=false;
  var sessions=[], pesos={p1:{cp:{},facil:{}},p2:{cp:{},facil:{}}};
  var names={p1:'',p2:''}, PEOPLE=['p1'], dias=[1,3,5,6];
  var acceso=false;
  var unsubUser=null, unsubs=[];

  function $(id){return document.getElementById(id);}
  function el(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;}
  function ms(ts){ return ts && typeof ts.toMillis==='function' ? ts.toMillis() : 0; }
  function fechaLarga(t){ return new Date(t).toLocaleDateString('es',{day:'numeric',month:'long',year:'numeric'}); }
  function setMsg(node,text,isErr){ if(!node) return; node.textContent=text||''; node.classList.toggle('msg-err',!!isErr); }

  /* ---------- Pantallas ---------- */
  var SCREENS=['loading','setup','auth','onboard','pay'];
  function screen(name){ SCREENS.forEach(function(s){ $('scr-'+s).hidden=(s!==name); }); }
  function sections(opts){
    $('app-main').hidden=!opts.app;
    $('sec-info').hidden=!opts.app;
    $('sec-log').hidden=!opts.data;
    $('sec-weights').hidden=!opts.data;
    $('sec-acct').hidden=!opts.data;
    $('weekcard').hidden=!opts.data;
    if(!opts.data) $('plan-banner').hidden=true;
  }

  /* ---------- API del servidor ---------- */
  function api(nombre,cuerpo){
    if(!user) return Promise.reject(new Error('Iniciá sesión para continuar.'));
    return user.getIdToken().then(function(t){
      return fetch('/api/'+nombre,{method:'POST',headers:{'content-type':'application/json','authorization':'Bearer '+t},body:JSON.stringify(cuerpo||{})});
    }).then(function(r){
      return r.json().catch(function(){return {};}).then(function(d){
        if(!r.ok) throw new Error(d.error||('Error '+r.status));
        return d;
      });
    });
  }

  /* ---------- Fechas y semanas ---------- */
  var START, MON1;
  function setStart(d){
    START=new Date(d.getFullYear(),d.getMonth(),d.getDate());
    MON1=new Date(START.getFullYear(),START.getMonth(),START.getDate()-((START.getDay()+6)%7));
  }
  setStart(new Date());
  function ymd(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
  function parseYmd(s){var p=String(s).split('-').map(Number);return new Date(p[0],p[1]-1,p[2]);}
  function dayIdx(d){var x=new Date(d.getFullYear(),d.getMonth(),d.getDate());return Math.round((x-MON1)/DAY);}
  function weekOf(d){return Math.floor(dayIdx(d)/7)+1;}
  function offs(){ return dias.map(function(d){return (d+6)%7;}); } // lunes = 0
  function startOff(){ return (START.getDay()+6)%7; }
  function target(w){ return w===1 ? offs().filter(function(o){return o>=startOff();}).length : 4; }
  function listaDias(){
    var orden=dias.slice().sort(function(a,b){return ((a+6)%7)-((b+6)%7);}).map(function(d){return DIAS_NOMBRE[d].toLowerCase();});
    return orden.length>1 ? orden.slice(0,-1).join(', ')+' y '+orden[orden.length-1] : orden.join('');
  }

  function stats(p){
    var now=new Date(), cw=weekOf(now), di=dayIdx(now), so=startOff();
    var counts=[]; for(var i=0;i<=12;i++) counts.push(0);
    sessions.forEach(function(s){
      if(s.persona!==p||!s.fecha) return;
      var d=parseYmd(s.fecha); if(d<START) return;
      var w=weekOf(d); if(w>=1&&w<=12) counts[w]++;
    });
    var done=0,due=0;
    for(var w=1;w<=Math.min(cw,12);w++){
      var t=target(w), dw=Math.min(counts[w],t), uw;
      if(w<cw) uw=t;
      else{
        var passed=offs().filter(function(o){return di>(w-1)*7+o && (w>1||o>=so);}).length;
        uw=Math.max(passed,dw);
      }
      done+=dw; due+=uw;
    }
    return {counts:counts,done:done,due:due,pct:due?Math.round(100*done/due):null,cw:cw};
  }

  function renderWeek(){
    var now=new Date(), cw=weekOf(now);
    var t=$('wk-title'), g=$('wk-goal'), c=$('wk-counts');
    if(now<START){
      var left=Math.round((START-new Date(now.getFullYear(),now.getMonth(),now.getDate()))/DAY);
      t.textContent='Empiezan el '+START.toLocaleDateString('es',{weekday:'long',day:'numeric',month:'long'});
      g.textContent=(left===1?'Falta 1 día. ':'Faltan '+left+' días. ')+'Entrenan '+listaDias()+'.';
      c.textContent=''; return;
    }
    if(cw>12){
      t.textContent='12 semanas completadas';
      g.textContent='Revisen su cumplimiento. Para un ciclo nuevo, cambien la fecha de inicio en Ajustes.';
    } else {
      t.textContent='Semana '+cw+' de 12';
      var goal = cw===1 && target(1)<4 ? 'Rango base. Esta primera semana la meta es aparecer '+target(1)+(target(1)===1?' vez.':' veces.')
        : cw<=4 ? 'Rango base. La meta es aparecer 4 veces por semana.'
        : cw<=8 ? 'Suban repeticiones: de 10 a 12, de 12 a 15.'
        : 'Al tope de repeticiones, suban peso y vuelvan al rango bajo.';
      if(cw===4||cw===8||cw===12) goal+=' Esta semana toca anotar los pesos.';
      g.textContent=goal;
    }
    if(cw<=12){
      c.textContent='Esta semana: '+PEOPLE.map(function(p){return names[p]+' '+Math.min(stats(p).counts[cw],99)+'/'+target(cw);}).join(' · ');
    } else c.textContent='';
  }

  /* ---------- Cumplimiento ---------- */
  function renderPeople(){
    var box=$('people'); box.textContent='';
    box.style.gridTemplateColumns = PEOPLE.length===1 ? '1fr' : '';
    PEOPLE.forEach(function(p){
      var s=stats(p);
      var card=el('div','pcard');
      card.appendChild(el('div','who',names[p]));
      var pct=el('div','pct',s.pct==null?'—':s.pct+'%');
      if(s.pct!=null) pct.classList.add(s.pct>=80?'ok':'low');
      card.appendChild(pct);
      card.appendChild(el('div','sub',s.pct==null?'Aún no hay sesiones vencidas':s.done+' de '+s.due+' sesiones'));
      var strip=el('div','strip');
      for(var w=1;w<=12;w++){
        var cell=el('div','cell'); var cnt=s.counts[w], t=target(w);
        if(t>0 && w<=s.cw && !(w===s.cw && cnt===0)) cell.classList.add('l'+(cnt>=t?4:cnt));
        if(w===s.cw) cell.classList.add('cur');
        cell.appendChild(el('i'));
        cell.appendChild(el('span',null,t===0?'—':(w<=s.cw?cnt+'/'+t:'S'+w)));
        cell.title='Semana '+w+': '+cnt+' de '+t;
        strip.appendChild(cell);
      }
      card.appendChild(strip);
      box.appendChild(card);
    });
    $('days-hint').textContent='Semanas de lunes a domingo, con sesiones '+listaDias()+'. La semana en curso lleva un borde y se colorea conforme marcan.';
    $('log-status').textContent = acceso
      ? (PEOPLE.length===2 ? 'Cada cuadro es una semana. Se actualiza en vivo para los dos.' : 'Cada cuadro es una semana.')
      : 'Tu historial se queda guardado. Para seguir marcando sesiones, activá tu acceso.';
  }

  /* ---------- Pesos ---------- */
  function latest(p,ex){
    var cp=(pesos[p]&&pesos[p].cp)||{}, best=null, bk=-1;
    Object.keys(cp).forEach(function(k){ var v=cp[k]&&cp[k][ex]; if(typeof v==="number" && +k>bk){bk=+k;best=v;} });
    return best;
  }
  function cpKey(){ var w=weekOf(new Date()); if(w<4) return "0"; return String(Math.min(12,Math.floor(w/4)*4)); }
  function renderWeights(){
    var head=$('w-head'); head.textContent=''; head.appendChild(el('th',null,'Ejercicio'));
    PEOPLE.forEach(function(p){ head.appendChild(el('th',null,names[p])); });
    var body=$('w-body'); body.textContent='';
    Object.keys(WEIGHTED).forEach(function(ex){
      var tr=el('tr'); tr.appendChild(el('td',null,WEIGHTED[ex]));
      PEOPLE.forEach(function(p){
        var v=latest(p,ex), td=el('td','num',v==null?'—':v+' lb');
        if(pesos[p].facil && pesos[p].facil[ex]){ var b=el('span','easy','fácil'); b.title='Marcado como fácil el '+pesos[p].facil[ex]; td.appendChild(b); }
        tr.appendChild(td);
      });
      body.appendChild(tr);
    });
    var w=weekOf(new Date()), due=$('w-due'), parts=[];
    if(w===4||w===8||w===12){
      var missing=PEOPLE.filter(function(p){return !((pesos[p].cp||{})[String(w)]);});
      if(missing.length) parts.push('Semana '+w+': falta anotar los pesos de '+missing.map(function(p){return names[p];}).join(' y ')+'.');
    }
    var easyList=[];
    PEOPLE.forEach(function(p){ Object.keys(pesos[p].facil||{}).forEach(function(ex){ if(WEIGHTED[ex]) easyList.push(names[p]+': '+WEIGHTED[ex].toLowerCase()); }); });
    if(easyList.length) parts.push('Listo para progresar: '+easyList.join(' · ')+'.');
    due.hidden=!parts.length; due.textContent=parts.join(' ');
    $('w-open').disabled=!acceso;
    if(!acceso) $('w-editor').hidden=true;
  }

  var edPerson="p1", edVals={};
  function loadEditor(){
    if(PEOPLE.indexOf(edPerson)<0) edPerson='p1';
    var seg=$('w-seg'); seg.textContent='';
    PEOPLE.forEach(function(p){
      var b=el('button',null,names[p]); b.type='button'; b.setAttribute('aria-pressed',p===edPerson?'true':'false');
      b.addEventListener('click',function(){ edPerson=p; loadEditor(); });
      seg.appendChild(b);
    });
    seg.hidden=PEOPLE.length<2;
    edVals={}; Object.keys(WEIGHTED).forEach(function(ex){ edVals[ex]=latest(edPerson,ex); });
    var rows=$('w-rows'); rows.textContent='';
    Object.keys(WEIGHTED).forEach(function(ex){
      var r=el('div','wrow'); r.style.marginBottom='8px';
      r.appendChild(el('span','wn',WEIGHTED[ex]));
      var minus=el('button',null,'−'); minus.type='button'; minus.setAttribute('aria-label','Bajar peso de '+WEIGHTED[ex]);
      var out=el('output');
      var plus=el('button',null,'+'); plus.type='button'; plus.setAttribute('aria-label','Subir peso de '+WEIGHTED[ex]);
      function paint(){ out.textContent=edVals[ex]==null?'—':edVals[ex]+' lb'; }
      minus.addEventListener('click',function(){ if(edVals[ex]==null) return; edVals[ex]=Math.max(0,edVals[ex]-2.5); paint(); });
      plus.addEventListener('click',function(){ edVals[ex]=edVals[ex]==null?5:edVals[ex]+2.5; paint(); });
      paint(); r.appendChild(minus); r.appendChild(out); r.appendChild(plus); rows.appendChild(r);
    });
    setMsg($('w-msg'),'Aparece el último peso anotado. Si no cambió, solo toquen Guardar.');
  }
  $('w-open').addEventListener('click',function(){ var e=$('w-editor'); e.hidden=!e.hidden; if(!e.hidden) loadEditor(); });
  $('w-cancel').addEventListener('click',function(){ $('w-editor').hidden=true; });
  $('w-save').addEventListener('click',function(){
    var p=edPerson, key=cpKey(), cur=pesos[p], vals={};
    Object.keys(edVals).forEach(function(ex){ if(edVals[ex]!=null) vals[ex]=edVals[ex]; });
    var cp=JSON.parse(JSON.stringify(cur.cp||{})); cp[key]=vals;
    var facil=JSON.parse(JSON.stringify(cur.facil||{}));
    Object.keys(vals).forEach(function(ex){ var prev=latest(p,ex); if(prev!=null && vals[ex]>prev) delete facil[ex]; });
    write("pesos/"+p,{cp:cp,facil:facil},$('w-msg'),'Pesos de '+names[p]+' guardados.');
  });

  /* ---------- Escrituras ---------- */
  var queues={};
  function write(rel,data,msgEl,okText){
    if(!fdb||!pid){ setMsg(msgEl,'Entrá con tu correo para guardar.',true); return Promise.resolve(); }
    if(!acceso){ setMsg(msgEl,'Tu acceso no está activo. Activá 30 días para seguir guardando.',true); return Promise.resolve(); }
    var path='parejas/'+pid+'/'+rel;
    queues[path]=(queues[path]||Promise.resolve()).then(function(){
      return data===null ? fdb.doc(path).delete() : fdb.doc(path).set(data);
    }).then(function(){
      setMsg(msgEl,okText||'');
    }).catch(function(e){
      setMsg(msgEl, e&&e.code==="permission-denied" ? 'No se pudo guardar: tu acceso no está activo.' : 'No se pudo guardar. Revisá la conexión e intentá de nuevo.', true);
    });
    return queues[path];
  }

  /* ---------- Ajustes: nombres, inicio y días ---------- */
  function buildDiasForm(){
    var wrap=$('dias-wrap'); wrap.textContent='';
    RUT.forEach(function(k,i){
      var lab=el('label'); lab.htmlFor='d-'+k; lab.appendChild(document.createTextNode(RLABEL[k]));
      var sel=el('select'); sel.id='d-'+k;
      [1,2,3,4,5,6,0].forEach(function(d){ var o=el('option',null,DIAS_NOMBRE[d]); o.value=String(d); sel.appendChild(o); });
      sel.value=String(dias[i]);
      lab.appendChild(sel); wrap.appendChild(lab);
    });
  }
  $('set-toggle').addEventListener('click',function(){
    var f=$('set-form'); f.hidden=!f.hidden;
    if(!f.hidden){
      $('n-p1').value=names.p1; $('n-p2').value=names.p2; $('n-start').value=ymd(START);
      $('n-p2-wrap').hidden=PEOPLE.length<2;
      buildDiasForm(); setMsg($('set-msg'),'');
    }
  });
  $('set-cancel').addEventListener('click',function(){ $('set-form').hidden=true; });
  $('set-form').addEventListener('submit',function(e){
    e.preventDefault();
    var a=$('n-p1').value.trim().slice(0,24)||names.p1, b=PEOPLE.length>1?($('n-p2').value.trim().slice(0,24)||names.p2):names.p2;
    var s=$('n-start').value||ymd(START);
    var nd=RUT.map(function(k){ return Number($('d-'+k).value); });
    if(new Set(nd).size!==4){ setMsg($('set-msg'),'Elijan un día distinto para cada rutina.',true); return; }
    fdb.doc('parejas/'+pid).update({nombres:{p1:a,p2:b||''},inicio:s,dias:nd}).then(function(){
      setMsg($('set-msg'),'Ajustes guardados.'); $('set-form').hidden=true;
    }).catch(function(){ setMsg($('set-msg'),'No se pudieron guardar los ajustes.',true); });
  });

  /* ---------- Registro de sesión ---------- */
  var doneCtx=null;
  function openDone(key,finished){
    doneCtx={rutina:key,modo:START_CFG[key].modo};
    $('done-title').textContent=RLABEL[key]+(finished?' terminada':'');
    $('done-date').value=ymd(new Date());
    $('done-help').textContent = PEOPLE.length>1 ? 'Toquen su nombre para marcarla como hecha. Se guarda para los dos.' : 'Tocá tu nombre para marcarla como hecha.';
    setMsg($('done-msg'),'');
    $('done').hidden=false;
    renderDone();
    setTimeout(function(){ var b=$('done-people').querySelector('button'); if(b) b.focus(); },30);
  }
  function renderDone(){
    if(!doneCtx) return;
    var box=$('done-people'); box.textContent='';
    var date=$('done-date').value;
    var wex=[].slice.call(document.querySelectorAll('#'+START_CFG[doneCtx.rutina].panel+' li[data-ex]')).map(function(l){return l.dataset.ex;}).filter(function(ex,i,a){return WEIGHTED[ex]&&a.indexOf(ex)===i;});
    PEOPLE.forEach(function(p){
      var blk=el('div','pblock');
      var rec=sessions.filter(function(s){return s.fecha===date&&s.persona===p;})[0];
      var b=el('button','pbtn',rec?'✓ '+names[p]+' · hecha':names[p]+' · marcar como hecha');
      b.type='button'; b.setAttribute('aria-pressed',rec?'true':'false');
      if(rec && rec.rutina!==doneCtx.rutina) b.textContent='✓ '+names[p]+' · hecha ('+(RLABEL[rec.rutina]||'otra')+')';
      b.addEventListener('click',function(){
        if(!date){ setMsg($('done-msg'),'Elijan una fecha.',true); return; }
        var rel="sesiones/"+date+"_"+p;
        if(rec) write(rel,null,$('done-msg'),'Se quitó la marca de '+names[p]+'.');
        else write(rel,{fecha:date,persona:p,rutina:doneCtx.rutina,modo:doneCtx.modo},$('done-msg'),'Guardado para '+names[p]+'.');
      });
      blk.appendChild(b);
      if(rec && wex.length){
        var fc=el('div','fchips'); fc.appendChild(el('span',null,'¿Le quedó fácil?'));
        wex.forEach(function(ex){
          var on=!!(pesos[p].facil||{})[ex];
          var c=el('button','fchip',WEIGHTED[ex]); c.type='button'; c.setAttribute('aria-pressed',on?'true':'false');
          c.addEventListener('click',function(){
            var cur=pesos[p], facil=JSON.parse(JSON.stringify(cur.facil||{}));
            if(facil[ex]) delete facil[ex]; else facil[ex]=date;
            write("pesos/"+p,{cp:JSON.parse(JSON.stringify(cur.cp||{})),facil:facil},$('done-msg'),facil[ex]?'Anotado: a '+names[p]+' le quedó fácil.':'Marca quitada.');
          });
          fc.appendChild(c);
        });
        blk.appendChild(fc);
      }
      box.appendChild(blk);
    });
  }
  function closeDone(){ $('done').hidden=true; doneCtx=null; }
  $('done-date').addEventListener('change',renderDone);
  $('done-close').addEventListener('click',closeDone);
  $('done').addEventListener('click',function(e){ if(e.target===$('done')) closeDone(); });
  document.addEventListener('keydown',function(e){ if(e.key==='Escape' && !$('done').hidden) closeDone(); });

  /* ---------- Rutinas (contenido protegido) ---------- */
  function lis(a){ var f=document.createDocumentFragment(); (a||[]).forEach(function(x){ f.appendChild(el('li',null,x)); }); return f; }
  function panelHead(r){
    var h=el('div','panel-head'); h.appendChild(el('h2',null,r.titulo)); h.appendChild(el('span',null,r.duracion||'')); return h;
  }
  function panelActions(k,label){
    var a=el('div','actions');
    var s=el('button','btn primary',label); s.type='button'; s.addEventListener('click',function(){ startGuide(k); });
    var m=el('button','btn','Marcar como hecha'); m.type='button'; m.addEventListener('click',function(){ openDone(k,false); });
    a.appendChild(s); a.appendChild(m); return a;
  }
  var rowN=0;
  function exerciseItem(it){
    var li=el('li',it.tipo||null);
    li.dataset.ex=it.ex; li.dataset.sets=String(it.n||1);
    if(it.rest) li.dataset.rest=String(it.rest);
    if(it.circ) li.dataset.circ=it.circ;
    var btn=el('button','row'); btn.type='button';
    btn.appendChild(el('span','name',it.name));
    btn.appendChild(el('span','note',it.note||''));
    var sets=el('span','sets',it.sets); if(it.small) sets.appendChild(el('small',null,it.small));
    btn.appendChild(sets);
    btn.insertAdjacentHTML('beforeend','<svg class="chev" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M5 8l5 5 5-5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>');
    li.appendChild(btn);
    var d=EX[it.ex];
    if(d){
      rowN++; var id='how-'+rowN;
      btn.setAttribute('aria-expanded','false'); btn.setAttribute('aria-controls',id);
      var how=el('div','how'); how.id=id; how.hidden=true;
      var s1=el('div'); s1.appendChild(el('h4',null,'Cómo se hace')); var ol=el('ol'); ol.appendChild(lis(d.how)); s1.appendChild(ol);
      var s2=el('div'); s2.appendChild(el('h4',null,'Errores comunes')); var ul=el('ul','errs'); ul.appendChild(lis(d.errs)); s2.appendChild(ul);
      var vars=el('div','vars');
      var v1=el('div','var'); v1.appendChild(el('h4',null,'Más fácil')); var u1=el('ul'); u1.appendChild(lis(d.easy)); v1.appendChild(u1);
      var v2=el('div','var'); v2.appendChild(el('h4',null,'Más difícil')); var u2=el('ul'); u2.appendChild(lis(d.hard)); v2.appendChild(u2);
      vars.appendChild(v1); vars.appendChild(v2);
      var a=el('a','vid','Ver videos en YouTube ↗'); a.href='https://www.youtube.com/results?search_query='+encodeURIComponent(d.q||it.name); a.target='_blank'; a.rel='noopener';
      how.appendChild(s1); how.appendChild(s2); how.appendChild(vars); how.appendChild(a);
      li.appendChild(how);
      btn.addEventListener('click',function(){
        var open=btn.getAttribute('aria-expanded')==='true';
        btn.setAttribute('aria-expanded',open?'false':'true');
        how.hidden=open;
      });
    }
    return li;
  }
  function renderProgram(){
    EX=programa.ejercicios||{};
    ['a','b','c','min'].forEach(function(k){
      var r=programa.rutinas[k], panel=$('p-'+k); panel.textContent='';
      if(!r) return;
      panel.appendChild(panelHead(r));
      if(r.intro) panel.appendChild(el('p','rule',r.intro));
      panel.appendChild(panelActions(k,r.boton||'Empezar rutina guiada'));
      panel.appendChild(el('p','hint',r.hint||'Toquen un ejercicio para ver cómo se hace y sus variantes.'));
      var ul=el('ul','list'); (r.items||[]).forEach(function(it){ ul.appendChild(exerciseItem(it)); });
      panel.appendChild(ul);
      if(r.pie) panel.appendChild(el('p','hint',r.pie));
    });
    var d4=programa.dia4, pd=$('p-d'); pd.textContent='';
    if(d4){
      pd.appendChild(panelHead(d4));
      pd.appendChild(panelActions('d',d4.boton||'Empezar circuito en casa'));
      var box=el('div','list'); box.style.cssText='padding:14px;display:flex;flex-direction:column;gap:16px';
      (d4.opciones||[]).forEach(function(o){ var op=el('div','opt'); op.appendChild(el('h3',null,o.t)); op.appendChild(el('p',null,o.p)); box.appendChild(op); });
      pd.appendChild(box);
    }
  }
  function loadContent(){
    if(contentLoaded||contentLoading) return;
    contentLoading=true;
    fdb.doc('contenido/programa').get().then(function(s){
      contentLoading=false;
      if(!s.exists){ $('p-a').textContent='Las rutinas todavía no están cargadas. Intentá de nuevo en un momento.'; return; }
      programa=s.data(); renderProgram(); contentLoaded=true; showToday();
    }).catch(function(e){
      contentLoading=false;
      $('p-a').textContent = e&&e.code==='permission-denied' ? 'Tu acceso no está activo.' : 'No se pudieron cargar las rutinas. Revisá la conexión y recargá la página.';
    });
  }

  /* ---------- Pestañas ---------- */
  var tabs=[].slice.call(document.querySelectorAll('.tab'));
  function show(k,isRest){
    tabs.forEach(function(t){
      var on=t.dataset.k===k;
      t.setAttribute('aria-selected',on?'true':'false');
      t.tabIndex=on?0:-1;
      $('p-'+t.dataset.k).hidden=!on;
    });
    $('rest-note').hidden=!isRest;
  }
  tabs.forEach(function(t){ t.addEventListener('click',function(){ show(t.dataset.k,false); }); });
  function labelTabs(){
    RUT.forEach(function(k,i){ var sm=$('t-'+k).querySelector('small'); if(sm) sm.textContent=DIAS_NOMBRE[dias[i]]; });
  }
  function showToday(){
    var dow=new Date().getDay(), i=dias.indexOf(dow);
    if(i>=0){ show(RUT[i],false); return; }
    for(var n=1;n<=7;n++){ var j=dias.indexOf((dow+n)%7); if(j>=0){ show(RUT[j],true); return; } }
    show('a',false);
  }

  /* ---------- Rutina guiada ---------- */
  var G=null, actx=null, wakeLock=null, exitArmed=null;
  function setsText(li){ var s=li.querySelector('.sets'); var small=s.querySelector('small'); var main=s.firstChild?s.firstChild.textContent:''; return main+(small?' '+small.textContent:''); }
  function nameOf(li){ return li.querySelector('.name').textContent; }
  function buildSteps(cfg){
    var all=[].slice.call(document.querySelectorAll('#'+cfg.panel+' li[data-ex]'));
    var warm=all.filter(function(l){return l.classList.contains('warm');});
    var end=all.filter(function(l){return l.classList.contains('end');});
    var main=all.filter(function(l){return !l.classList.contains('warm')&&!l.classList.contains('end');});
    var steps=[];
    function single(l){ steps.push({li:l,name:nameOf(l),label:setsText(l),rest:0,single:true}); }
    warm.forEach(single);
    if(cfg.mode==="circuit"){
      for(var r=1;r<=cfg.rounds;r++){
        main.forEach(function(l,j){
          steps.push({li:l,name:nameOf(l),label:'Ronda '+r+' de '+cfg.rounds+' · '+(l.dataset.circ||setsText(l)),rest:j===main.length-1?(r<cfg.rounds?60:0):30});
        });
      }
    } else {
      main.forEach(function(l){
        var ns=+l.dataset.sets||1, rest=+l.dataset.rest||60;
        for(var s=1;s<=ns;s++) steps.push({li:l,name:nameOf(l),label:'Serie '+s+' de '+ns+' · '+setsText(l),rest:rest});
      });
    }
    end.forEach(single);
    if(steps.length) steps[steps.length-1].rest=0;
    return steps;
  }
  function beep(){
    try{ if(!actx) return;
      [0,0.25,0.5].forEach(function(o){
        var osc=actx.createOscillator(), g=actx.createGain();
        osc.frequency.value=880; osc.connect(g); g.connect(actx.destination);
        g.gain.setValueAtTime(0.2,actx.currentTime+o); g.gain.exponentialRampToValueAtTime(0.001,actx.currentTime+o+0.2);
        osc.start(actx.currentTime+o); osc.stop(actx.currentTime+o+0.2);
      });
    }catch(e){}
  }
  function audio(){ try{ if(!actx){ var AC=window.AudioContext||window.webkitAudioContext; if(AC) actx=new AC(); } }catch(e){} }
  function fmt(s){return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');}
  function keepAwake(){
    try{ if(navigator.wakeLock && navigator.wakeLock.request){ navigator.wakeLock.request('screen').then(function(l){wakeLock=l;}).catch(function(){}); } }catch(e){}
  }
  document.addEventListener('visibilitychange',function(){ if(G && document.visibilityState==='visible') keepAwake(); });
  function mark(){
    [].slice.call(document.querySelectorAll('li.now')).forEach(function(l){l.classList.remove('now');});
    var st=G.steps[G.resting?G.i+1:G.i]; if(st){ st.li.classList.add('now'); try{ st.li.scrollIntoView({block:'nearest'}); }catch(e){} }
  }
  function renderGuide(){
    var st=G.steps[G.i], nx=G.steps[G.i+1];
    $('g-step').textContent=RLABEL[G.key]+' · paso '+(G.i+1)+' de '+G.steps.length;
    var go=$('g-go'), clock=$('g-clock');
    if(G.resting){
      $('g-name').textContent='Descanso';
      $('g-sub').textContent=nx?'Sigue: '+nx.name+' · '+nx.label:'';
      clock.hidden=false; clock.textContent=fmt(Math.max(G.left,0));
      go.textContent='Empezar ya'; go.classList.add('rest');
    } else {
      $('g-name').textContent=st.name;
      $('g-sub').textContent=st.label;
      clock.hidden=true;
      go.textContent=G.i===G.steps.length-1?'Terminar rutina':(st.single?'Listo':'Serie lista');
      go.classList.remove('rest');
    }
    mark();
  }
  function advance(){ clearInterval(G.timer); G.timer=null; G.resting=false; G.i++; renderGuide(); }
  function startGuide(key){
    audio();
    if(G) stopGuide();
    G={key:key,steps:buildSteps(START_CFG[key]),i:0,resting:false,left:0,timer:null};
    if(!G.steps.length){ G=null; return; }
    document.body.classList.add('guiding'); $('guide').hidden=false;
    keepAwake(); renderGuide();
  }
  function stopGuide(){
    if(!G) return;
    clearInterval(G.timer); G=null;
    $('guide').hidden=true; document.body.classList.remove('guiding');
    [].slice.call(document.querySelectorAll('li.now')).forEach(function(l){l.classList.remove('now');});
    try{ if(wakeLock){ wakeLock.release(); wakeLock=null; } }catch(e){}
    $('g-exit').textContent='Salir'; exitArmed=null;
  }
  $('g-go').addEventListener('click',function(){
    if(!G) return;
    if(G.resting){ advance(); return; }
    var st=G.steps[G.i];
    if(G.i===G.steps.length-1){ var k=G.key; stopGuide(); openDone(k,true); return; }
    if(st.rest>0){
      G.resting=true; G.left=st.rest; renderGuide();
      G.timer=setInterval(function(){
        if(!G) return;
        G.left--; $('g-clock').textContent=fmt(Math.max(G.left,0));
        if(G.left<=0){ beep(); advance(); }
      },1000);
    } else advance();
  });
  $('g-exit').addEventListener('click',function(){
    if(exitArmed){ clearTimeout(exitArmed); stopGuide(); return; }
    $('g-exit').textContent='¿Salir? Tocá otra vez';
    exitArmed=setTimeout(function(){ $('g-exit').textContent='Salir'; exitArmed=null; },3000);
  });

  /* ---------- Temporizador libre ---------- */
  var clock=$('clock'), tbtns=[].slice.call(document.querySelectorAll('.timer button'));
  var ttimer=null, tleft=0;
  function tstop(){ clearInterval(ttimer); ttimer=null; tbtns.forEach(function(b){b.classList.remove('run');}); }
  tbtns.forEach(function(b){
    b.addEventListener('click',function(){
      audio();
      var was=b.classList.contains('run'); tstop();
      if(was){ clock.textContent='0:00'; return; }
      tleft=+b.dataset.s; clock.textContent=fmt(tleft); b.classList.add('run');
      ttimer=setInterval(function(){ tleft--; clock.textContent=fmt(Math.max(tleft,0)); if(tleft<=0){ tstop(); beep(); } },1000);
    });
  });

  /* ---------- Acceso, plan y cuenta ---------- */
  function vigente(p){ var n=Date.now(); return ms(p.prueba_hasta)>n || ms(p.suscripcion_hasta)>n; }

  function renderPlan(){
    if(!pareja) return;
    var n=Date.now(), sus=ms(pareja.suscripcion_hasta), pru=ms(pareja.prueba_hasta);
    var banner=$('plan-banner'), txt=$('plan-text'), btn=$('plan-pay'), texto='', warn=false, pagar=false;
    if(sus>n){
      var quedan=Math.ceil((sus-n)/DAY);
      texto='Acceso activo hasta el '+fechaLarga(sus)+'.';
      if(quedan<=5){ texto='Tu acceso vence en '+quedan+(quedan===1?' día':' días')+' ('+fechaLarga(sus)+').'; warn=true; pagar=true; btn.textContent='Renovar 30 días'; }
    } else if(pru>n){
      var q=Math.ceil((pru-n)/DAY);
      texto='Semana gratis: te '+(q===1?'queda 1 día':'quedan '+q+' días')+' (hasta el '+fechaLarga(pru)+').';
      pagar=true; btn.textContent='Pagar $15';
    }
    banner.hidden=!texto; banner.classList.toggle('warn',warn);
    txt.textContent=texto; btn.hidden=!pagar;

    $('acct-who').textContent='Conectado como '+(user&&user.email||'');
    $('acct-plan').textContent = sus>n ? 'Acceso pagado hasta el '+fechaLarga(sus)+'.'
      : pru>n ? 'Semana gratis hasta el '+fechaLarga(pru)+'.'
      : 'Tu acceso no está activo.';
    $('acct-pay').textContent = sus>n ? 'Sumar 30 días' : 'Pagar 30 días';
    var solo=PEOPLE.length<2;
    $('acct-invite').hidden=!solo;
    $('acct-code').textContent=pareja.codigo||'';

    if(sus>0 && sus<=n){ $('pay-title').textContent='Tu acceso venció'; $('pay-text').textContent='Para seguir con las rutinas guiadas y el registro, activá 30 días más por $15. Tu historial se queda guardado.'; }
    else { $('pay-title').textContent='Tu semana gratis terminó'; $('pay-text').textContent='Para seguir con las rutinas guiadas y el registro, activá 30 días por $15. Tu historial se queda guardado.'; }
  }

  function applyAccess(){
    if(!pareja) return;
    var antes=acceso;
    acceso=vigente(pareja);
    if(acceso){
      screen(null); sections({app:true,data:true});
      loadContent();
    } else {
      stopGuide(); closeDone();
      screen('pay'); sections({app:false,data:true});
    }
    renderPlan(); renderAll();
    if(acceso && !antes && contentLoaded) showToday();
  }
  setInterval(function(){ if(pareja) applyAccess(); },60000);

  function renderAll(){ if(!pareja) return; renderWeek(); renderPeople(); renderWeights(); renderDone(); }

  function pay(btn,msgEl){
    btn.disabled=true; setMsg(msgEl,'Abriendo el pago seguro de Wompi…');
    api('crear-pago').then(function(r){ window.location.href=r.url; })
      .catch(function(e){ btn.disabled=false; setMsg(msgEl,e.message,true); });
  }
  $('pay-go').addEventListener('click',function(){ pay($('pay-go'),$('pay-msg')); });
  $('plan-pay').addEventListener('click',function(){ pay($('plan-pay'),$('plan-text')); });
  $('acct-pay').addEventListener('click',function(){ pay($('acct-pay'),$('acct-msg')); });
  $('acct-out').addEventListener('click',function(){ auth.signOut(); });
  $('ob-out').addEventListener('click',function(){ auth.signOut(); });
  $('acct-copy').addEventListener('click',function(){
    var c=$('acct-code').textContent;
    var ok=function(){ setMsg($('acct-msg'),'Código copiado.'); };
    try{ navigator.clipboard.writeText(c).then(ok,function(){ selectCode(); }); }catch(e){ selectCode(); }
  });
  function selectCode(){ var r=document.createRange(); r.selectNodeContents($('acct-code')); var s=window.getSelection(); s.removeAllRanges(); s.addRange(r); setMsg($('acct-msg'),'Código seleccionado: copialo.'); }

  /* ---------- Entrar y crear cuenta ---------- */
  var authMode='new';
  function setAuthMode(m){
    authMode=m;
    $('auth-tab-new').setAttribute('aria-pressed',m==='new'?'true':'false');
    $('auth-tab-in').setAttribute('aria-pressed',m==='in'?'true':'false');
    $('a-go').textContent = m==='new' ? 'Crear cuenta' : 'Entrar';
    $('a-pass').setAttribute('autocomplete', m==='new' ? 'new-password' : 'current-password');
    $('a-pass-hint').hidden = m!=='new';
    $('a-forgot').hidden = m==='new';
    $('auth-intro').textContent = m==='new' ? 'La semana 1 es gratis y no pide tarjeta.' : 'Entrá con el correo y la contraseña de tu cuenta.';
    setMsg($('a-msg'),'');
  }
  $('auth-tab-new').addEventListener('click',function(){ setAuthMode('new'); });
  $('auth-tab-in').addEventListener('click',function(){ setAuthMode('in'); });
  if(/[?&]modo=entrar\b/.test(location.search)) setAuthMode('in');

  function authErr(code){
    var m={
      'auth/email-already-in-use':'Ese correo ya tiene cuenta. Tocá "Ya tengo cuenta" para entrar.',
      'auth/invalid-email':'Revisá el correo.',
      'auth/weak-password':'La contraseña debe tener al menos 6 caracteres.',
      'auth/missing-password':'Escribí una contraseña.',
      'auth/invalid-credential':'Correo o contraseña incorrectos.',
      'auth/wrong-password':'Correo o contraseña incorrectos.',
      'auth/user-not-found':'Correo o contraseña incorrectos.',
      'auth/too-many-requests':'Demasiados intentos. Esperá unos minutos.',
      'auth/network-request-failed':'Sin conexión. Revisá el internet.',
      'auth/operation-not-allowed':'El registro con correo no está activado en Firebase.'
    };
    return m[code]||('No se pudo continuar ('+(code||'error')+').');
  }
  $('auth-form').addEventListener('submit',function(e){
    e.preventDefault();
    var em=$('a-email').value.trim(), pw=$('a-pass').value;
    if(!em||!pw){ setMsg($('a-msg'),'Escribí tu correo y contraseña.',true); return; }
    $('a-go').disabled=true; setMsg($('a-msg'), authMode==='new'?'Creando tu cuenta…':'Entrando…');
    var p = authMode==='new' ? auth.createUserWithEmailAndPassword(em,pw) : auth.signInWithEmailAndPassword(em,pw);
    p.then(function(){ $('a-pass').value=''; setMsg($('a-msg'),''); })
     .catch(function(err){ setMsg($('a-msg'),authErr(err&&err.code),true); })
     .then(function(){ $('a-go').disabled=false; });
  });
  $('a-forgot').addEventListener('click',function(){
    var em=$('a-email').value.trim();
    if(!em){ setMsg($('a-msg'),'Escribí tu correo arriba y volvé a tocar "Olvidé mi contraseña".',true); return; }
    auth.sendPasswordResetEmail(em).then(function(){ setMsg($('a-msg'),'Te enviamos un correo para cambiar la contraseña.'); })
      .catch(function(err){ setMsg($('a-msg'),authErr(err&&err.code),true); });
  });

  /* ---------- Primera vez ---------- */
  function onboardSubmit(form,body){
    var btn=form.querySelector('button[type=submit]'); btn.disabled=true;
    setMsg($('ob-msg'),'Un momento…');
    api('cuenta',body).then(function(){ setMsg($('ob-msg'),''); })
      .catch(function(e){ setMsg($('ob-msg'),e.message,true); })
      .then(function(){ btn.disabled=false; });
  }
  $('ob-new').addEventListener('submit',function(e){
    e.preventDefault();
    var n=$('ob-name1').value.trim();
    if(!n){ setMsg($('ob-msg'),'Escribí tu nombre.',true); return; }
    onboardSubmit($('ob-new'),{accion:'iniciar',nombre:n});
  });
  $('ob-join').addEventListener('submit',function(e){
    e.preventDefault();
    var c=$('ob-code').value.trim(), n=$('ob-name2').value.trim();
    if(!c||!n){ setMsg($('ob-msg'),'Escribí el código y tu nombre.',true); return; }
    onboardSubmit($('ob-join'),{accion:'unirse',codigo:c,nombre:n});
  });

  /* ---------- Firebase ---------- */
  var cfg=window.FIREBASE_CONFIG;
  var configured=!!(window.firebase && cfg && cfg.apiKey && cfg.apiKey!=="PEGAR_AQUI" && cfg.projectId);
  if(!configured){ screen('setup'); sections({app:false,data:false}); return; }

  firebase.initializeApp(cfg);
  auth=firebase.auth();
  fdb=firebase.firestore();
  if(window.EMULADORES){ auth.useEmulator(window.EMULADORES.auth); fdb.useEmulator(window.EMULADORES.host,window.EMULADORES.port); }

  function stopData(){
    unsubs.forEach(function(f){ try{f();}catch(e){} }); unsubs=[];
    pid=null; pareja=null; sessions=[]; pesos={p1:{cp:{},facil:{}},p2:{cp:{},facil:{}}};
    acceso=false; contentLoaded=false; programa=null;
    ['p-a','p-b','p-c','p-d','p-min'].forEach(function(id){ $(id).textContent=''; });
  }

  function subscribePareja(id){
    stopData(); pid=id;
    unsubs.push(fdb.doc('parejas/'+id).onSnapshot(function(s){
      if(!s.exists){ return; }
      pareja=s.data();
      var roles=pareja.roles||{};
      PEOPLE=['p1']; if(Object.keys(roles).some(function(k){return roles[k]==='p2';})) PEOPLE.push('p2');
      names={p1:(pareja.nombres&&pareja.nombres.p1)||'Persona 1',p2:(pareja.nombres&&pareja.nombres.p2)||'Persona 2'};
      if(Array.isArray(pareja.dias)&&pareja.dias.length===4) dias=pareja.dias.map(Number);
      if(pareja.inicio) setStart(parseYmd(pareja.inicio));
      labelTabs();
      applyAccess();
    },function(){ screen('onboard'); setMsg($('ob-msg'),'No se pudo leer tu registro. Volvé a entrar.',true); }));
    unsubs.push(fdb.collection('parejas/'+id+'/sesiones').onSnapshot(function(s){
      sessions=s.docs.map(function(x){return x.data();}); renderAll();
    },function(){}));
    ['p1','p2'].forEach(function(p){
      unsubs.push(fdb.doc('parejas/'+id+'/pesos/'+p).onSnapshot(function(s){
        var v=s.exists?s.data():{}; pesos[p]={cp:v.cp||{},facil:v.facil||{}}; renderAll();
      },function(){}));
    });
  }

  auth.onAuthStateChanged(function(u){
    if(unsubUser){ unsubUser(); unsubUser=null; }
    stopData(); stopGuide(); closeDone();
    user=u;
    if(!u){ screen('auth'); sections({app:false,data:false}); return; }
    screen('loading'); sections({app:false,data:false});
    unsubUser=fdb.doc('usuarios/'+u.uid).onSnapshot(function(s){
      var d=s.exists?s.data():null;
      if(!d||!d.parejaId){
        stopData(); screen('onboard'); sections({app:false,data:false}); return;
      }
      if(d.parejaId!==pid) subscribePareja(d.parejaId);
    },function(){ screen('auth'); setMsg($('a-msg'),'No se pudo leer tu cuenta. Intentá de nuevo.',true); });
  });
})();
