'use strict'

// Descriptions refer to the archived candidate programs, relative to their own parents.
const revisions=[
  ['One generalist','A single agent watches the clip and returns all seven ratings and eight failure scores. This is the starting point.'],
  ['Split the review','Two specialists inspect choreography and physical detail separately. A third agent reviews their evidence. All three have access to slow motion.'],
  ['Pass evidence forward','A generalist watches at normal speed. An auditor and a critic build on earlier observations. A fourth agent can settle disagreements.'],
  ['Check clustered ratings','A performance critic watches at normal speed while a second critic inspects slow motion. A fourth check can separate closely grouped ratings between 3 and 4.'],
  ['Hide the initial ratings','Two specialists work independently with slow motion. The next agent reads their evidence without seeing their scores. A high mean rating can trigger a fourth check.'],
  ['Pair a generalist with an inspector','The first two agents work independently. A verifier sees their evidence without their scores. A fourth agent can revisit disagreements and midrange ratings.'],
  ['Watch at two speeds','The dance critic returns to normal speed to assess phrasing. The second critic keeps slow motion for physical detail. The fourth agent also checks low ratings.'],
  ['Look for counterevidence','A slow-motion skeptic and a normal-speed choreography critic replace the generalist and inspector. A mean overall dance quality rating of 2.25 or higher triggers another review.'],
  ['Refine verification and scoring','The verifier checks disagreements and two ranges of overall dance quality ratings. The scoring code changes how much each specialist contributes and how visual artifacts affect scores.']
]
function searchHistory(k){
  const best=DB.utilities.indexOf(Math.max(...DB.utilities)),parent=DB.parents[k][0]
  const u=DB.utilities[k], delta=u-DB.utilities[parent]
  Array.from($('history').children).forEach((b,j)=>b.setAttribute('aria-pressed',k===j))
  const path=k===0?'P0':'P'+parent+' → P'+k
  const change=k===0?'Starting utility':(delta>0?'+':'')+delta.toFixed(4)+' vs P'+parent
  $('winner').innerHTML='<div class="revisionHead"><span>'+path+(k===best?' · Selected':'')+'</span>'+
    u.toFixed(4)+' &nbsp; · &nbsp; '+change+'</div><h4>'+revisions[k][0]+'</h4><p>'+revisions[k][1]+'</p>'
}
$('history').innerHTML=DB.utilities.map((u,k)=>'<button aria-label="Program '+k+', validation utility '+u.toFixed(4)+'" data-k="'+k+'"><span style="--height:'+((u-.82)/.04*100)+'%"></span><b>P'+k+'</b></button>').join('')
$('history').onclick=e=>{
  const b=e.target.closest('button')
  if(b)searchHistory(Number(b.dataset.k))
}
searchHistory(DB.utilities.indexOf(Math.max(...DB.utilities)))

