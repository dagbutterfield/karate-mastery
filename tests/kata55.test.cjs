/* Dependency-free DOM simulation: module exercise logic, all counted moves, and persistence.
   Not a visual/browser test; deployment smoke test complements this. */
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..'),html=fs.readFileSync(path.join(root,'index.html'),'utf8'),m=html.match(/const kataLab=\(\(\)=>\{[\s\S]*?\n\}\)\(\);/);
assert(m,'kataLab found');
class E{
 constructor(tag,text='',cls=''){this.tagName=tag.toUpperCase();this.nodes=[];this.attrs={};this.style={};this.className=cls||'';this.disabled=false;this.hidden=false;this.open=false;this.value='';this.classList={add:(...ns)=>{this.className=[this.className,...ns].join(' ')},contains:n=>this.className.split(' ').includes(n)};if(text!=null&&text!=='')this.append(text)}
 append(...xs){for(let x of xs){if(x===undefined||x===null||x==='')continue;if(x instanceof E)x.parent=this;this.nodes.push(x)}}
 prepend(x){if(x instanceof E)x.parent=this;this.nodes.unshift(x)}
 replaceChildren(...xs){this.nodes=[];this.append(...xs)}
 replaceWith(x){const i=this.parent.nodes.indexOf(this);this.parent.nodes[i]=x;x.parent=this.parent}
 insertBefore(x,b){let i=this.nodes.indexOf(b);if(i<0)i=this.nodes.length;this.nodes.splice(i,0,x);if(x instanceof E)x.parent=this}
 get children(){return this.nodes.filter(x=>x instanceof E)}
 get firstChild(){return this.nodes[0]}get lastChild(){return this.nodes.at(-1)}
 get nextSibling(){return this.parent?.nodes[this.parent.nodes.indexOf(this)+1]}
 get textContent(){return this.nodes.map(x=>x instanceof E?x.textContent:String(x)).join('')}
 set textContent(x){this.nodes=[];this.append(x)}
 setAttribute(k,v){this.attrs[k]=String(v)} getAttribute(k){return this.attrs[k]}
 add(x){this.append(x)}
 querySelectorAll(sel){const selectors=sel.split(',').map(x=>x.trim());const all=[];function visit(n){for(const x of n.children){if(selectors.some(q=>q.startsWith('.')?x.className.split(' ').includes(q.slice(1)):q.includes('[')?q==='details[open]'&&x.tagName==='DETAILS'&&x.open:x.tagName===q.toUpperCase()))all.push(x);visit(x)}}visit(this);return all}
 querySelector(s){return this.querySelectorAll(s)[0]||null}
 focus(){}scrollIntoView(){}getBoundingClientRect(){return{bottom:0}}
 click(){assert(!this.disabled,'clicked disabled '+this.textContent);this.onclick?.()}
}
// Virtual clock and Web Speech mock: models an iOS-style first-call activation gate.
let now=0,timerNo=0,gesture=false,unlocked=false,spoken=[],voiceSet=[],speechFailure=null,speaking=null;
const tasks=new Map();
function schedule(fn,delay=0){const id=++timerNo;tasks.set(id,{fn,at:now+delay});return id}
function cancel(id){tasks.delete(id)}
function advance(ms){const until=now+ms;let count=0;for(;;){const next=[...tasks].filter(([,t])=>t.at<=until).sort((a,b)=>a[1].at-b[1].at)[0];if(!next)break;assert(++count<1000,'runaway timer');tasks.delete(next[0]);now=next[1].at;next[1].fn()}now=until}
const voices={ja:{lang:'ja-JP',localService:true},da:{lang:'da-DK',localService:true}};
const synth={getVoices:()=>voiceSet,speak(u){
 spoken.push({text:u.text,lang:u.lang,at:now,userGesture:gesture});
 if(!gesture&&!unlocked){u.onerror?.({error:'not-allowed'});return}
 unlocked=true;speaking=u;
 if(speechFailure===u.lang){schedule(()=>{if(speaking===u){speaking=null;u.onerror?.({error:'synthesis-failed'})}},1);return}
 schedule(()=>{if(speaking===u)u.onstart?.()},1);
 schedule(()=>{if(speaking===u){speaking=null;u.onend?.()}},200)
},cancel(){const u=speaking;speaking=null;u?.onerror?.({error:'canceled'})}};
class Utterance{constructor(text){this.text=text}}
class FakeTone{
 constructor(){this.currentTime=now/1000;this.destination={}}
 resume(){return Promise.resolve()}
 createOscillator(){return{frequency:{value:0},connect(){},start(){},stop(){}}}
 createGain(){return{gain:{value:0,exponentialRampToValueAtTime(){}},connect(){}}}
}
const documentEvents=new Map(),windowEvents=new Map(),wakeNavigator={};
const doc={visibilityState:'visible',get hidden(){return this.visibilityState==='hidden'},createElementNS:(_,tag)=>new E(tag),addEventListener:(type,fn)=>documentEvents.set(type,fn)};
const ui=new E('div'),storage=new Map(),attempts=[];
const art=new Proxy({},{get:(_,key)=>({technique:'data:image/png;base64,AA==',techniqueAlt:String(key)})});
const feedback=new Proxy({},{get:()=>({status:'ok'})});
const norm=s=>String(s).normalize('NFD').toLowerCase().replace(/[^a-z0-9]/g,'');
const context=vm.createContext({console,Intl,Date,Math,JSON,Set,Map,Promise,innerHeight:900,window:{scrollTo(){},addEventListener:(type,fn)=>windowEvents.set(type,fn),speechSynthesis:synth,SpeechSynthesisUtterance:Utterance,AudioContext:FakeTone},SpeechSynthesisUtterance:Utterance,document:doc,navigator:wakeNavigator,localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},el:(tag,text,cls)=>new E(tag,text,cls),$:(id)=>ui,Option:class extends E{constructor(t,v){super('option',t);this.value=String(v)}},referenceLink:t=>new E('a',t),dojoKun:{speaker:()=>new E('button','🔊'),stop(){}},zoomableArt:x=>x,STANCE_ART:art,ART_REVIEW_TERMS:[],ART_REVIEW_FEEDBACK:feedback,KATA_DEMOS:new Proxy({},{get:()=>({url:'https://example.com'})}),stanceArt:()=>art.x,dojo:{startKata(){}},attempts,user:null,client:null,page:'kataLab',shuffle:x=>[...x],norm,uuid:(()=>{let x=0;return()=>String(++x)})(),storeKey:'attempts',safeRead:()=>[],clearTimeout:cancel,setTimeout:schedule,changePage(){},confirm:()=>false});
vm.runInContext(fs.readFileSync(path.join(root,'kata/pinan-v55.js'),'utf8'),context);
const lab=m[0].replace('return {enter,session,refresh,stats,refreshInfo:load,openForm,','return {selectForm,learn,home,run,progress,quizStart,audio,getSteps:()=>steps,short,named,da,stance,turnText,partNames,enter,session,refresh,stats,refreshInfo:load,openForm,');
vm.runInContext(lab,context);
const api=vm.runInContext('kataLab',context),data=vm.runInContext('PINAN55',context);
function button(t){const b=ui.querySelectorAll('button').find(x=>x.textContent===t&&!x.disabled);assert(b,'missing button '+t);return b}
function next(){const b=ui.querySelectorAll('button').find(x=>['Næste ›','Se resultat'].includes(x.textContent)&&!x.disabled);assert(b,'advance');b.click()}
function testForm(id){
 api.selectForm(id);const moves=api.getSteps();assert.equal(moves.length,20);
 assert.deepEqual(Array.from(moves.filter(x=>x.kiai).map(x=>x.n)),id===4?[8,20]:[8,16]);
 for(let i=0;i<20;i++){api.learn(i);assert(ui.textContent.includes('Trin '+(i+1)+' / 20'));assert(ui.textContent.includes(api.short(moves[i])));assert(ui.textContent.includes(api.stance(moves[i])))}
 api.audio();assert(ui.textContent.includes('Trin 20'));api.home();
 // Route: all 20 exact answers; click the documented correct movement.
 api.run('route',0);for(const move of moves){button(api.turnText[move.t]).click();next()}assert(ui.textContent.includes('20 af 20'));
 // Full test: all 20, including correct kiai; each answer stored separately.
 api.run('test',3);for(const move of moves){const entry=ui.querySelector('input');entry.value=api.named(move);entry.onkeydown({key:'Enter',preventDefault(){}})}assert(ui.textContent.includes('20 af 20'));
 // Multiple choice: all 20, correct technique/side then correct kiai.
 api.run('next',1);
 for(const [i,move] of moves.entries()){
  const stand=id>=3?(id===3?[2,16,17]:[1,4,12,15]).includes(i):[5,12,17].includes(i)||id===2&&[2,16].includes(i);
  button(stand?(['Hidari','Migi'][move.side]+' '+api.stance(move)):api.short(move)).click();
  button(move.kiai?'Med kiai':'Uden kiai').click();next()
 }assert(ui.textContent.includes('20 af 20'));
 // Wrong: identify the changed row by comparing displayed text to the source-of-truth.
 api.run('wrong',0);
 for(let i=0;i<20;i+=4){const group=moves.slice(i,i+4);const changed=ui.querySelectorAll('button').find(b=>group.some(x=>b.textContent.startsWith(x.n+' · ')&&b.textContent!==x.n+' · '+api.named(x)));assert(changed,'altered row');changed.click();for(const x of group.filter(x=>x.kiai)){const b=ui.querySelectorAll('button').find(b=>b.getAttribute('aria-label')==='Kiai på trin '+x.n);assert(b);b.click()}button('Tjek svar').click();next()}assert(ui.textContent.includes('5 af 5'));
 // Build repeated tokens on compound steps, including Kiai.
 api.run('build',0);
 for(let i=0;i<8;i++){const heading=ui.textContent.match(/Trin (\d+) · /);assert(heading);const move=moves[Number(heading[1])-1];const words=api.named(move).replaceAll('·',' ').trim().split(/\s+/);for(const w of words){const bank=ui.querySelector('.ktWords');const b=bank.children.find(x=>x.textContent.toLowerCase()===w.toLowerCase());assert(b,'word '+w);b.click()}button('Tjek svar').click();next()}assert(ui.textContent.includes('8 af 8'));
 assert.equal(api.progress().done,5);
 console.log('PASS: form',id,'20 lessons; route, full test, next, Find fejlen, Build; audio controls, independent results.');
}
for(let id=0;id<5;id++)testForm(id);
assert.equal(attempts.length,25);
assert.equal(new Set(attempts.map(x=>x.category.split(' · ').slice(0,2).join(' · '))).size,5);
for(const id of [3,4]){const steps=data.seq(id);assert(steps.every(s=>s.detail&&s.point.length===2));assert(steps.filter(s=>s.t>=4).length>=3)}
console.log('PASS: 25 independently stored exercise results, all 100 lessons.');
// A missed last kiai must fail, then the review link must open precisely step 20.
api.selectForm(4);api.run('test',3);const ni=api.getSteps();
for(const move of ni){const entry=ui.querySelector('input');entry.value=move.n===20?api.short(move):api.named(move);entry.onkeydown({key:'Enter',preventDefault(){}})}
assert(ui.textContent.includes('19 af 20'));assert(ui.textContent.includes('Kiai · 19 af 20 korrekte'));button('Øv trin 20').click();assert(ui.textContent.includes('Trin 20 / 20'));assert(ui.textContent.includes('Afslut'));
// An extra kiai on step 1 must be specifically rejected.
api.run('next',1);button(api.short(ni[0])).click();button('Med kiai').click();assert(ui.textContent.includes('Du tilføjede et ekstra kiai'));assert(ui.textContent.includes('Korrekt svar'));
console.log('PASS: missing final kiai, extra kiai, and accurate last-step review.');

