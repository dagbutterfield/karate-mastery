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
const ui=new E('div'),storage=new Map(),attempts=[];
const art=new Proxy({},{get:(_,key)=>({technique:'data:image/png;base64,AA==',techniqueAlt:String(key)})});
const feedback=new Proxy({},{get:()=>({status:'ok'})});
const norm=s=>String(s).normalize('NFD').toLowerCase().replace(/[^a-z0-9]/g,'');
const context=vm.createContext({console,Intl,Date,Math,JSON,Set,Map,Promise,innerHeight:900,window:{scrollTo(){},addEventListener(){}},document:{createElementNS:(_,tag)=>new E(tag),addEventListener(){}},localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},el:(tag,text,cls)=>new E(tag,text,cls),$:(id)=>ui,Option:class extends E{constructor(t,v){super('option',t);this.value=String(v)}},referenceLink:t=>new E('a',t),dojoKun:{speaker:()=>new E('button','🔊'),stop(){}},zoomableArt:x=>x,STANCE_ART:art,ART_REVIEW_TERMS:[],ART_REVIEW_FEEDBACK:feedback,KATA_DEMOS:new Proxy({},{get:()=>({url:'https://example.com'})}),stanceArt:()=>art.x,dojo:{startKata(){}},attempts,user:null,client:null,page:'kataLab',shuffle:x=>[...x],norm,uuid:(()=>{let x=0;return()=>String(++x)})(),storeKey:'attempts',safeRead:()=>[],clearTimeout(){},setTimeout(){return 1},changePage(){},confirm:()=>false});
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
