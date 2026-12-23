'use strict'
const $ = id => document.getElementById(id)
const C = DB.clips, ids = Object.keys(C), tested = ids.filter(i=>C[i].judge)
const genres = {ballet:'Ballet',contemporary:'Contemporary',hiphop:'Hip-hop',kpop:'K-pop',salsa:'Salsa'}
const models = {'kling3.0':'Kling 3.0','seedance2.0':'Seedance 2.0','runwaygen4.5':'Runway Gen-4.5','wan2.2':'Wan 2.2',ltx25:'LTX-2.5',hunyuan15:'HunyuanVideo 1.5',longcat:'LongCat-Video',mochi:'Mochi 1',cogvideox:'CogVideoX'}
const dims = ['Genre fidelity','Body plausibility','Technique recognizability','Motion & choreography','Performance expressivity','Visual quality','Overall dance quality']
const rubric = ['Does the movement vocabulary fit the requested genre? Styling alone cannot establish genre.','Do anatomy, balance, weight shifts and contact with the floor look physically plausible?','Are the requested actions recognizable and performed in the idiom of the genre?','Do the movements form a coherent phrase with purposeful transitions at the requested complexity?','Look for dynamic contrast, accents, commitment, release and projection. Both softness and force can be expressive.','Is the image stable and clear enough to see the full performance?','Rate the performance as a whole. Dancers score this directly, independently of the arithmetic mean of the other dimensions.']
const fails = ['Wrong genre vocabulary','Missing technique','Anatomical distortion','Foot sliding or implausible motion','Low movement complexity','Incoherent choreography','Visual artifacts','Camera or framing issue']
const escapeText = s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const nameOf = i=>models[C[i].g]
const label = p=>{const [g,l,t]=p.split('_');return [genres[g],['','Easy','Medium','Hard'][+l[1]],t==='t1'?'Concise':'Detailed'].join(' · ')}
const options = map=>Object.entries(map).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')
const mean = a=>a.reduce((x,y)=>x+y,0)/a.length
const table = (heads,rows)=>'<div class="scroll"><table><thead><tr>'+heads.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
const scores = scorePlot
const video = (i,hero=false,start=.1)=>'<video muted playsinline loop preload="metadata" '+(hero?'tabindex="-1"':'controls')+' aria-label="'+genres[C[i].p.split('_')[0]]+' dance clip" src="media/'+i+'.mp4#t='+start+'"></video>'
let motion = !matchMedia('(prefers-reduced-motion: reduce)').matches
const play = v=>v.play().catch(()=>{})
const observer = new IntersectionObserver(entries=>{
  for(const {target:v,isIntersecting} of entries){
    if(isIntersecting && !v.closest('[hidden]') && motion && !v.hasAttribute('data-still') && !$('detail').open) play(v)
    if(!isIntersecting) v.pause()
  }
},{threshold:.15})
function render(id,html){
  const root=$(id)
  root.querySelectorAll('video').forEach(v=>{observer.unobserve(v);v.pause()})
  root.innerHTML=html
  root.querySelectorAll('video').forEach(v=>observer.observe(v))
}
function toggle(){
  $('motion').textContent=motion?'Ⅱ   Pause motion':'▷   Play motion'
  document.querySelectorAll('main video').forEach(v=>{
    if(!motion) v.pause()
    else {observer.unobserve(v);observer.observe(v)}
  })
}
$('motion').onclick=()=>{motion=!motion;toggle()}
const covers=['DV-35611940ED','DV-3D591CF0B6','DV-E0983B1C3F','DV-86514E6D18','DV-24EE1A8D1A']
render('strip',covers.map(i=>'<button data-id="'+i+'">'+video(i,true)+'<b>'+genres[C[i].p.split('_')[0]]+'</b></button>').join(''))
toggle()
$('strip').onclick=e=>{
  const i=e.target.closest('button')?.dataset.id
  if(!i)return
  const [g,l,t]=C[i].p.split('_')
  $('genre').value=g;$('level').value=l;$('wording').value=t;$('model').value='all'
  explore();location.hash='explore'
}

