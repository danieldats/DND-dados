import { useMemo, useState } from "react";
import { io } from "socket.io-client";
import { BookOpen, CircleHelp, Dice5, Grid2X2, Heart, Map, Plus, ScrollText, Shield, Sparkles, Swords, Users, WandSparkles } from "lucide-react";
import { getRuleset } from "./rulesets/index.js";
import { abilityModifier, createCharacter, proficiencyBonus } from "./character/character.js";

const socket = typeof window !== "undefined" ? io({ autoConnect: false }) : null;
const initialTokens = [{id:"hero",name:"Aventurero",x:4,y:4,color:"#e5a84b",kind:"player"},{id:"goblin",name:"Goblin",x:8,y:5,color:"#65a765",kind:"enemy"}];
const spellTemplates = {
  "Bola de fuego": {shape:"circle",radius:4,color:"#f97316",label:"Bola de fuego",description:"Esfera de 20 pies (4 casillas de radio aprox.)"},
  "Cono de frío": {shape:"cone",radius:3,color:"#60a5fa",label:"Cono de frío",description:"Cono de 15 pies"},
  "Relámpago": {shape:"line",radius:6,color:"#c4b5fd",label:"Relámpago",description:"Línea de 5 pies por 30 pies"}
};

function App() {
  const [edition,setEdition] = useState("2014");
  const [tab,setTab] = useState("board");
  const [character,setCharacter] = useState(()=>createCharacter({
    edition: "2014",
    identity: { name: "Aventurero", className: "Guerrero" },
    progression: { level: 5 },
    abilities: { FUE: 16, DES: 14, CON: 14, INT: 10, SAB: 12, CAR: 8 },
    combat: { maxHp: 24, currentHp: 24, armorClass: 15, hitDice: "5d10" }
  }));
  const [tokens,setTokens] = useState(initialTokens);
  const [areas,setAreas] = useState([]);
  const [selectedTool,setSelectedTool] = useState("select");
  const [selectedSpell,setSelectedSpell] = useState("Bola de fuego");
  const [selectedToken,setSelectedToken] = useState("hero");
  const [room,setRoom] = useState("mesa-demo");
  const [connected,setConnected] = useState(false);
  const [log,setLog] = useState(["Mesa creada. ¡Que comience la aventura!"]);
  const [manualRadius,setManualRadius] = useState(2);
  const stats = getRuleset(edition).abilityScores.map(name => ({ name, score: character.abilities[name] }));
  const modifier = abilityModifier;
  const prof = proficiencyBonus(character.progression.level, edition);
  const activeToken = tokens.find(t=>t.id===selectedToken);
  const boardCells = useMemo(()=>Array.from({length:20*14},(_,i)=>({x:i%20,y:Math.floor(i/20)})),[]);

  const addLog = (message) => setLog(prev=>[message,...prev].slice(0,30));
  const connectRoom = () => {
    if (!socket) return;
    if (!socket.connected) socket.connect();
    socket.off("roll_result").on("roll_result", result => addLog(result.message));
    socket.off("roll_error").on("roll_error", error => addLog(`Error de tirada: ${error.message}`));
    socket.off("table_snapshot").on("table_snapshot", snapshot => {
      setAreas((snapshot || []).filter(e=>e.type==="area").map(e=>e.area));
      setTokens(prev => (snapshot || []).filter(e=>e.type==="token").reduce((list,e)=>list.map(t=>t.id===e.token.id?e.token:t),prev));
      setLog((snapshot || []).filter(e=>e.type==="log").map(e=>e.message).reverse());
    });
    socket.emit("join_room",room);
    socket.off("connect").on("connect",()=>setConnected(true));
    socket.off("disconnect").on("disconnect",()=>setConnected(false));
    socket.off("table_event").on("table_event",event=> {
      if(event.type==="area") setAreas(prev=>[event.area,...prev]);
      if(event.type==="token") setTokens(prev=>prev.map(t=>t.id===event.token.id?event.token:t));
      if(event.type==="log") addLog(event.message);
    });
  };
  const publish = (event) => { if(socket?.connected) socket.emit("table_event",{room,...event}); };
  const placeArea = (x,y,template) => {
    const area={id:crypto.randomUUID(),...template,x,y};
    setAreas(prev=>[area,...prev]); publish({type:"area",area});
    addLog(`Área colocada: ${area.label} (${x+1}, ${y+1}).`);
  };
  const onCellClick = (x,y) => {
    if(selectedTool==="area") {
      placeArea(x,y,{shape:"circle",radius:manualRadius,color:"#a78bfa",label:"Área del DM",description:"Área personalizada"});
      return;
    }
    if(selectedTool==="spell") {
      const template=spellTemplates[selectedSpell];
      placeArea(x,y,template);
      addLog(`El DM ejecuta ${selectedSpell}; se ha generado su área de efecto.`);
      return;
    }
    if(selectedTool==="token" && activeToken) {
      const moved={...activeToken,x,y};
      setTokens(prev=>prev.map(t=>t.id===moved.id?moved:t)); publish({type:"token",token:moved});
      addLog(`${moved.name} se mueve a ${x+1}, ${y+1}.`);
    }
  };
  const roll = (label,bonus=0) => {
    if (!socket?.connected) { addLog("Únete a la mesa para solicitar una tirada al servidor."); return; }
    socket.emit("roll_request",{room,characterName:character.identity.name,actionName:label,formula:`1d20 + (${Number(bonus)||0})`});
  };
  const tabs=[{id:"board",label:"Tablero",icon:Map},{id:"character",label:"Personaje",icon:Shield},{id:"journal",label:"Registro",icon:ScrollText}];

  return <main className="app-shell">
    <header className="topbar">
      <div className="brand"><div className="brand-mark"><Swords size={21}/></div><div><strong>CRÓNICAS</strong><small>VIRTUAL TABLETOP</small></div></div>
      <nav className="main-nav">{tabs.map(t=><button key={t.id} className={tab===t.id?"nav-btn active":"nav-btn"} onClick={()=>setTab(t.id)}><t.icon size={16}/>{t.label}</button>)}</nav>
      <div className="top-actions"><span className={connected?"connection online":"connection"}>{connected?"En línea":"Sin conectar"}</span><button className="edition-select" onClick={()=>setEdition(e=>{const next=e==="2014"?"2024":"2014";setCharacter(prev=>({...prev,edition:next}));return next;})}>D&D 5e · {edition} <span>⌄</span></button></div>
    </header>

    <section className="campaign-strip"><div><span className="eyebrow">CAMPAÑA ACTIVA</span><strong>La cripta del dragón</strong></div><div className="room-connect"><Users size={15}/><input aria-label="Sala" value={room} onChange={e=>setRoom(e.target.value)}/><button onClick={connectRoom}>{connected?"Conectado":"Unirse a mesa"}</button></div></section>

    {tab==="board" && <section className="workspace">
      <aside className="tool-panel">
        <div className="panel-heading"><span>HERRAMIENTAS</span><CircleHelp size={15}/></div>
        {[["select","Seleccionar",Grid2X2],["token","Mover ficha",Users],["area","Área manual",Plus],["spell","Área de conjuro",WandSparkles]].map(([id,label,Icon])=><button key={id} onClick={()=>setSelectedTool(id)} className={selectedTool===id?"tool-btn chosen":"tool-btn"}><Icon size={17}/>{label}</button>)}
        <div className="panel-divider"/>
        <label className="field-label">FICHA ACTIVA</label>
        <select value={selectedToken} onChange={e=>setSelectedToken(e.target.value)}>{tokens.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select>
        {selectedTool==="area" && <><label className="field-label">RADIO (CASILLAS)</label><input type="range" min="1" max="6" value={manualRadius} onChange={e=>setManualRadius(Number(e.target.value))}/><small className="muted">{manualRadius} casillas</small></>}
        {selectedTool==="spell" && <><label className="field-label">CONJURO</label><select value={selectedSpell} onChange={e=>setSelectedSpell(e.target.value)}>{Object.keys(spellTemplates).map(s=><option key={s}>{s}</option>)}</select><p className="hint">{spellTemplates[selectedSpell].description}</p></>}
        <div className="panel-divider"/>
        <div className="legend"><span><i className="dot player"/> Jugadores</span><span><i className="dot enemy"/> Enemigos</span><span><i className="dot aoe"/> Áreas de efecto</span></div>
      </aside>

      <div className="board-column"><div className="board-toolbar"><div><span className="eyebrow">ENCUENTRO</span><strong>Ruinas del bosque — Nivel 1</strong></div><div className="board-meta">20 × 14 casillas <span>·</span> 5 pies / casilla</div></div>
        <div className="board-wrap"><div className="battle-grid" style={{gridTemplateColumns:"repeat(20,minmax(0,1fr))"}}>{boardCells.map(c=><button key={c.y*20+c.x} className="grid-cell" aria-label={`Casilla ${c.x+1}, ${c.y+1}`} onClick={()=>onCellClick(c.x,c.y)}>
          {areas.filter(a=>Math.hypot(c.x-a.x,c.y-a.y)<=a.radius && (a.shape!=="line" || Math.abs(c.y-a.y)<1.2)).map(a=><span key={a.id} className="area-cell" style={{background:a.color}}/>)}
          {tokens.filter(t=>t.x===c.x&&t.y===c.y).map(t=><span key={t.id} className={`token ${t.kind} ${selectedToken===t.id?"selected":""}`} style={{"--token-color":t.color}} title={t.name}>{t.name.slice(0,1)}</span>)}
        </button>)}</div></div>
        <div className="board-footer"><span><Sparkles size={14}/> {areas.length} áreas activas</span><button onClick={()=>setAreas([])}>Limpiar áreas</button></div>
      </div>
      <aside className="right-panel"><div className="panel-heading"><span>ESTADO DE MESA</span><Users size={15}/></div><div className="initiative-card"><span className="eyebrow">PERSONAJES EN ESCENA</span>{tokens.map(t=><button key={t.id} className="scene-token" onClick={()=>setSelectedToken(t.id)}><i style={{background:t.color}}/>{t.name}<span>{t.kind==="enemy"?"Enemigo":"Jugador"}</span></button>)}</div><div className="panel-divider"/><div className="panel-heading"><span>ÚLTIMOS EVENTOS</span></div><div className="mini-log">{log.slice(0,6).map((l,i)=><p key={i}>{l}</p>)}</div><button className="text-action" onClick={()=>setTab("journal")}>Ver registro completo →</button></aside>
    </section>}

    {tab==="character" && <section className="character-layout"><div className="character-main"><div className="section-title"><div><span className="eyebrow">HOJA DE PERSONAJE</span><h1>Tu aventurero</h1></div><span className="edition-tag">Reglas {edition}</span></div><label className="field-label">NOMBRE DEL PERSONAJE</label><input className="character-name" value={character.identity.name} onChange={e=>setCharacter(prev=>({...prev,identity:{...prev.identity,name:e.target.value}}))}/><div className="stat-grid">{stats.map((s,i)=><div className="stat-card" key={s.name}><span>{s.name}</span><strong>{modifier(s.score)>=0?"+" : ""}{modifier(s.score)}</strong><input aria-label={`Puntuación ${s.name}`} type="number" min="1" max="30" value={s.score} onChange={e=>setCharacter(prev=>({...prev,abilities:{...prev.abilities,[s.name]:Number(e.target.value)}}))}/><button onClick={()=>roll(`Prueba de ${s.name}`,modifier(s.score))}>Tirar d20</button></div>)}</div><div className="combat-stats"><div><Heart/><span>Puntos de golpe</span><strong><input type="number" value={character.combat.currentHp} onChange={e=>setCharacter(prev=>({...prev,combat:{...prev.combat,currentHp:Number(e.target.value)}}))}/></strong></div><div><Shield/><span>Clase de armadura</span><strong>15</strong></div><div><Dice5/><span>Competencia</span><strong>+{prof}</strong></div></div></div><aside className="character-side"><BookOpen size={22}/><h3>Ficha en construcción</h3><p>Esta primera base incluye características y tiradas. Añadiremos clases, trasfondos, equipo, conjuros, recursos, rasgos y progresión completa con reglas separadas por edición.</p><button className="primary-btn" onClick={()=>roll("Iniciativa",modifier(stats[1].score))}>Tirar iniciativa</button></aside></section>}

    {tab==="journal" && <section className="journal-layout"><div className="section-title"><div><span className="eyebrow">HISTORIAL COMPARTIDO</span><h1>Registro de la mesa</h1></div><button className="secondary-btn" onClick={()=>setLog([])}>Vaciar registro local</button></div>{log.map((entry,i)=><article className="log-entry" key={i}><span className="log-index">{String(log.length-i).padStart(2,"0")}</span><p>{entry}</p></article>)}</section>}
    <footer className="app-footer"><span>CRÓNICAS VTT <b>·</b> Prototipo de desarrollo</span><span>Tiradas d20 de prueba resueltas por el servidor.</span></footer>
  </main>;
}
export default App;