// Test the actual audio controls, real callback ordering and cancellation.
function userClick(t){gesture=true;try{button(t).click()}finally{gesture=false}}
function setting(label,value){const labelNode=ui.querySelectorAll('label').find(n=>n.textContent.startsWith(label));const select=labelNode?.querySelector('select');assert(select,'missing '+label);select.value=String(value);select.onchange()}
function audioSetup({sound=1,available=[voices.ja,voices.da],failure=null,moves=2,repeats=1}={}){
 api.selectForm(4);api.audio();tasks.clear();spoken=[];unlocked=false;voiceSet=available;speechFailure=failure;
 setting('Lyd',sound);setting('Til',moves-1);setting('Pause efter hvert trin',0);setting('Gentagelser',repeats-1);
}
audioSetup({sound:0,repeats:2});
userClick('Start');
assert.equal(spoken.length,1);assert.equal(spoken[0].text,'さん、に、いち');assert.equal(spoken[0].userGesture,true);
advance(2999);assert.equal(spoken.length,1);advance(1);assert.equal(spoken.length,2);
assert.equal(spoken[1].lang,'ja-JP');assert.equal(spoken[1].userGesture,false);
advance(10000);assert.equal(spoken.filter(x=>x.lang==='ja-JP').length,5);assert.equal(spoken.filter(x=>x.lang==='da-DK').length,4);assert(ui.textContent.includes('Færdig · 2 runde(r).'));
console.log('PASS: speech unlock in Start gesture, full countdown, mixed audio, range and repeat.');
audioSetup({sound:0,available:[voices.ja]});
userClick('Start');advance(10000);
assert(ui.textContent.includes('Dansk oplæsning var ikke tilgængelig; japansk blev afspillet.'));assert.equal(spoken.length,3);
audioSetup({sound:0,failure:'da-DK'});userClick('Start');advance(10000);
assert(ui.textContent.includes('Færdig'));assert.equal(spoken.filter(x=>x.lang==='da-DK').length,1);assert.equal(spoken.filter(x=>x.lang==='ja-JP').length,3);
console.log('PASS: missing or failing Danish voice does not stop Japanese training.');
audioSetup({sound:2});userClick('Start');advance(3001);
assert.equal(spoken[1].text,'いち');userClick('Pause');const length=spoken.length;advance(20000);assert.equal(spoken.length,length);
userClick('Fortsæt');assert.equal(spoken.at(-1).text,'いち');assert.equal(spoken.at(-1).userGesture,true);
advance(1500);userClick('Stop');const stopLength=spoken.length;advance(20000);assert.equal(spoken.length,stopLength);assert(ui.textContent.includes('Stoppet'));
console.log('PASS: numbers, pause/resume, stop and no stale utterances.');
audioSetup({sound:1,available:[voices.da]});userClick('Start');
assert(ui.textContent.includes('Kunne ikke afspille japansk'));userClick('Start med kort signal');advance(12000);
assert(ui.textContent.includes('Færdig'));assert.equal(spoken.length,0);
audioSetup({sound:1,failure:'ja-JP'});userClick('Start');advance(2);assert(ui.textContent.includes('Kunne ikke afspille japansk'));advance(5000);assert.equal(spoken.length,1);
audioSetup({sound:1});userClick('Start');api.home();advance(20000);assert.equal(spoken.length,1);
console.log('PASS: Japanese error, signal fallback, and leaving during countdown.');