const pairs=[['NV-DCC52FA2A6','DV-23D2957F95'],['DV-916A253CFE','NV-6351309802']]
for(const p of Object.keys(DB.prompts).sort()){
  if(pairs.some(([i])=>C[i].p===p)) continue
  const group=ids.filter(i=>C[i].p===p)
  const candidates=group.flatMap(i=>group.filter(j=>C[i].scores[6]>C[j].scores[6]&&C[i].scores[5]<C[j].scores[5]).map(j=>[i,j]))
  if(candidates.length)pairs.push(pairs.length%2?candidates[0]:candidates[0].reverse())
}
let current=0
function compare(){
  const p=C[pairs[current][0]].p
  $('pairLabel').textContent=label(p);$('pairPrompt').textContent=DB.prompts[p]
  $('reveal').innerHTML=''
  render('pairs',pairs[current].map((i,k)=>'<div>'+video(i)+'<button class="button" data-k="'+k+'">I prefer '+('AB'[k])+'</button></div>').join(''))
}
$('next').onclick=()=>{current=(current+1)%pairs.length;compare()}
$('pairs').onclick=e=>{
  if(!e.target.matches('button'))return
  const pair=pairs[current], a=pair.map(i=>C[i].scores), k=Number(e.target.dataset.k)
  $('pairs').querySelectorAll('button').forEach((b,j)=>b.classList.toggle('dark',j===k))
  const win=Number(a[1][6]>a[0][6])
  $('reveal').innerHTML='<h3>You picked '+('AB'[k])+'. The dancers rated '+('AB'[win])+' higher for overall dance quality.</h3><p>'+nameOf(pair[1-win])+' scored higher for visual quality. These examples were selected to show where those judgments differ.</p>'+scores(pair.map((i,j)=>'AB'[j]+' · '+nameOf(i)),a)
}
compare()
$('genre').innerHTML=options(genres)
$('model').innerHTML=options({all:'All generators',...models})
$('rubric').innerHTML=dims.map((d,k)=>'<dt>'+d+'</dt><dd>'+rubric[k]+'</dd>').join('')
function explore(){
  const p=['genre','level','wording'].map(k=>$(k).value).join('_')
  const list=ids.filter(i=>C[i].p===p&&['all',C[i].g].includes($('model').value)).sort((i,j)=>nameOf(i).localeCompare(nameOf(j)))
  $('prompt').textContent=DB.prompts[p];$('count').textContent=list.length+' of 9 generators'
  $('grid').classList.toggle('single',list.length===1)
  render('grid',list.map(i=>'<div class="clip">'+video(i)+'<button class="row" data-id="'+i+'">'+nameOf(i)+'<span>Ratings ↗</span></button></div>').join(''))
}
for(const key of ['genre','level','wording','model'])$(key).onchange=explore
$('restart').onclick=()=>document.querySelectorAll('#grid video').forEach(v=>{v.currentTime=0;play(v)})
$('grid').onclick=e=>{
  const i=e.target.closest('button')?.dataset.id
  if(i)openClip(i)
}
$('ratingsClip').onclick=()=>openClip('NV-8CE757961A')
function openClip(i){
  const clip=C[i],flags=clip.flags.map((n,k)=>n?fails[k]+' ('+n+'/2)':'').filter(Boolean)
  document.querySelectorAll('main video').forEach(v=>v.pause())
  $('inside').innerHTML='<h3>'+nameOf(i)+' · '+label(clip.p)+'</h3>'+video(i)+scores(['Dancers'],[clip.scores])+'<p><b>Failure flags</b> · Number of dancers who flagged each issue</p><p>'+(flags.join(' · ')||'Neither dancer marked a named failure.')+'</p>'+(clip.judge?'<p><a href="#replay" id="gotoCase" class="underline">Replay this evaluation →</a></p>':'')
  $('detail').showModal();$('detail').scrollTop=0
  if(motion)play($('inside').querySelector('video'))
  if(clip.judge)$('gotoCase').onclick=()=>{$('detail').close();$('case').value=i;judge()}
}
$('close').onclick=()=>$('detail').close()
$('detail').onclose=()=>{$('inside').innerHTML='';toggle()}
explore()

