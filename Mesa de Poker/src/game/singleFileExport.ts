/**
 * Generates and downloads a 100% self-contained single-file HTML version
 * of Mesa Real Hold'em (zero external dependencies: pure HTML, CSS, JS, Web Audio API).
 */
export function downloadStandaloneHtml(): void {
  const html = buildStandaloneHtml();
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'mesa-real-holdem.html';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function buildStandaloneHtml(): string {
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1.0" />
<title>Mesa Real Hold'em — Póquer 1v1</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0;user-select:none}
  html,body{width:100%;height:100%;background:#0B1220;color:#F1F5F9;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;overflow:hidden}
  button{cursor:pointer;font:inherit;border:none;outline:none}
  button:disabled{cursor:not-allowed;opacity:.45}
  .screen{display:none;width:100%;height:100%;flex-direction:column}
  .screen.active{display:flex}
  /* Top Bar */
  .topbar{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 18px;background:#0F1829;border-bottom:1px solid rgba(255,255,255,.1);flex-shrink:0}
  .player-pill{display:flex;align-items:center;gap:10px;min-width:0}
  .avatar{width:42px;height:42px;border-radius:999px;background:#1E293B;border:2px solid rgba(255,255,255,.25);display:flex;align-items:center;justify-content:center;font-weight:800;color:#F59E0B;flex-shrink:0;position:relative}
  .lvl{position:absolute;bottom:-4px;right:-4px;width:18px;height:18px;border-radius:999px;background:#F59E0B;color:#0F172A;font-size:10px;font-weight:900;display:flex;align-items:center;justify-content:center;border:2px solid #0F1829}
  .xp-wrap{width:110px;height:7px;background:#1E293B;border-radius:999px;overflow:hidden;margin-top:4px}
  .xp-fill{height:100%;background:linear-gradient(90deg,#10B981,#F59E0B);width:10%}
  .coins{display:flex;align-items:center;gap:8px;background:#090F1D;border:1px solid rgba(245,158,11,.35);border-radius:999px;padding:6px 12px;font-weight:800;color:#FCD34D;font-variant-numeric:tabular-nums}
  .icon-btn{width:36px;height:36px;border-radius:999px;background:#1E293B;color:#F8FAFC;border:1px solid rgba(255,255,255,.12);font-size:14px;display:flex;align-items:center;justify-content:center}
  .icon-btn:hover{background:#334155}
  .add-btn{width:22px;height:22px;border-radius:999px;background:#10B981;color:#052E16;font-weight:900;font-size:14px;line-height:1}
  /* Lobby */
  .lobby-main{flex:1;display:flex;flex-direction:column;justify-content:center;padding:20px;gap:20px;overflow:hidden}
  .lobby-head{max-width:1100px;width:100%;margin:0 auto;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px}
  .carousel{max-width:1100px;width:100%;margin:0 auto;display:flex;gap:16px;overflow-x:auto;padding:8px 4px 16px}
  .room-card{flex-shrink:0;width:230px;border-radius:18px;border:1px solid rgba(255,255,255,.14);overflow:hidden;display:flex;flex-direction:column;box-shadow:0 14px 30px rgba(0,0,0,.4)}
  .room-top{padding:16px;height:96px;border-bottom:1px solid rgba(255,255,255,.1);display:flex;flex-direction:column;justify-content:space-between;background:rgba(0,0,0,.22)}
  .room-city{font-size:24px;font-weight:900;text-transform:uppercase;letter-spacing:.5px}
  .room-body{padding:16px;display:flex;flex-direction:column;gap:12px;align-items:center;text-align:center}
  .room-pot{font-size:30px;font-weight:900;color:#FCD34D;font-variant-numeric:tabular-nums}
  .room-meta{width:100%;display:flex;justify-content:space-between;font-size:11px;color:rgba(255,255,255,.75);border-top:1px solid rgba(255,255,255,.1);padding-top:10px}
  .play-btn{width:100%;padding:10px;border-radius:12px;background:#FBBF24;color:#0F172A;font-weight:900;text-transform:uppercase;letter-spacing:.5px}
  .play-btn:hover:not(:disabled){background:#FCD34D}
  .mode-tabs{display:flex;background:#0F1829;border:1px solid rgba(255,255,255,.12);border-radius:10px;padding:3px;gap:4px}
  .mode-tab{padding:6px 12px;border-radius:7px;font-size:12px;font-weight:700;background:transparent;color:#CBD5E1}
  .mode-tab.active{background:#FBBF24;color:#0F172A}
  /* Table Arena */
  .vs-bar{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:12px;padding:8px 16px;background:#0D1626;border-bottom:1px solid rgba(255,255,255,.1);flex-shrink:0}
  .pot-box{background:#090F1D;border:1px solid rgba(255,255,255,.14);border-radius:12px;padding:4px 18px;text-align:center}
  .pot-val{font-size:24px;font-weight:900;color:#FCD34D;font-variant-numeric:tabular-nums}
  .arena{flex:1;display:flex;align-items:center;justify-content:center;gap:14px;padding:12px 18px;min-height:0;position:relative}
  .table-rail{flex:1;max-width:1040px;height:100%;max-height:520px;border-radius:150px;padding:12px;background:linear-gradient(150deg,#5C3D28,#261810);box-shadow:0 22px 50px rgba(0,0,0,.6)}
  .table-felt{width:100%;height:100%;border-radius:138px;display:flex;flex-direction:column;justify-content:space-between;align-items:center;padding:18px 28px;position:relative;overflow:hidden;border:1px solid rgba(0,0,0,.4)}
  .cards-row{display:flex;align-items:center;justify-content:center;gap:8px;position:relative;z-index:2}
  .card{width:68px;height:96px;border-radius:9px;background:#FCFCFA;color:#111827;border:1px solid #CBD5E1;box-shadow:0 6px 16px rgba(0,0,0,.35);display:flex;flex-direction:column;justify-content:space-between;padding:5px 6px;font-weight:900;position:relative;transition:transform .2s,opacity .2s}
  .card.sm{width:54px;height:76px;font-size:13px}
  .card.xl{width:80px;height:112px;font-size:18px}
  .card.red{color:#DC2626}
  .card.back{background:repeating-linear-gradient(45deg,#1E3A5F 0,#1E3A5F 6px,#162B47 6px,#162B47 12px);border:2px solid #FFF;color:transparent}
  .card.slot{background:rgba(0,0,0,.16);border:1px dashed rgba(255,255,255,.22);box-shadow:none}
  .card.win{box-shadow:0 0 0 3px #FBBF24,0 10px 24px rgba(251,191,36,.45);transform:translateY(-8px)}
  .card.dim{opacity:.4}
  .center-suit{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:28px;pointer-events:none}
  .card.xl .center-suit{font-size:36px}
  .badge{font-size:11px;font-weight:800;background:rgba(0,0,0,.45);border:1px solid rgba(255,255,255,.15);border-radius:999px;padding:3px 10px;color:#FDE68A}
  .dealer-btn{width:26px;height:26px;border-radius:999px;background:#FBBF24;color:#0F172A;font-size:11px;font-weight:900;display:flex;align-items:center;justify-content:center;border:2px solid #FFF}
  /* Vertical Slider */
  .slider-panel{width:76px;background:rgba(15,23,42,.92);border:1px solid rgba(255,255,255,.14);border-radius:16px;padding:10px 8px;display:flex;flex-direction:column;align-items:center;gap:8px;flex-shrink:0}
  .slider-track{width:34px;height:190px;background:#020617;border-radius:999px;border:1px solid rgba(255,255,255,.18);position:relative;overflow:hidden;cursor:ns-resize;touch-action:none}
  .slider-fill{position:absolute;left:0;right:0;bottom:0;background:linear-gradient(to top,#10B981,#F59E0B,#EF4444);height:20%}
  .preset-grid{display:grid;grid-template-columns:1fr 1fr;gap:4px;width:100%}
  .preset-btn{background:rgba(255,255,255,.1);color:#F1F5F9;font-size:10px;font-weight:800;padding:4px 0;border-radius:6px}
  /* Controls */
  .controls{padding:10px 18px;background:#0D1626;border-top:1px solid rgba(255,255,255,.1);flex-shrink:0}
  .ctrl-grid{max-width:860px;margin:0 auto;display:grid;grid-template-columns:repeat(4,1fr);gap:10px}
  .act{height:52px;border-radius:12px;font-weight:900;font-size:16px;text-transform:uppercase;color:#FFF;letter-spacing:.3px}
  .act.fold{background:#E11D48;box-shadow:0 4px 0 #9F1239}
  .act.call{background:#059669;box-shadow:0 4px 0 #065F46}
  .act.raise{background:#FBBF24;color:#0F172A;box-shadow:0 4px 0 #B45309}
  .act.allin{background:linear-gradient(180deg,#F97316,#DC2626);box-shadow:0 4px 0 #7F1D1D}
  .toast{position:absolute;top:52px;left:50%;transform:translateX(-50%);background:#0F172A;border:1px solid #FBBF24;color:#FDE68A;padding:6px 14px;border-radius:10px;font-weight:800;font-size:13px;z-index:20}
  .modal{position:fixed;inset:0;background:rgba(0,0,0,.78);display:none;align-items:center;justify-content:center;padding:16px;z-index:50}
  .modal.open{display:flex}
  .modal-card{width:100%;max-width:400px;background:#101A2C;border:1px solid rgba(255,255,255,.15);border-radius:18px;padding:22px;text-align:center}
  .footer{padding:8px 18px;background:#0F1829;border-top:1px solid rgba(255,255,255,.08);font-size:12px;color:#94A3B8;display:flex;justify-content:space-between}
</style>
</head>
<body>
<!-- LOBBY -->
<div id="lobby" class="screen active">
  <div class="topbar">
    <div class="player-pill">
      <div class="avatar">♠<span class="lvl" id="hud-lvl">1</span></div>
      <div>
        <div style="font-weight:800;font-size:15px" id="hud-name">Jugador</div>
        <div class="xp-wrap"><div class="xp-fill" id="hud-xp"></div></div>
      </div>
    </div>
    <div style="font-weight:900;font-size:20px;letter-spacing:.5px">MESA REAL <span style="color:#FBBF24">HOLD'EM</span></div>
    <div style="display:flex;align-items:center;gap:8px">
      <div class="coins">● <span id="hud-coins">1.500</span> <button class="add-btn" id="btn-reload" title="Recargar monedas">+</button></div>
      <button class="icon-btn" id="btn-sound" title="Audio">🔊</button>
    </div>
  </div>
  <div class="lobby-main">
    <div class="lobby-head">
      <div>
        <h1 style="font-size:30px;font-weight:900;text-transform:uppercase">Elige tu sala 1 vs 1</h1>
        <p style="font-size:13px;color:#94A3B8;margin-top:4px">Gana el duelo Heads-Up y duplica tu entrada · Guardado en localStorage</p>
      </div>
      <div class="mode-tabs">
        <button class="mode-tab active" data-mode="ai">1 vs 1 IA</button>
        <button class="mode-tab" data-mode="p2">2 Jugadores</button>
      </div>
    </div>
    <div class="carousel" id="rooms-carousel"></div>
  </div>
  <div class="footer">
    <span id="lobby-stats">0 victorias · 0 derrotas</span>
    <span>Archivo único sin librerías externas</span>
  </div>
</div>

<!-- TABLE -->
<div id="table" class="screen">
  <div class="vs-bar">
    <div class="player-pill">
      <div class="avatar" id="t-p0-av">J</div>
      <div>
        <div style="font-weight:800;font-size:15px" id="t-p0-name">Jugador</div>
        <div style="font-size:13px;font-weight:800;color:#FCD34D" id="t-p0-chips">0</div>
      </div>
      <div id="t-p0-timer" class="badge" style="margin-left:6px"></div>
    </div>
    <div class="pot-box">
      <div style="font-size:10px;color:#94A3B8;text-transform:uppercase;font-weight:700" id="t-room-meta">Londres</div>
      <div class="pot-val" id="t-pot">0</div>
    </div>
    <div class="player-pill" style="justify-content:flex-end;text-align:right">
      <div id="t-p1-timer" class="badge" style="margin-right:6px"></div>
      <div>
        <div style="font-weight:800;font-size:15px" id="t-p1-name">Rival</div>
        <div style="font-size:13px;font-weight:800;color:#FCD34D" id="t-p1-chips">0</div>
      </div>
      <div class="avatar" id="t-p1-av">A</div>
    </div>
  </div>
  <div class="arena">
    <div class="table-rail">
      <div class="table-felt" id="felt">
        <button id="btn-back" class="icon-btn" style="position:absolute;left:16px;top:16px;width:auto;padding:0 12px;font-size:12px;font-weight:700" title="Salir">← Lobby</button>
        <div id="t-toast" class="toast" style="display:none"></div>
        <div style="display:flex;flex-direction:column;align-items:center;gap:6px">
          <div class="cards-row" id="opp-cards"></div>
          <div class="badge" id="opp-bet" style="display:none">0</div>
        </div>
        <div style="display:flex;flex-direction:column;align-items:center;gap:10px">
          <div class="cards-row" id="comm-cards"></div>
          <div id="hand-banner" style="display:none;background:rgba(2,6,23,.9);border:1px solid #FBBF24;padding:8px 16px;border-radius:12px;text-align:center">
            <div style="font-weight:900;color:#FCD34D;font-size:15px" id="hb-title"></div>
            <div style="font-size:12px;color:#CBD5E1;margin-top:2px" id="hb-sub"></div>
            <button id="btn-next" class="play-btn" style="margin-top:8px;padding:6px 14px;width:auto">Siguiente mano</button>
          </div>
        </div>
        <div style="display:flex;flex-direction:column;align-items:center;gap:6px">
          <div class="badge" id="me-bet" style="display:none">0</div>
          <div class="cards-row" id="me-cards"></div>
          <div class="badge" id="my-hand-label">—</div>
        </div>
      </div>
    </div>
    <div class="slider-panel">
      <div style="font-size:10px;font-weight:700;color:#94A3B8;text-transform:uppercase">Subida</div>
      <div style="font-size:16px;font-weight:900;color:#FBBF24" id="slider-readout">0</div>
      <div class="slider-track" id="slider-track"><div class="slider-fill" id="slider-fill"></div></div>
      <div class="preset-grid">
        <button class="preset-btn" data-p="max">MAX</button>
        <button class="preset-btn" data-p="pot">BOTE</button>
        <button class="preset-btn" data-p="half">½</button>
        <button class="preset-btn" data-p="min">MIN</button>
      </div>
    </div>
  </div>
  <div class="controls">
    <div class="ctrl-grid">
      <button class="act fold" id="act-fold">Retirarse</button>
      <button class="act call" id="act-call">Pasar</button>
      <button class="act raise" id="act-raise">Subir</button>
      <button class="act allin" id="act-allin">All-In</button>
    </div>
  </div>
</div>

<!-- MATCH END MODAL -->
<div class="modal" id="end-modal">
  <div class="modal-card">
    <div style="font-size:12px;color:#94A3B8;text-transform:uppercase;font-weight:700" id="end-meta"></div>
    <h2 style="font-size:32px;font-weight:900;margin:6px 0;text-transform:uppercase" id="end-title">¡Victoria!</h2>
    <p style="font-size:15px;color:#FCD34D;font-weight:800;margin:10px 0" id="end-reward"></p>
    <div style="display:flex;gap:10px;margin-top:16px">
      <button class="play-btn" style="background:#334155;color:#FFF" id="end-lobby">Lobby</button>
      <button class="play-btn" id="end-rematch">Revancha</button>
    </div>
  </div>
</div>

<script>
(() => {
  const KEY = 'mesa_real_single_v1';
  const ROOMS = [
    {id:'londres',city:'Londres',minLevel:1,buyIn:100,pot:200,sb:5,bb:10,ai:'Arthur',agg:.30,bluff:.08,felt:'#147A53',edge:'#0B4631',top:'#0F6A47',bot:'#083B28',xp:65},
    {id:'sidney',city:'Sídney',minLevel:2,buyIn:500,pot:1000,sb:25,bb:50,ai:'Liam',agg:.45,bluff:.14,felt:'#0F6A7E',edge:'#093B4A',top:'#0D5A6D',bot:'#072E3B',xp:110},
    {id:'moscu',city:'Moscú',minLevel:4,buyIn:2000,pot:4000,sb:100,bb:200,ai:'Viktor',agg:.60,bluff:.20,felt:'#832330',edge:'#471119',top:'#761E2A',bot:'#3A0E14',xp:180},
    {id:'vegas',city:'Las Vegas',minLevel:6,buyIn:10000,pot:20000,sb:500,bb:1000,ai:'Elena',agg:.72,bluff:.25,felt:'#243A73',edge:'#111C3B',top:'#1F3366',bot:'#0E1730',xp:280},
    {id:'macao',city:'Macao',minLevel:10,buyIn:50000,pot:100000,sb:2500,bb:5000,ai:'Kenji',agg:.85,bluff:.30,felt:'#25262B',edge:'#101114',top:'#26272D',bot:'#111216',xp:450}
  ];
  const SUITS = ['s','h','d','c'];
  const SYM = {s:'♠',h:'♥',d:'♦',c:'♣'};
  const RL = {2:'2',3:'3',4:'4',5:'5',6:'6',7:'7',8:'8',9:'9',10:'10',11:'J',12:'Q',13:'K',14:'A'};
  const RN = {2:'Dos',3:'Tres',4:'Cuatro',5:'Cinco',6:'Seis',7:'Siete',8:'Ocho',9:'Nueve',10:'Diez',11:'Jota',12:'Reina',13:'Rey',14:'As'};
  const RP = {2:'Doses',3:'Treses',4:'Cuatros',5:'Cincos',6:'Seises',7:'Sietes',8:'Ochos',9:'Nueves',10:'Dieces',11:'Jotas',12:'Reinas',13:'Reyes',14:'Ases'};

  let profile = loadProfile();
  let mode = 'ai';
  let room = ROOMS[0];
  let S = null;
  let raiseVal = 20;
  let timerId = null;
  let timeLeft = 25;
  let aiTimeout = null;
  let actx = null;

  function loadProfile(){
    try{
      const r = localStorage.getItem(KEY);
      if(r) return JSON.parse(r);
    }catch{}
    return {name:'Jugador',coins:1500,xp:0,level:1,wins:0,losses:0,sound:true};
  }
  function saveProfile(){ try{localStorage.setItem(KEY,JSON.stringify(profile))}catch{} }
  function xpNeed(lvl){ return 100 + (lvl-1)*85; }
  function fmt(n){ return Math.max(0,Math.round(n)).toLocaleString('es-ES'); }

  function tone(freq,dur,vol=.06,type='triangle',delay=0){
    if(!profile.sound) return;
    try{
      if(!actx) actx = new (window.AudioContext||window.webkitAudioContext)();
      const o=actx.createOscillator(),g=actx.createGain(),t=actx.currentTime+delay;
      o.type=type;o.frequency.setValueAtTime(freq,t);
      g.gain.setValueAtTime(0.001,t);g.gain.linearRampToValueAtTime(vol,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
      o.connect(g);g.connect(actx.destination);o.start(t);o.stop(t+dur+.02);
    }catch{}
  }
  function sfxCard(){ tone(320,.05,.04,'triangle'); }
  function sfxChip(){ tone(1900,.04,.05,'sine'); tone(2350,.03,.04,'sine',.04); }
  function sfxWin(){ tone(523,.22,.07); tone(659,.22,.07,'triangle',.08); tone(784,.28,.08,'triangle',.16); }

  function deckShuffled(){
    const d=[];
    for(const s of SUITS) for(let r=2;r<=14;r++) d.push({id:r+s,rank:r,suit:s});
    for(let i=d.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [d[i],d[j]]=[d[j],d[i]]; }
    return d;
  }
  function eval5(cs){
    const s=[...cs].sort((a,b)=>b.rank-a.rank);
    const rs=s.map(c=>c.rank), u=[...new Set(rs)];
    const flush=s.every(c=>c.suit===s[0].suit);
    let str=false,sh=0;
    if(u.length===5){
      if(u[0]-u[4]===4){str=true;sh=u[0];}
      else if(u[0]===14&&u[1]===5&&u[2]===4&&u[3]===3&&u[4]===2){str=true;sh=5;}
    }
    const cnt={}; rs.forEach(r=>cnt[r]=(cnt[r]||0)+1);
    const g=Object.entries(cnt).map(([r,c])=>[+r,c]).sort((a,b)=>b[1]-a[1]||b[0]-a[0]);
    if(flush&&str) return sh===14?{cat:9,name:'Escalera Real',t:[14],cards:s}:{cat:8,name:'Escalera de Color',t:[sh],cards:s};
    if(g[0][1]===4) return {cat:7,name:'Póquer de '+RP[g[0][0]],t:[g[0][0],g[1][0]],cards:s};
    if(g[0][1]===3&&g[1][1]===2) return {cat:6,name:'Full House',t:[g[0][0],g[1][0]],cards:s};
    if(flush) return {cat:5,name:'Color al '+RN[rs[0]],t:rs,cards:s};
    if(str) return {cat:4,name:'Escalera al '+RN[sh],t:[sh],cards:s};
    if(g[0][1]===3) return {cat:3,name:'Trío de '+RP[g[0][0]],t:[g[0][0],g[1][0],g[2][0]],cards:s};
    if(g[0][1]===2&&g[1][1]===2) return {cat:2,name:'Doble Par',t:[g[0][0],g[1][0],g[2][0]],cards:s};
    if(g[0][1]===2) return {cat:1,name:'Par de '+RP[g[0][0]],t:[g[0][0],g[1][0],g[2][0],g[3][0]],cards:s};
    return {cat:0,name:'Carta Alta ('+RN[rs[0]]+')',t:rs,cards:s};
  }
  function cmpHand(a,b){
    if(a.cat!==b.cat) return a.cat-b.cat;
    for(let i=0;i<Math.max(a.t.length,b.t.length);i++) if((a.t[i]||0)!==(b.t[i]||0)) return (a.t[i]||0)-(b.t[i]||0);
    return 0;
  }
  function bestHand(cs){
    if(cs.length<5) return {cat:0,name:'Carta Alta',t:[],cards:cs};
    if(cs.length===5) return eval5(cs);
    let best=null,n=cs.length;
    for(let i=0;i<n-4;i++)for(let j=i+1;j<n-3;j++)for(let k=j+1;k<n-2;k++)for(let l=k+1;l<n-1;l++)for(let m=l+1;m<n;m++){
      const c=eval5([cs[i],cs[j],cs[k],cs[l],cs[m]]);
      if(!best||cmpHand(c,best)>0) best=c;
    }
    return best;
  }

  function renderLobby(){
    document.getElementById('hud-name').textContent=profile.name;
    document.getElementById('hud-lvl').textContent=profile.level;
    document.getElementById('hud-coins').textContent=fmt(profile.coins);
    document.getElementById('hud-xp').style.width=Math.min(100,Math.round(profile.xp/xpNeed(profile.level)*100))+'%';
    document.getElementById('btn-sound').textContent=profile.sound?'🔊':'🔇';
    document.getElementById('lobby-stats').textContent=profile.wins+' victorias · '+profile.losses+' derrotas';
    const box=document.getElementById('rooms-carousel');
    box.innerHTML='';
    ROOMS.forEach(r=>{
      const ok=profile.level>=r.minLevel && profile.coins>=r.buyIn;
      const el=document.createElement('div');
      el.className='room-card';
      el.style.background='linear-gradient(165deg,'+r.top+','+r.bot+')';
      el.innerHTML='<div class="room-top"><div class="room-city">'+r.city+'</div><div style="font-size:11px;opacity:.75">Nv. '+r.minLevel+' · Ciegas '+r.sb+'/'+r.bb+'</div></div>'+
        '<div class="room-body"><div style="font-size:11px;opacity:.7;text-transform:uppercase">Premio Total</div><div class="room-pot">'+fmt(r.pot)+'</div>'+
        '<div class="room-meta"><span>Entrada '+fmt(r.buyIn)+'</span><span>Rival: '+(mode==='ai'?r.ai:'Local')+'</span></div>'+
        '<button class="play-btn" '+(ok?'':'disabled')+'>'+(profile.level<r.minLevel?'Nivel '+r.minLevel:profile.coins<r.buyIn?'Sin monedas':'Jugar ahora')+'</button></div>';
      el.querySelector('button').onclick=()=>startMatch(r);
      box.appendChild(el);
    });
  }

  function showToast(msg){
    const t=document.getElementById('t-toast');
    t.textContent=msg;t.style.display='block';
    clearTimeout(t._id);t._id=setTimeout(()=>t.style.display='none',1400);
  }

  function startMatch(r){
    room=r; profile.coins-=r.buyIn; saveProfile();
    S={
      players:[
        {name:profile.name,chips:r.buyIn,bet:0,tot:0,hole:[],acted:false,allIn:false,ai:false},
        {name:mode==='ai'?r.ai:'Jugador 2',chips:r.buyIn,bet:0,tot:0,hole:[],acted:false,allIn:false,ai:mode==='ai'}
      ],
      deck:[],comm:[],pot:0,street:'PREFLOP',btn:0,act:0,curBet:0,lastRaise:r.bb,hand:0,phase:'BETTING',winIds:new Set(),over:false,resultText:''
    };
    document.getElementById('lobby').classList.remove('active');
    document.getElementById('table').classList.add('active');
    document.getElementById('felt').style.background='radial-gradient(ellipse at 50% 48%,'+r.felt+','+r.edge+')';
    newHand();
  }

  function newHand(){
    clearTimeout(aiTimeout); clearInterval(timerId);
    S.hand++; S.btn=S.hand===1?(Math.random()<.5?0:1):(1-S.btn);
    const sb=S.btn, bb=1-sb;
    S.deck=deckShuffled(); S.comm=[]; S.winIds=new Set(); S.phase='BETTING'; S.over=false; S.street='PREFLOP'; S.lastRaise=room.bb;
    S.players.forEach(p=>{p.hole=[S.deck.shift(),S.deck.shift()];p.bet=0;p.tot=0;p.acted=false;p.allIn=false;});
    const sp=Math.min(S.players[sb].chips,room.sb); S.players[sb].chips-=sp; S.players[sb].bet=sp; S.players[sb].tot=sp; if(S.players[sb].chips===0)S.players[sb].allIn=true;
    const bp=Math.min(S.players[bb].chips,room.bb); S.players[bb].chips-=bp; S.players[bb].bet=bp; S.players[bb].tot=bp; if(S.players[bb].chips===0)S.players[bb].allIn=true;
    S.pot=sp+bp; S.curBet=Math.max(sp,bp); S.act=sb;
    document.getElementById('hand-banner').style.display='none';
    sfxCard(); renderTable(); resetTimer(); maybeAi();
  }

  function resetTimer(){
    clearInterval(timerId); timeLeft=25;
    if(S.phase!=='BETTING'||S.players[S.act].ai) return;
    timerId=setInterval(()=>{
      timeLeft--; renderTimers();
      if(timeLeft<=0){ clearInterval(timerId); const p=S.players[S.act]; doAction(S.curBet-p.bet===0?'check':'fold'); }
    },1000);
  }
  function renderTimers(){
    [0,1].forEach(i=>{
      const el=document.getElementById('t-p'+i+'-timer');
      if(S.phase==='BETTING'&&S.act===i&&!S.players[i].ai){ el.style.display='inline-block'; el.textContent=timeLeft+'s'; }
      else el.style.display='none';
    });
  }

  function cardHtml(c,face,cls,win,dim){
    if(!c) return '<div class="card slot '+cls+'"></div>';
    if(!face) return '<div class="card back '+cls+'"></div>';
    const red=c.suit==='h'||c.suit==='d';
    return '<div class="card '+cls+(red?' red':'')+(win?' win':'')+(dim?' dim':'')+'">'+
      '<div>'+RL[c.rank]+'<br><span style="font-size:.8em">'+SYM[c.suit]+'</span></div>'+
      '<div class="center-suit">'+SYM[c.suit]+'</div>'+
      '<div style="align-self:flex-end;transform:rotate(180deg)">'+RL[c.rank]+'<br><span style="font-size:.8em">'+SYM[c.suit]+'</span></div></div>';
  }

  function renderTable(){
    document.getElementById('t-p0-name').textContent=S.players[0].name;
    document.getElementById('t-p1-name').textContent=S.players[1].name;
    document.getElementById('t-p0-chips').textContent=fmt(S.players[0].chips);
    document.getElementById('t-p1-chips').textContent=fmt(S.players[1].chips);
    document.getElementById('t-pot').textContent=fmt(S.pot);
    document.getElementById('t-room-meta').textContent=room.city+' · '+S.street;
    const rev = S.phase==='OVER'||S.phase==='SHOWDOWN';
    document.getElementById('opp-cards').innerHTML=S.players[1].hole.map(c=>cardHtml(c,rev,'sm',S.winIds.has(c.id),rev&&S.winIds.size>0&&!S.winIds.has(c.id))).join('');
    document.getElementById('me-cards').innerHTML=S.players[0].hole.map(c=>cardHtml(c,true,'xl',S.winIds.has(c.id),rev&&S.winIds.size>0&&!S.winIds.has(c.id))).join('');
    document.getElementById('comm-cards').innerHTML=[0,1,2,3,4].map(i=>cardHtml(S.comm[i],true,'',S.comm[i]&&S.winIds.has(S.comm[i].id),rev&&S.comm[i]&&S.winIds.size>0&&!S.winIds.has(S.comm[i].id))).join('');
    const ob=document.getElementById('opp-bet'); ob.style.display=S.players[1].bet>0?'inline-block':'none'; ob.textContent=fmt(S.players[1].bet);
    const mb=document.getElementById('me-bet'); mb.style.display=S.players[0].bet>0?'inline-block':'none'; mb.textContent=fmt(S.players[0].bet);
    const live=S.comm.length>=3?bestHand([...S.players[0].hole,...S.comm]).name:'Carta Alta';
    document.getElementById('my-hand-label').textContent=live;
    const myTurn=S.phase==='BETTING'&&!S.players[S.act].ai;
    const p=S.players[S.act], toCall=Math.max(0,S.curBet-p.bet), maxR=p.bet+p.chips, minR=Math.min(maxR,S.curBet+Math.max(S.lastRaise,room.bb));
    raiseVal=Math.max(minR,Math.min(maxR,raiseVal));
    document.getElementById('act-fold').disabled=!myTurn;
    document.getElementById('act-call').disabled=!myTurn;
    document.getElementById('act-call').textContent=toCall===0?'Pasar':'Igualar '+fmt(Math.min(toCall,p.chips));
    document.getElementById('act-raise').disabled=!myTurn||p.chips<=toCall;
    document.getElementById('act-raise').textContent='Subir '+fmt(raiseVal);
    document.getElementById('act-allin').disabled=!myTurn;
    document.getElementById('slider-readout').textContent=fmt(raiseVal);
    document.getElementById('slider-fill').style.height=Math.max(4,maxR<=minR?100:((raiseVal-minR)/(maxR-minR))*100)+'%';
    renderTimers();
  }

  function finish(foldWinner){
    clearInterval(timerId); clearTimeout(aiTimeout); S.phase='OVER';
    if(foldWinner!==undefined){
      S.players[foldWinner].chips+=S.pot;
      S.resultText=S.players[foldWinner].name+' gana '+fmt(S.pot);
      document.getElementById('hb-title').textContent=S.resultText;
      document.getElementById('hb-sub').textContent='El rival se retiró';
    } else {
      const h0=bestHand([...S.players[0].hole,...S.comm]), h1=bestHand([...S.players[1].hole,...S.comm]);
      const c=cmpHand(h0,h1);
      if(c>0){ S.players[0].chips+=S.pot; S.winIds=new Set(h0.cards.map(x=>x.id)); document.getElementById('hb-title').textContent=S.players[0].name+' gana '+fmt(S.pot); document.getElementById('hb-sub').textContent=h0.name; sfxWin(); }
      else if(c<0){ S.players[1].chips+=S.pot; S.winIds=new Set(h1.cards.map(x=>x.id)); document.getElementById('hb-title').textContent=S.players[1].name+' gana '+fmt(S.pot); document.getElementById('hb-sub').textContent=h1.name; }
      else { const h=Math.floor(S.pot/2); S.players[0].chips+=h; S.players[1].chips+=S.pot-h; S.winIds=new Set([...h0.cards,...h1.cards].map(x=>x.id)); document.getElementById('hb-title').textContent='Bote dividido'; document.getElementById('hb-sub').textContent=h0.name; sfxWin(); }
    }
    S.pot=0; renderTable();
    const busted=S.players[0].chips<=0?0:S.players[1].chips<=0?1:-1;
    if(busted>=0){
      const w=1-busted;
      if(w===0){ profile.coins+=room.pot; profile.wins++; profile.xp+=room.xp; while(profile.xp>=xpNeed(profile.level)){profile.xp-=xpNeed(profile.level);profile.level++;} sfxWin(); }
      else profile.losses++;
      saveProfile();
      setTimeout(()=>{
        document.getElementById('end-meta').textContent=room.city+' · '+S.hand+' manos';
        document.getElementById('end-title').textContent=w===0?'¡Victoria!':'Gana '+S.players[w].name;
        document.getElementById('end-reward').textContent=w===0?'+'+fmt(room.pot)+' monedas · +'+room.xp+' XP':'-'+fmt(room.buyIn)+' monedas';
        document.getElementById('end-modal').classList.add('open');
      },1200);
    } else {
      document.getElementById('hand-banner').style.display='block';
    }
  }

  function nextStreet(){
    S.players.forEach(p=>{p.bet=0;p.acted=false;}); S.curBet=0; S.lastRaise=room.bb;
    if(S.street==='PREFLOP'){ S.comm.push(S.deck.shift(),S.deck.shift(),S.deck.shift()); S.street='FLOP'; }
    else if(S.street==='FLOP'){ S.comm.push(S.deck.shift()); S.street='TURN'; }
    else if(S.street==='TURN'){ S.comm.push(S.deck.shift()); S.street='RIVER'; }
    else { finish(); return; }
    S.act=1-S.btn; sfxCard(); renderTable(); resetTimer(); maybeAi();
  }

  function doAction(type,amt){
    if(S.phase!=='BETTING') return;
    clearInterval(timerId);
    const i=S.act, p=S.players[i], o=S.players[1-i];
    const toCall=Math.max(0,S.curBet-p.bet), maxR=p.bet+p.chips, minR=Math.min(maxR,S.curBet+Math.max(S.lastRaise,room.bb));
    if(type==='fold'){ showToast(p.name+' se retira'); finish(1-i); return; }
    if(type==='check'){ p.acted=true; showToast(p.name+' pasa'); }
    else if(type==='call'){ const pay=Math.min(toCall,p.chips); p.chips-=pay; p.bet+=pay; p.tot+=pay; S.pot+=pay; p.acted=true; if(p.chips===0)p.allIn=true; sfxChip(); showToast(p.name+' iguala '+fmt(pay)); }
    else {
      const target=type==='allin'?maxR:Math.max(minR,Math.min(maxR,amt||minR));
      const pay=target-p.bet; p.chips-=pay; p.bet+=pay; p.tot+=pay; S.pot+=pay; p.acted=true;
      if(target>S.curBet){ S.lastRaise=Math.max(S.lastRaise,target-S.curBet); S.curBet=target; if(!o.allIn)o.acted=false; }
      if(p.chips===0)p.allIn=true; sfxChip(); showToast(p.name+(p.allIn?' ALL-IN':' sube a '+fmt(target)));
    }
    const equal=S.players[0].bet===S.players[1].bet, both=S.players[0].acted&&S.players[1].acted;
    if((S.players[0].allIn||S.players[1].allIn)&&equal&&both){
      while(S.comm.length<5) S.comm.push(S.deck.shift());
      finish(); return;
    }
    if(equal&&both){ setTimeout(nextStreet,380); renderTable(); return; }
    S.act=1-i; raiseVal=Math.min(o.bet+o.chips,S.curBet+S.lastRaise); renderTable(); resetTimer(); maybeAi();
  }

  function maybeAi(){
    if(S.phase!=='BETTING'||!S.players[S.act].ai) return;
    aiTimeout=setTimeout(()=>{
      const p=S.players[S.act], toCall=Math.max(0,S.curBet-p.bet);
      const h=S.comm.length>=3?bestHand([...p.hole,...S.comm]).cat:((p.hole[0].rank===p.hole[1].rank?1.5:0)+(Math.max(p.hole[0].rank,p.hole[1].rank)>=12?.6:0));
      const r=Math.random();
      if(h>=2||(h>=1&&r<room.agg)) doAction('raise',S.curBet+room.bb*2);
      else if(toCall===0) doAction(r<room.bluff?'raise':'check',S.curBet+room.bb*2);
      else if(h>=.6||toCall<=room.bb*2||r<room.bluff) doAction('call');
      else doAction('fold');
    },750);
  }

  // Bind UI
  document.querySelectorAll('.mode-tab').forEach(b=>b.onclick=()=>{
    mode=b.dataset.mode;
    document.querySelectorAll('.mode-tab').forEach(x=>x.classList.toggle('active',x===b));
    renderLobby();
  });
  document.getElementById('btn-reload').onclick=()=>{ profile.coins+=2000; saveProfile(); renderLobby(); };
  document.getElementById('btn-sound').onclick=()=>{ profile.sound=!profile.sound; saveProfile(); renderLobby(); };
  document.getElementById('btn-back').onclick=()=>{ clearTimeout(aiTimeout); clearInterval(timerId); document.getElementById('table').classList.remove('active'); document.getElementById('lobby').classList.add('active'); renderLobby(); };
  document.getElementById('btn-next').onclick=newHand;
  document.getElementById('act-fold').onclick=()=>doAction('fold');
  document.getElementById('act-call').onclick=()=>doAction(S.curBet-S.players[S.act].bet===0?'check':'call');
  document.getElementById('act-raise').onclick=()=>doAction('raise',raiseVal);
  document.getElementById('act-allin').onclick=()=>doAction('allin');
  document.getElementById('end-lobby').onclick=()=>{ document.getElementById('end-modal').classList.remove('open'); document.getElementById('table').classList.remove('active'); document.getElementById('lobby').classList.add('active'); renderLobby(); };
  document.getElementById('end-rematch').onclick=()=>{ document.getElementById('end-modal').classList.remove('open'); if(profile.coins>=room.buyIn) startMatch(room); else { document.getElementById('table').classList.remove('active'); document.getElementById('lobby').classList.add('active'); renderLobby(); } };

  const track=document.getElementById('slider-track'); let drag=false;
  function moveSlider(y){
    if(!S) return;
    const p=S.players[S.act], maxR=p.bet+p.chips, minR=Math.min(maxR,S.curBet+Math.max(S.lastRaise,room.bb));
    const rect=track.getBoundingClientRect();
    const pct=Math.max(0,Math.min(1,1-(y-rect.top)/rect.height));
    raiseVal=Math.round((minR+pct*(maxR-minR))/Math.max(1,room.sb))*Math.max(1,room.sb);
    raiseVal=Math.max(minR,Math.min(maxR,raiseVal)); renderTable();
  }
  track.onpointerdown=e=>{drag=true;track.setPointerCapture(e.pointerId);moveSlider(e.clientY);};
  track.onpointermove=e=>{if(drag)moveSlider(e.clientY);};
  track.onpointerup=()=>{drag=false;};
  document.querySelectorAll('.preset-btn').forEach(b=>b.onclick=()=>{
    if(!S) return;
    const p=S.players[S.act], maxR=p.bet+p.chips, minR=Math.min(maxR,S.curBet+Math.max(S.lastRaise,room.bb));
    const k=b.dataset.p;
    if(k==='max') raiseVal=maxR;
    else if(k==='min') raiseVal=minR;
    else if(k==='pot') raiseVal=Math.max(minR,Math.min(maxR,S.pot));
    else raiseVal=Math.max(minR,Math.round(minR+(maxR-minR)*.35));
    renderTable();
  });

  renderLobby();
})();
</script>
</body>
</html>`;
}