const roles=['Choreography Critic','Fidelity Critic','Reviewer','Verifier']
const roleNotes=[
  'Checks the requested steps and their timing at normal speed.',
  'Inspects anatomy, balance and contact with the floor in slow motion.',
  'Reviews both critics’ evidence with their numerical ratings hidden.',
  'Rechecks the clip with all prior scores and flags visible.'
]
const selectedClip=()=>C[$('case').value]
const player=()=>$('jvideo').querySelector('video')
const leapId='DV-D77D432105'
let cues=[]
function markCue(j){
  document.querySelectorAll('#replay [data-cue]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.cue)===j))
}
function freezeAt(t){
  const v=player()
  v.setAttribute('data-still','')
  v.pause()
  // Safari's central play icon otherwise covers the evidence on a frozen frame.
  v.controls=false
  const seek=()=>{
    if(v.isConnected && v.hasAttribute('data-still') && Number.isFinite(v.duration)){
      v.currentTime=Math.min(t,Math.max(0,v.duration-.04))
    }
  }
  v.onloadeddata=v.readyState<2?seek:null
  if(v.readyState)seek()
}
function inspect(j){
  const [start,end]=cues[j]
  markCue(j)
  freezeAt((start+end)/2)
  const screen=$('jvideo').getBoundingClientRect()
  if(screen.top<document.querySelector('header').offsetHeight || screen.bottom>innerHeight){
    $('jvideo').scrollIntoView({block:'center'})
  }
}
$('transport').onclick=e=>{
  const b=e.target.closest('button')
  if(!b)return
  const v=player()
  if(b.id==='hold'){freezeAt(v.currentTime);return}
  v.removeAttribute('data-still')
  v.currentTime=0
  v.playbackRate=Number(b.dataset.rate)
  play(v)
}
$('evidence').onclick=e=>{
  const b=e.target.closest('button')
  if(b)inspect(Number(b.dataset.cue))
}
function cueButton(cue,j){
  const [start,end,kind,tag,text]=cue
  const format=t=>t.toFixed(3).replace(/0$/,'')
  return '<button data-cue="'+j+'" aria-pressed="false"><span class="cueTime">'+format(start)+'–'+format(end)+' s</span>'+
    '<span><strong>'+escapeText(kind.replaceAll('_',' '))+'</strong> · '+escapeText(tag.replaceAll('_',' '))+
    '<span class="cueText">'+escapeText(text)+'</span></span></button>'
}
function showAgent(k){
  const report=selectedClip().trace[k]
  $('steps').querySelectorAll('button').forEach((b,j)=>b.setAttribute('aria-pressed',j===k))
  const issuesFirst=k!==0 && report.issues.length
  cues=issuesFirst?report.issues:report.moves
  $('agentReport').textContent=roleNotes[k]+(k!==0 && !report.issues.length?' No issues reported.':'')
  $('evidence').innerHTML=cues.map(cueButton).join('')
  $('moreEvidence').open=false
  const rest=issuesFirst?report.moves:report.issues
  $('fullReport').innerHTML='<blockquote>'+escapeText(report.summary)+'</blockquote>'+
    rest.map((cue,j)=>cueButton(cue,cues.length+j)).join('')
  cues=cues.concat(rest)
}
$('fullReport').onclick=$('evidence').onclick
$('steps').onclick=e=>{
  const b=e.target.closest('button')
  if(b)showAgent(Number(b.dataset.agent))
}
function judge(){
  const id=$('case').value,clip=C[id],extra=clip.trace.length===4
  for(const b of $('featured').children)b.setAttribute('aria-pressed',b.dataset.clip===id)
  render('jvideo',video(id,false,id===leapId?3.1:.1))
  player().onclick=e=>{if(!e.target.controls)play(e.target)}
  player().onplay=e=>{
    if(e.target!==player())return
    e.target.controls=true
    e.target.removeAttribute('data-still')
    markCue(-1)
  }
  $('jprompt').textContent=DB.prompts[clip.p]
  $('steps').innerHTML=clip.trace.map((_,k)=>'<button data-agent="'+k+'"><span>0'+(k+1)+'</span>'+roles[k]+'</button>').join('')
  $('decision').innerHTML='<strong>'+clip.trace.length+' calls · '+(extra?'Verifier called':'No verifier needed')+'</strong><span>'+
    (extra?clip.triggers.join(' '):'The first three reports met none of the verification conditions.')+'</span>'
  showAgent(id===leapId?1:0)
  if(id===leapId){markCue(0);freezeAt(3.1)}
  $('scoreDim').value=id===leapId?'1':id==='DV-9AB58477DA'?'2':'6'
  showScore()
}
$('featured').onclick=e=>{
  const b=e.target.closest('button')
  if(b){$('case').value=b.dataset.clip;judge()}
}
$('case').onchange=judge
$('leapReplay').onclick=()=>{$('case').value=leapId;judge()}

// Percentage weights from the frozen P8 program. Always show the archived final rating.
function breakdown(clip,k){
  const physics=k===1 || k===5, four=clip.trace.length===4
  const weights=k===6?(four?[22,18,30,30]:[28,26,46]):
    physics?(four?[12,30,29,29]:[18,40,42]):(four?[30,12,29,29]:[40,18,42])
  const base=clip.trace.reduce((s,r,j)=>s+r.scores[k]*weights[j]/100,0)
  const adjustments=[]
  const term=(name,v)=>{if(v)adjustments.push([name,v])}
  const flag=(j,w)=>term(fails[j],-w*clip.risks[j])
  const average=(field,tags)=>mean(clip.trace.map(a=>a[field].filter(row=>tags.includes(row[3])).length))
  const severe=average('issues',['high','severe','major'])
  const complete=Math.min(3,average('moves',['present','complete','clear','good']))
  const major=[0,1,2,5].reduce((s,j)=>s+clip.risks[j],0)
  switch(k){
    case 0: flag(0,.25);term('Completed moves',.03*complete);break
    case 1: flag(2,.22);flag(3,.14);break
    case 2: flag(1,.16);term('Missing moves',-.10*Math.min(2,average('moves',['missing','absent','failed'])));term('Completed moves',.04*complete);break
    case 3: flag(5,.20);flag(4,.12);break
    case 4: flag(4,.12);flag(0,.08);break
    case 5: flag(6,.22);flag(7,.06);break
    case 6: term('Severe issues',-.12*Math.min(3,severe));term('Major failures',-.10*major);term('Completed moves',.04*complete)
  }
  const value=base+adjustments.reduce((s,[,v])=>s+v,0)
  if(value>=4 && clip.risks.reduce((s,v)=>s+v,0)<=.35 && severe===0)term('High score with few failures',.18)
  else if(value<=2 && major>=2.2)term('Low score with multiple failures',-.18)
  return {base,weights,adjustments}
}
function showScore(){
  const clip=selectedClip(), k=Number($('scoreDim').value)
  const {base,weights,adjustments}=breakdown(clip,k)
  const item=(title,value)=>'<div><span>'+title+'</span><b>'+value+'</b></div>'
  const signed=v=>(v>0?'+':'−')+Math.abs(v).toFixed(Math.abs(v)<.005?4:2)
  $('math').innerHTML='<div class="calculation">'+item('Weighted rating',base.toFixed(2))+
    (adjustments.length?adjustments.map(([name,v])=>item(name,signed(v))).join(''):item('Adjustment','0.00'))+
    item('DanceJudge',clip.judge[k].toFixed(2))+'</div>'+
    '<details><summary>Agent ratings and weights</summary><div class="weights">'+
    weights.map((w,j)=>item(roles[j],clip.trace[j].scores[k].toFixed(2)+' × '+w+'%')).join('')+
    '</div><p>Adjustments use the agents’ observations and predicted failure scores. Final ratings stay within 1–5. Displayed values are rounded.</p></details>'
  $('jscore').innerHTML=scorePlot(['DanceJudge','Dancers'],[clip.judge,clip.scores],k)
}
$('scoreDim').innerHTML=options(dims)
$('scoreDim').onchange=showScore
$('case').value=leapId
judge()