tested.sort((a,b)=>(C[a].p+nameOf(a)).localeCompare(C[b].p+nameOf(b)))
$('case').innerHTML=options(Object.fromEntries(tested.map(i=>[i,label(C[i].p)+' · '+nameOf(i)])))
const balletId='DV-3B7B7EF22E'
render('balletVideo',video(balletId))
$('balletScores').innerHTML=scorePlot(['DanceJudge','Dancers'],[C[balletId].judge,C[balletId].scores])
$('cues').onclick=e=>{
  const cue=e.target.closest('button')
  if(!cue)return
  const film=$('balletVideo').querySelector('video')
  film.currentTime=+cue.dataset.time
  film.pause()
}
$('balletReplay').onclick=()=>{$('case').value=balletId;judge()}
render('annotationVideo',video('NV-8CE757961A'))
$('reviewSwitch').onclick=e=>{if(e.target.dataset.stage)annotation(e.target.dataset.stage)}
annotation('final')
const pct=x=>(x*100).toFixed(2)+'%'
const genRows=Object.entries(models).map(([k,v])=>{
  const group=ids.filter(i=>C[i].g===k)
  return [v,...dims.map((_,j)=>mean(group.map(i=>C[i].scores[j])))]
})
const names={'Generalist x1':'Generalist','Generalist x4 mean':'Generalist ×4'}
const genrePrompts=Object.keys(DB.prompts).filter(p=>/^(salsa|kpop)_/.test(p)).sort()
$('genrePair').innerHTML=options(Object.fromEntries(genrePrompts.map(p=>[p,label(p)])))
$('genrePair').value='salsa_l2_t2'
function genreExamples(){
  const p=$('genrePair').value
  const clips=['kling3.0','seedance2.0'].map(g=>ids.find(i=>C[i].p===p&&C[i].g===g))
  render('genreExamples','<p class="prompt">'+escapeText(DB.prompts[p])+'</p><div class="two">'+
    clips.map(i=>'<div>'+video(i)+'<p><b>'+nameOf(i)+'</b> · Technique recognizability '+C[i].scores[2].toFixed(1)+'/5</p></div>').join('')+'</div>')
}
$('genrePair').onchange=genreExamples
function results(tab){
  document.querySelectorAll('[data-panel]').forEach(el=>{el.hidden=el.dataset.panel!==tab})
  if(tab==='gen')genreExamples()
  else render('genreExamples','')
  document.querySelectorAll('#tabs button').forEach(b=>{b.classList.toggle('dark',b.dataset.tab===tab);b.setAttribute('aria-pressed',b.dataset.tab===tab)})

  if(tab==='best'){
    const groups=[...new Set(tested.map(i=>C[i].p))]
    render('table','<p>DanceJudge ranks the available candidates by predicted overall dance quality. Compare its top choice with the dancers’ highest-rated performance for each prompt.</p><label>Prompt group<select id="group">'+options(Object.fromEntries(groups.map(p=>[p,label(p)])))+'</select></label><div id="choice"></div>')
    $('group').onchange=selection;selection();return
  }
  const gen=tab==='gen'
  const metrics=gen?'<optgroup label="Ratings">'+options(dims)+'</optgroup><optgroup label="Failure rates">'+
    fails.map((f,k)=>'<option value="'+(k+7)+'">'+f+'</option>').join('')+'</optgroup>':options(dims)
  render('table','<label>'+(gen?'Rating or failure rate':'Agreement dimension')+'<select id="sort">'+metrics+'</select></label><div id="rank"></div>')
  $('sort').value='6'
  $('sort').onchange=()=>rankings(gen,Number($('sort').value))
  $('sort').onchange()
}
function selection(){
  const p=$('group').value,group=tested.filter(i=>C[i].p===p)
  const winners=k=>group.filter(i=>C[i][k][6]===Math.max(...group.map(j=>C[j][k][6])))
  const pred=winners('judge'),truth=winners('scores')
  render('choice','<p style="margin-top:20px">'+escapeText(DB.prompts[p])+'</p><div class="two">'+[pred,truth].map((arr,k)=>'<div><h3>'+(k?'Dancers':'DanceJudge')+'</h3>'+video(arr[0])+'<p>'+nameOf(arr[0])+' · Expert rating '+C[arr[0]].scores[6].toFixed(1)+'/5</p>'+(arr.length>1?'<p>Also tied for first: '+arr.slice(1).map(nameOf).join(', ')+'</p>':'')+'</div>').join('')+'</div><p>'+group.length+' candidates · Expected regret '+(C[truth[0]].scores[6]-mean(pred.map(i=>C[i].scores[6]))).toFixed(3)+' points. Tied predictions receive equal weight.</p>')
}
$('tabs').onclick=e=>{if(e.target.dataset.tab)results(e.target.dataset.tab)}
genreMatrix()
$('pool').oninput=selectionChart
selectionChart()
results('gen')

