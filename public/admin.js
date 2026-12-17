(function(){
  'use strict';
  function $(id){ return document.getElementById(id); }
  function el(tag,cls,text){ var e=document.createElement(tag); if(cls) e.className=cls; if(text!=null) e.textContent=text; return e; }
  function f(t){ return t ? new Date(t).toLocaleDateString('es',{day:'2-digit',month:'short',year:'numeric'}) : '—'; }
  function msg(t,err){ $('msg').textContent=t||''; $('msg').className=err?'err':'muted'; }

  firebase.initializeApp(window.FIREBASE_CONFIG);
  var auth=firebase.auth();
  if(window.EMULADORES) auth.useEmulator(window.EMULADORES.auth);
  var user=null;

  function api(cuerpo){
    return user.getIdToken().then(function(t){
      return fetch('/api/panel-admin',{method:'POST',headers:{'content-type':'application/json','authorization':'Bearer '+t},body:JSON.stringify(cuerpo)});
    }).then(function(r){ return r.json().catch(function(){return {};}).then(function(d){ if(!r.ok) throw new Error(d.error||('Error '+r.status)); return d; }); });
  }

  function estado(p){
    var n=Date.now();
    if(p.suscripcion_hasta>n) return ['Pagando','ok'];
    if(p.prueba_hasta>n) return ['Semana gratis','prueba'];
    return ['Sin acceso','no'];
  }

  function render(d){
    var n=Date.now(), pagan=0, prueba=0;
    var rows=$('rows'); rows.textContent='';
    d.parejas.forEach(function(p){
      var e=estado(p); if(e[1]==='ok') pagan++; if(e[1]==='prueba') prueba++;
      var tr=el('tr');
      var td0=el('td'); td0.appendChild(el('span','pill '+e[1],e[0])); tr.appendChild(td0);
      var nom=[p.nombres&&p.nombres.p1, p.nombres&&p.nombres.p2].filter(Boolean).join(' y ');
      tr.appendChild(el('td','wrapc',nom||'—'));
      tr.appendChild(el('td','wrapc',p.correos.map(function(c){return c.email;}).join(', ')||'—'));
      tr.appendChild(el('td',null,f(p.creado)));
      tr.appendChild(el('td',null,f(p.prueba_hasta)));
      tr.appendChild(el('td',null,f(p.suscripcion_hasta)));
      tr.appendChild(el('td',null,p.codigo||''));
      var acc=el('td');
      var b1=el('button',null,'+30 días'); b1.type='button';
      b1.addEventListener('click',function(){ accion(b1,{accion:'extender',parejaId:p.id,dias:30},'Se sumaron 30 días a '+(nom||p.id)+'.'); });
      var b2=el('button',null,'Quitar acceso'); b2.type='button'; b2.style.marginLeft='6px';
      var armed=null;
      b2.addEventListener('click',function(){
        if(!armed){ b2.textContent='¿Seguro? Tocá otra vez'; armed=setTimeout(function(){ b2.textContent='Quitar acceso'; armed=null; },3000); return; }
        clearTimeout(armed); armed=null; b2.textContent='Quitar acceso';
        accion(b2,{accion:'quitar',parejaId:p.id},'Se quitó el acceso a '+(nom||p.id)+'.');
      });
      acc.appendChild(b1); acc.appendChild(b2); tr.appendChild(acc);
      rows.appendChild(tr);
    });
    $('k-total').textContent=d.parejas.length;
    $('k-pagan').textContent=pagan;
    $('k-prueba').textContent=prueba;
    var cobrado=d.ordenes.filter(function(o){return o.estado==='pagada';}).reduce(function(s,o){return s+Number(o.monto||0);},0);
    $('k-ingreso').textContent='$'+cobrado.toFixed(2).replace(/\.00$/,'');
    $('mode').textContent='Precio: $'+d.precio+(d.modoPrueba?' · Wompi en MODO PRUEBA (acepta pagos de prueba)':'');
    var ob=$('orders'); ob.textContent='';
    d.ordenes.forEach(function(o){
      var tr=el('tr');
      tr.appendChild(el('td',null,f(o.creada)));
      tr.appendChild(el('td',null,o.email||'—'));
      tr.appendChild(el('td',null,'$'+o.monto));
      tr.appendChild(el('td',null,o.estado));
      tr.appendChild(el('td',null,f(o.pagada)));
      tr.appendChild(el('td',null,o.via==='webhook'?'Aviso de Wompi':o.via==='consulta'?'Consulta a Wompi':'—'));
      tr.appendChild(el('td',null,o.idTransaccion||'—'));
      ob.appendChild(tr);
    });
  }

  function cargar(){ msg('Cargando…'); return api({accion:'listar'}).then(function(d){ msg(''); $('panel').hidden=false; render(d); }).catch(function(e){ $('panel').hidden=true; msg(e.message+(/administradora/.test(e.message)&&user?' Tu UID es '+user.uid+': agregalo en la variable ADMIN_UIDS de Netlify.':''),true); }); }
  function accion(btn,cuerpo,ok){ btn.disabled=true; api(cuerpo).then(function(){ msg(ok); return cargar(); }).then(function(){ msg(ok); }).catch(function(e){ msg(e.message,true); }).then(function(){ btn.disabled=false; }); }

  $('refresh').addEventListener('click',cargar);
  $('content').addEventListener('click',function(){ accion($('content'),{accion:'contenido'},'Contenido de rutinas actualizado.'); });
  $('out').addEventListener('click',function(){ auth.signOut(); });
  $('login').addEventListener('submit',function(e){
    e.preventDefault();
    auth.signInWithEmailAndPassword($('em').value.trim(),$('pw').value).catch(function(){ msg('Correo o contraseña incorrectos.',true); });
  });
  auth.onAuthStateChanged(function(u){
    user=u;
    if(!u){ $('login').hidden=false; $('panel').hidden=true; $('who').textContent=''; msg('Entrá con la cuenta administradora.'); return; }
    $('login').hidden=true; $('who').textContent=u.email; cargar();
  });
})();
