const express=require("express"),http=require("http"),{Server}=require("socket.io"),crypto=require("crypto");
const app=express(),server=http.createServer(app),io=new Server(server);
app.use(express.static("public"));
const rooms=new Map(), NAMES=["Red","Green","Yellow","Blue"];
const START=[0,13,26,39], SAFE=[0,8,13,21,26,34,39,47];
function fresh(){return {players:[null,null,null,null],tokens:Array.from({length:4},()=>[-1,-1,-1,-1]),turn:0,dice:null,phase:"waiting",message:"Waiting for players to join.",winner:null,roomId:""}}
function snap(r){return {...r,players:r.players.map(p=>p?{name:p.name,connected:p.connected}:null)}}
function makeRoomId(){return crypto.randomBytes(3).toString("hex").toUpperCase()}
function valid(r,p,t){let v=r.tokens[p][t],d=r.dice;if(d==null||r.phase!=="move"||p!==r.turn||v===56)return false;if(v===-1)return d===6;return v+d<=56}
function moves(r){return r.tokens[r.turn].map((_,i)=>i).filter(i=>valid(r,r.turn,i))}
function advance(r){r.dice=null;r.phase="roll";r.turn=(r.turn+1)%4;r.message=NAMES[r.turn]+" player's turn."}
io.on("connection",socket=>{
 socket.on("createRoom",({name},cb)=>{let id=makeRoomId();while(rooms.has(id))id=makeRoomId();let r=fresh();r.roomId=id;rooms.set(id,r);join(socket,r,0,name);cb?.({ok:true,roomId:id,player:0,state:snap(r)});});
 socket.on("joinRoom",({roomId:id,name},cb)=>{let r=rooms.get(String(id||"").toUpperCase());if(!r)return cb?.({ok:false,error:"Room not found. Check the invite link."});let p=r.players.findIndex(x=>!x);if(p<0)return cb?.({ok:false,error:"This room already has four players."});join(socket,r,p,name);cb?.({ok:true,roomId:r.roomId,player:p,state:snap(r)});});
 function join(s,r,p,name){s.join(r.roomId);s.data.roomId=r.roomId;s.data.player=p;r.players[p]={id:s.id,name:String(name||NAMES[p]+" Player").slice(0,22),connected:true};r.message=r.players.filter(Boolean).length===4?"All players joined! Red starts.":"Waiting for "+(4-r.players.filter(Boolean).length)+" more player(s).";if(r.players.every(Boolean))r.phase="roll";io.to(r.roomId).emit("state",snap(r));}
 socket.on("roll",cb=>{let r=rooms.get(socket.data.roomId),p=player(r,socket);if(!r||p!==r.turn||r.phase!=="roll"||!r.players.every(Boolean))return cb?.({ok:false});r.dice=1+Math.floor(Math.random()*6);let m=moves(r);if(!m.length){let six=r.dice===6;r.message="Rolled "+r.dice+". No moves available.";if(six){r.dice=null;r.phase="roll";}else advance(r);}else{r.phase="move";r.message=NAMES[p]+" rolled "+r.dice+". Choose a token."; }io.to(r.roomId).emit("state",snap(r));cb?.({ok:true,dice:r.dice});});
 socket.on("move",({token},cb)=>{let r=rooms.get(socket.data.roomId),p=player(r,socket),t=Number(token);if(!r||p!==r.turn||!Number.isInteger(t)||!valid(r,p,t))return cb?.({ok:false,error:"That move is not valid."});let old=r.tokens[p][t],next=old===-1?0:old+r.dice;r.tokens[p][t]=next;let capture=false;if(next<51){let cell=(START[p]+next)%52;if(!SAFE.includes(cell)){for(let q=0;q<4;q++)if(q!==p)for(let k=0;k<4;k++){let v=r.tokens[q][k];if(v>=0&&v<51&&(START[q]+v)%52===cell){r.tokens[q][k]=-1;capture=true;}}}}
 let won=r.tokens[p].every(v=>v===56),six=r.dice===6;r.message=(capture?"Captured an opponent! ":"")+(won?NAMES[p]+" wins the game!":six?"Rolled a 6 — roll again.":NAMES[p]+" moved token "+(t+1)+".");r.dice=null;if(won){r.phase="finished";r.winner=p;}else if(six){r.phase="roll";}else advance(r);io.to(r.roomId).emit("state",snap(r));cb?.({ok:true});});
 socket.on("restart",()=>{let r=rooms.get(socket.data.roomId),p=player(r,socket);if(!r||p!==0)return;r.tokens=Array.from({length:4},()=>[-1,-1,-1,-1]);r.turn=0;r.dice=null;r.phase=r.players.every(Boolean)?"roll":"waiting";r.winner=null;r.message="New game started. Red goes first.";io.to(r.roomId).emit("state",snap(r));});
 socket.on("disconnect",()=>{let r=rooms.get(socket.data.roomId),p=player(r,socket);if(!r||p<0)return;r.players[p].connected=false;r.message=r.players[p].name+" disconnected.";io.to(r.roomId).emit("state",snap(r));});
});
function player(r,s){return r?r.players.findIndex(x=>x&&x.id===s.id):-1}
const PORT=process.env.PORT||3000;server.listen(PORT,()=>console.log("Ludo server listening on "+PORT));