// Each example has two dancer votes for the selected flag. Notes describe the footage.
const failureExamples = [
  {flag:2, id:'DV-D77D432105', time:3.1,
   note:'Pause at the height of the ballet leap. A third leg hangs below the two legs stretched out in a split.'},
  {flag:1, id:'DV-9AB58477DA',
   note:'The prompt asks for a bounce, side steps and arm waves. The dancer bounces and steps sideways, but the hands stay near the hips through the sequence.'},
  {flag:0, id:'DV-F6F314FB3B',
   note:'The prompt calls for fast K-pop choreography with sudden drops. Hand-supported leg sweeps and inversions dominate the clip. Both dancers felt the sequence missed the requested style.'},
  {flag:4, id:'NV-7A5D62BC43',
   note:'Watch the feet. The dancer shifts weight in place and gestures with the hands. The requested salsa sequence includes side steps, hip sways and turns, but the dancer keeps facing forward.'},
  {flag:5, id:'NV-3DEEAD6BC5',
   note:'Follow the transition from crossed steps to raised arms. The footwork and arm gestures change abruptly, making it hard to follow a continuous hip-hop phrase.'},
  {flag:3, id:'NV-8F28DEA919', time:4.1,
   note:'At half speed, follow the supporting foot as the dancer turns. Around four seconds, the dancer appears to float sideways without a clear push off the floor.'},
  {flag:6, id:'NV-9C2DE43EB3', time:0.2,
   note:'Look at the arms in the opening frames. As the hands come together at the waist, a second, faint pair of arms remains outstretched.'},
  {flag:7, id:'DV-4DECD841CC',
   note:'The prompt asks for a head-to-toe view of a salsa dancer. The frame cuts off the upper body, so we can see the steps but cannot assess how the torso moves with them.'}
]
$('failureList').innerHTML=failureExamples.map(({flag},k)=>
  '<button data-example="'+k+'">'+fails[flag]+'</button>').join('')
$('failureSelect').innerHTML=options(failureExamples.map(({flag})=>fails[flag]))
function showFailure(k){
  const {id,note,time}=failureExamples[k]
  $('failureSelect').value=k
  for(const b of $('failureList').children)b.setAttribute('aria-pressed',Number(b.dataset.example)===k)
  render('failureVideo',video(id))
  $('freeze').hidden=time===undefined
  $('freeze').textContent=time===undefined?'':'Freeze at '+time+' s'
  $('failureSource').textContent=nameOf(id)+' · '+label(C[id].p)+' prompt'
  $('failureNote').textContent=note
  $('failureRatings').onclick=()=>openClip(id)
  $('failureReplay').hidden=!C[id].trace
  $('failureReplay').onclick=()=>{ $('case').value=id;judge() }
}
$('failureList').onclick=e=>{
  const b=e.target.closest('button')
  if(b)showFailure(Number(b.dataset.example))
}
$('failureSelect').onchange=e=>showFailure(Number(e.target.value))
$('failureControls').onclick=e=>{
  const b=e.target.closest('button')
  if(!b)return
  const v=$('failureVideo').querySelector('video')
  if(b===$('freeze')){
    v.pause()
    v.currentTime=failureExamples[$('failureSelect').value].time
  }else{
    v.currentTime=0
    v.playbackRate=Number(b.dataset.rate)
    play(v)
  }
}
showFailure(0)
