const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const crypto = require('crypto');
const app = express();
const server = http.createServer(app);
const io = new Server(server);
app.use(express.static('public'));
const rooms = new Map();
const COLORS = ['red','blue','black','yellow'];
function makeDeck(){
  const d=[]; for(const color of COLORS) for(let n=1;n<=13;n++) for(let copy=0;copy<2;copy++) d.push({id:crypto.randomUUID(),color,n});
  d.push({id:crypto.randomUUID(),joker:true},{id:crypto.randomUUID(),joker:true});
  for(let i=d.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[d[i],d[j]]=[d[j],d[i]];} return d;
}
function publicRoom(r){return {code:r.code,players:r.players.map(p=>({id:p.id,name:p.name,ready:p.ready,seat:p.seat})),started:r.started,turn:r.turn,discard:r.discard,indicator:r.indicator,opened:r.opened};}
function emitRoom(r){io.to(r.code).emit('room:update',publicRoom(r));}
function startGame(r){
  if(r.players.length!==4) return false;
  const deck=makeDeck(); r.indicator=deck.pop(); r.okey={color:r.indicator.color,n:r.indicator.n===13?1:r.indicator.n+1};
  r.players.forEach((p,i)=>{p.hand=deck.splice(0,i===0?22:21);p.hand.sort((a,b)=>String(a.color).localeCompare(String(b.color))||(a.n||0)-(b.n||0));p.ready=false;});
  r.deck=deck;r.discard=[];r.turn=0;r.started=true;r.opened={};return true;
}
function sendPrivate(r){for(const p of r.players){const hand=p.hand.map(t=>({...t,isOkey:!t.joker&&t.color===r.okey.color&&t.n===r.okey.n}));io.to(p.id).emit('game:hand',{hand,deckCount:r.deck.length,indicator:r.indicator,okey:r.okey,discard:r.discard});}}
io.on('connection',socket=>{
 socket.on('room:create',({name},cb)=>{const code=crypto.randomBytes(3).toString('hex').toUpperCase();const p={id:socket.id,name:String(name||'Oyuncu').slice(0,18),seat:0,ready:false,hand:[]};const r={code,players:[p],started:false,turn:0,discard:[],opened:{}};rooms.set(code,r);socket.join(code);cb({ok:true,code,room:publicRoom(r)});});
 socket.on('room:join',({name,code},cb)=>{const r=rooms.get(String(code||'').toUpperCase());if(!r)return cb({ok:false,error:'Bu oda bulunamadı.'});if(r.started)return cb({ok:false,error:'Oyun başlamış.'});if(r.players.length>=4)return cb({ok:false,error:'Oda dolu.'});const p={id:socket.id,name:String(name||'Oyuncu').slice(0,18),seat:r.players.length,ready:false,hand:[]};r.players.push(p);socket.join(r.code);cb({ok:true,code:r.code,room:publicRoom(r)});emitRoom(r);});
 socket.on('game:start',({code},cb)=>{const r=rooms.get(code);if(!r)return cb?.({ok:false,error:'Oda bulunamadı.'});if(r.players.length!==4)return cb?.({ok:false,error:'Başlamak için 4 oyuncu gerekli.'});if(!startGame(r))return cb?.({ok:false,error:'Oyun başlatılamadı.'});sendPrivate(r);emitRoom(r);cb?.({ok:true});});
 socket.on('game:draw',({code,source},cb)=>{const r=rooms.get(code);if(!r||!r.started)return cb?.({ok:false,error:'Aktif oyun yok.'});const p=r.players[r.turn];if(!p||p.id!==socket.id)return cb?.({ok:false,error:'Sıra sende değil.'});if(p.hand.length>=22)return cb?.({ok:false,error:'Önce taş atmalısın.'});let tile;if(source==='discard'){tile=r.discard.pop();if(!tile)return cb?.({ok:false,error:'Atılan taş yok.'});}else tile=r.deck.pop();if(!tile)return cb?.({ok:false,error:'Ortada taş kalmadı.'});p.hand.push(tile);p.hand.sort((a,b)=>String(a.color).localeCompare(String(b.color))||(a.n||0)-(b.n||0));sendPrivate(r);emitRoom(r);cb?.({ok:true});});
 socket.on('game:discard',({code,tileId},cb)=>{const r=rooms.get(code);if(!r||!r.started)return cb?.({ok:false,error:'Aktif oyun yok.'});const p=r.players[r.turn];if(!p||p.id!==socket.id)return cb?.({ok:false,error:'Sıra sende değil.'});if(p.hand.length!==22)return cb?.({ok:false,error:'Önce taş çekmelisin.'});const i=p.hand.findIndex(t=>t.id===tileId);if(i<0)return cb?.({ok:false,error:'Taş bulunamadı.'});r.discard.push(p.hand.splice(i,1)[0]);r.turn=(r.turn+1)%4;sendPrivate(r);emitRoom(r);cb?.({ok:true});});
 socket.on('disconnect',()=>{for(const [code,r] of rooms){const i=r.players.findIndex(p=>p.id===socket.id);if(i>=0){if(r.started){r.players[i].name+=' (bağlantı koptu)';}else{r.players.splice(i,1);r.players.forEach((p,j)=>p.seat=j);if(!r.players.length)rooms.delete(code);}emitRoom(r);}}});
});
const port = process.env.PORT || 3000;

server.listen(port, '0.0.0.0', () => {
  console.log(`KOÇ 101 running on port ${port}`);
  console.log('Telefon adresi: http://192.168.1.130:3000');
});
