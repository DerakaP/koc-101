const socket=io();let roomCode=null,hand=[],selected=null,me=null,room=null,arrangedGroups=[];
const $=id=>document.getElementById(id);
function note(t){$('notice').textContent=t}
function showRoom(r){room=r;$('lobby').classList.add('hidden');$('table').classList.remove('hidden');$('code').textContent=r.code;for(let i=0;i<4;i++){const p=r.players.find(x=>x.seat===i);$('seat'+i).textContent=p?(p.id===socket.id?'★ '+p.name:p.name):'Boş koltuk';}$('start').disabled=r.players.length!==4||r.started;$('start').textContent=r.started?'Oyun başladı':`Oyunu başlat (${r.players.length}/4)`;$('turn').textContent=r.started?(r.players[r.turn]?.id===socket.id?'SIRA SENDE':'Diğer oyuncunun sırası'):'4 oyuncu bekleniyor';updateControls();}
function updateControls(){const mine=room?.started&&room.players[room.turn]?.id===socket.id;$('drawDeck').disabled=!mine||hand.length>=22;$('drawDiscard').disabled=!mine||hand.length>=22;$('discard').disabled=!mine||hand.length!==22||!selected;$('autoArrange').disabled=!room?.started||hand.length<3;}
function tileElement(t){const el=document.createElement('div');el.className='tile '+(t.color||'')+(selected===t.id?' selected':'');el.textContent=t.joker?'★':t.n;const sm=document.createElement('small');sm.textContent=t.joker?'JOKER':t.isOkey?'OKEY':t.color.toUpperCase();el.appendChild(sm);el.onclick=()=>{selected=selected===t.id?null:t.id;renderHand();};return el;}
function renderHand(){
 const root=$('hand');root.innerHTML='';const byId=new Map(hand.map(t=>[t.id,t]));const used=new Set();
 for(const group of arrangedGroups){const wrap=document.createElement('div');wrap.className='hand-group '+(group.type==='PER'?'set':'run');const label=document.createElement('span');label.className='group-label';label.textContent=group.type;wrap.appendChild(label);for(const id of group.ids){const t=byId.get(id);if(t){wrap.appendChild(tileElement(t));used.add(id);}}if(wrap.children.length>1)root.appendChild(wrap);}
 const loose=document.createElement('div');loose.className='hand-loose';for(const t of hand)if(!used.has(t.id))loose.appendChild(tileElement(t));if(loose.children.length)root.appendChild(loose);
 $('handCount').textContent=hand.length+' taş';updateControls();
}
function popcount(x){let n=0;while(x){x&=x-1;n++;}return n;}
function autoArrange(){
 const tiles=hand.slice(0,22),n=tiles.length;if(n<3)return;
 const wild=tiles.map(t=>!!(t.joker||t.isOkey)),byColorNumber=new Map(),wilds=[];
 tiles.forEach((t,i)=>{if(wild[i]){wilds.push(i);return;}const key=t.color+':'+t.n;if(!byColorNumber.has(key))byColorNumber.set(key,[]);byColorNumber.get(key).push(i);});
 const candidates=new Map();
 function addCandidate(indices,type){if(indices.length<3)return;let mask=0,w=0;for(const i of indices){mask|=(1<<i);if(wild[i])w++;}const old=candidates.get(mask);if(!old||w<old.w)candidates.set(mask,{mask,w,type,ids:indices.slice()});}
 // Seri: aynı renkte ardışık sayılar; joker/okey eksik sayının yerine geçebilir.
 for(const color of ['red','blue','black','yellow'])for(let start=1;start<=13;start++)for(let len=3;start+len-1<=13;len++){
   const slots=[];for(let num=start;num<start+len;num++){const opts=(byColorNumber.get(color+':'+num)||[]).concat(wilds);slots.push(opts);}
   const chosen=[];function build(pos,mask){if(pos===slots.length){addCandidate(chosen,'SERİ');return;}for(const idx of slots[pos]){const bit=1<<idx;if(!(mask&bit)){chosen.push(idx);build(pos+1,mask|bit);chosen.pop();}}}build(0,0);
 }
 // Per: aynı sayıdan farklı renkler; eksik renkler jokerle tamamlanabilir.
 const colors=['red','blue','black','yellow'];
 for(let num=1;num<=13;num++)for(const size of [3,4]){
   function chooseColors(pos,picked){if(picked.length===size){const slots=picked.map(c=>(byColorNumber.get(c+':'+num)||[]).concat(wilds));const chosen=[];function build(k,mask){if(k===slots.length){addCandidate(chosen,'PER');return;}for(const idx of slots[k]){const bit=1<<idx;if(!(mask&bit)){chosen.push(idx);build(k+1,mask|bit);chosen.pop();}}}build(0,0);return;}for(let i=pos;i<=colors.length-(size-picked.length);i++){picked.push(colors[i]);chooseColors(i+1,picked);picked.pop();}}
   chooseColors(0,[]);
 }
 const byTile=Array.from({length:n},()=>[]);for(const c of candidates.values())for(let i=0;i<n;i++)if(c.mask&(1<<i))byTile[i].push(c);
 const memo=new Map();
 function solve(mask){if(!mask)return {covered:0,w:0,count:0,choice:null,next:0};const cached=memo.get(mask);if(cached)return cached;let first=0;while(!(mask&(1<<first)))first++;
   const rest=mask&~(1<<first),skip=solve(rest);let best={covered:skip.covered,w:skip.w,count:skip.count,choice:null,next:rest};
   for(const c of byTile[first])if((c.mask&mask)===c.mask){const sub=solve(mask^c.mask);const cand={covered:sub.covered+popcount(c.mask),w:sub.w+c.w,count:sub.count+1,choice:c,next:mask^c.mask};if(cand.covered>best.covered||(cand.covered===best.covered&&(cand.w<best.w||(cand.w===best.w&&cand.count<best.count))))best=cand;}
   memo.set(mask,best);return best;
 }
 let mask=(1<<n)-1;const result=solve(mask),groups=[];while(mask){const state=memo.get(mask);if(!state)break;if(state.choice){groups.push({type:state.choice.type,ids:state.choice.ids.map(i=>tiles[i].id)});}mask=state.next;}
 arrangedGroups=groups;const grouped=new Set(groups.flatMap(g=>g.ids));hand=groups.flatMap(g=>g.ids.map(id=>tiles.find(t=>t.id===id))).concat(tiles.filter(t=>!grouped.has(t.id)));
 selected=null;renderHand();const covered=result.covered;$('handCount').textContent=`${hand.length} taş · ${covered} taş gruplandı`;
}
function enter(data){roomCode=data.code;room=data.room;showRoom(room);note('');}
$('create').onclick=()=>{const name=$('name').value.trim()||'Oyuncu';socket.emit('room:create',{name},res=>res.ok?enter(res):note(res.error));};
$('join').onclick=()=>{const name=$('name').value.trim()||'Oyuncu';socket.emit('room:join',{name,code:$('roomCode').value.trim().toUpperCase()},res=>res.ok?enter(res):note(res.error));};
$('start').onclick=()=>socket.emit('game:start',{code:roomCode},res=>{if(!res?.ok)note(res?.error||'Oyun başlatılamadı');});
$('drawDeck').onclick=()=>socket.emit('game:draw',{code:roomCode,source:'deck'},res=>{if(!res.ok)note(res.error)});
$('drawDiscard').onclick=()=>socket.emit('game:draw',{code:roomCode,source:'discard'},res=>{if(!res.ok)note(res.error)});
$('discard').onclick=()=>socket.emit('game:discard',{code:roomCode,tileId:selected},res=>{if(!res.ok)note(res.error);else selected=null;});
$('autoArrange').onclick=autoArrange;
$('copy').onclick=()=>navigator.clipboard?.writeText(roomCode).then(()=>$('copy').textContent='Kopyalandı');
socket.on('room:update',showRoom);
socket.on('game:hand',data=>{hand=data.hand;selected=null;arrangedGroups=[];$('deckCount').textContent=data.deckCount;$('indicator').textContent=data.indicator?(data.indicator.joker?'Joker':data.indicator.n+' '+data.indicator.color):'—';const d=data.discard?.at(-1);$('lastDiscard').textContent=d?(d.joker?'★':d.n+' '+d.color):'—';renderHand();});