// Screen Wake Lock: test grant, release, visibility and races using actual session buttons.
(async()=>{
 const locks=[];let requests=0,deferred=null,mode='grant';
 class Lock{
  constructor(){this.released=false;this.listeners=[];locks.push(this)}
  addEventListener(type,fn){assert.equal(type,'release');this.listeners.push(fn)}
  release(){if(!this.released){this.released=true;this.listeners.forEach(fn=>fn())}return Promise.resolve()}
 }
 wakeNavigator.wakeLock={request(type){
  assert.equal(type,'screen');requests++;
  if(mode==='deny')return Promise.reject(new Error('NotAllowedError'));
  if(mode==='defer')return new Promise(resolve=>{deferred=()=>resolve(new Lock())});
  return Promise.resolve(new Lock())
 }};
 const flush=()=>new Promise(resolve=>setImmediate(resolve));
 const active=()=>locks.filter(x=>!x.released);
 audioSetup({sound:3});assert.equal(requests,0);
 userClick('Start');await flush();assert.equal(active().length,1);assert(ui.textContent.includes('Skærmen holdes vågen under træning.'));
 userClick('Pause');assert.equal(active().length,0);assert(!ui.textContent.includes('Skærmen holdes vågen under træning.'));
 userClick('Fortsæt');await flush();assert.equal(active().length,1);
 userClick('Stop');assert.equal(active().length,0);
 console.log('PASS: wake lock only during active playback, Pause/Fortsæt/Stop.');
 audioSetup({sound:3});userClick('Start');await flush();advance(10000);assert(ui.textContent.includes('Færdig'));assert.equal(active().length,0);
 audioSetup({sound:3});userClick('Start');await flush();api.home();assert.equal(active().length,0);
 console.log('PASS: wake lock released on completed training and leaving the page.');
 audioSetup({sound:3});mode='defer';userClick('Start');assert(deferred);userClick('Stop');deferred();await flush();assert.equal(active().length,0);assert(!ui.textContent.includes('Skærmen holdes vågen under træning.'));
 // Late grant in a previous session never affects the next running session.
 audioSetup({sound:3});userClick('Start');const previousGrant=deferred;userClick('Pause');
 mode='grant';userClick('Fortsæt');await flush();assert.equal(active().length,1);previousGrant();await flush();assert.equal(active().length,1);
 // Preserve the existing privacy/battery behavior: leaving the foreground stops audio.
 doc.visibilityState='hidden';documentEvents.get('visibilitychange')();await flush();assert.equal(active().length,0);assert(ui.textContent.includes('Afspilning stoppet, da siden blev skjult.'));
 doc.visibilityState='visible';userClick('Start');await flush();assert.equal(active().length,1);assert(ui.textContent.includes('Skærmen holdes vågen under træning.'));
 windowEvents.get('pagehide')();assert.equal(active().length,0);api.home();
 console.log('PASS: stale wake requests, background stop, restart on return and pagehide.');
 audioSetup({sound:3});mode='deny';userClick('Start');await flush();assert(ui.textContent.includes('Kunne ikke holde skærmen vågen.'));advance(10000);assert(ui.textContent.includes('Færdig'));assert.equal(active().length,0);
 delete wakeNavigator.wakeLock;audioSetup({sound:3});userClick('Start');assert(ui.textContent.includes('browseren understøtter ikke at holde skærmen vågen.'));advance(10000);assert(ui.textContent.includes('Færdig'));
 console.log('PASS: denied or unsupported Wake Lock never blocks audio training.');
})().catch(err=>{console.error(err);process.exitCode=1});
