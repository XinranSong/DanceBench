'use strict'

// Render with HTML text so labels wrap at the reader's font size.
function scorePlot(heads, arrays, highlight=-1) {
  const header = '<div class="scoreRow scoreHeader"><span>Dimension</span><span class="axis" aria-hidden="true">1 <span>3</span> 5</span>'+
    heads.map(h=>'<span>'+escapeText(h)+'</span>').join('')+'</div>'
  return '<div class="scorePlot count'+heads.length+'">'+header+dims.map((d,k)=>{
    const values=arrays.map(a=>a[k])
    const pos=values.map(v=>(v-1)*25)
    const marks=pos.map(x=>'<span style="left:'+x+'%"></span>').join('')
    return '<div class="scoreRow '+(highlight===k?'focusScore':'')+'"><span>'+d+'</span>'+
      '<span class="rail" aria-hidden="true"><b style="left:'+Math.min(...pos)+'%;width:'+(Math.max(...pos)-Math.min(...pos))+'%"></b>'+marks+'</span>'+
      values.map(v=>'<span>'+v.toFixed(2)+'</span>').join('')+'</div>'
  }).join('')+'</div>'
}

function annotation(stage){
  // The example shows how the dancers reviewed a difference in visual quality.
  const first=[5,4,2,2,2,stage==='initial'?5:3,2]
  const second=[5,5,1,1,1,3,1]
  $('reviewScores').innerHTML=scorePlot(['R2','R3'],[first,second],5)
  $('reviewNote').textContent=stage==='initial'
    ? 'Visual quality was the only two-point disagreement. That gap prompted a second look.'
    : 'After review, both dancers gave visual quality a 3. The mean for technique recognizability stayed at 1.5.'
  $('reviewSwitch').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.stage===stage))
}

function leaderboard(rows, interval=false){
  const list=rows.slice().sort((a,b)=>b.value-a.value)
  return '<div class="ranking">'+list.map((r,i)=>{
    const band=interval?'<span class="interval" title="95% interval '+r.ci.map(v=>v.toFixed(2)).join('–')+
      '" style="left:'+r.ci[0]*20+'%;width:'+(r.ci[1]-r.ci[0])*20+'%"></span>':''
    return '<div class="rankRow '+(r.emphasis?'emphasis':'')+'"><span class="rankIndex">'+
      String(i+1).padStart(2,'0')+'</span><span>'+r.name+'</span><span class="barTrack"><span style="width:'+r.value*100+'%"></span>'+
      band+'</span><b>'+r.display+'</b></div>'
  }).join('')+'</div>'
}

function rankings(gen,k){
  let display,full,caption
  if(gen){
    const flag=k>=7
    const rows=genRows.map(([name,...scores],i)=>{
      const profile=DB.profiles[Object.keys(models)[i]]
      if(flag){
        const [a,b]=profile.flags[k-7]
        return {name,value:a/b,display:'<small>'+a+'/'+b+'</small> '+Math.round(100*a/b)+'%'}
      }
      return {name,value:scores[k]/5,display:scores[k].toFixed(2),ci:profile.ci}
    })
    if(!flag)rows.forEach(r=>r.emphasis=r.value===Math.max(...rows.map(item=>item.value)))
    display=leaderboard(rows,k===6)
    caption=flag?'Share of labeled clips flagged by at least one dancer. Counts show flagged clips divided by labeled clips. Lower is better.':
      'Mean expert rating out of 5 across 30 prompts.'+(k===6?' Whiskers show 95% bootstrap intervals over movement families.':'')
    full=flag?table(['Generator',...fails],Object.entries(models).map(([g,name])=>[name,...DB.profiles[g].flags.map(a=>a.join('/'))])):
      table(['Generator',...dims],genRows.slice().sort((a,b)=>b[k+1]-a[k+1]).map(([name,...scores])=>[name,...scores.map((v,n)=>n===k?'<b class="best">'+v.toFixed(2)+'</b>':v.toFixed(2))]))
  }else{
    const rows=Object.entries(DB.results).map(([key,r])=>({name:(names[key]||key)+(DB.external.includes(key)?' †':''),value:r.agreement[k],display:pct(r.agreement[k]),emphasis:key==='DanceJudge',r}))
    display=leaderboard(rows)
    caption='Pairwise agreement across 87 clips and ten prompts. Expert ties are excluded. Tied predictions earn half credit. † Calibrated video metrics.'
    full=table(['Method','Agreement ↑','Mean MAE ↓','Failure AUROC ↑','Regret ↓','Top-1 ↑'],
      rows.sort((a,b)=>b.value-a.value).map(({name,display,r})=>[name,display,r.mae7.toFixed(3),pct(r.auroc),r.regret.toFixed(3),pct(r.top1)]))
  }
  $('rank').innerHTML=display+'<p class="caption">'+caption+'</p><details><summary>View all '+(gen?(k>=7?'failure counts':'ratings'):'evaluation metrics')+'</summary>'+full+'</details>'
}

function genreMatrix(){
  const matrix=Object.entries(models).map(([g,name])=>[name,...Object.keys(genres).map(genre=>
    mean(ids.filter(i=>C[i].g===g&&C[i].p.startsWith(genre+'_')).map(i=>C[i].scores[2])))])
  const highest=Object.keys(genres).map((_,k)=>Math.max(...matrix.map(row=>row[k+1])))
  const cells=matrix.map(([name,...row])=>[name,...row.map((v,k)=>{
    const shade=Math.round((v-1)*24)
    return '<span class="heat '+(v===highest[k]?'peak':'')+'" style="--shade:'+shade+'%;color:'+(shade>60?'white':'var(--text)')+'">'+v.toFixed(2)+'</span>'
  })])
  $('heatmap').innerHTML=table(['Generator',...Object.values(genres)],cells)
}

function selectionChart(){
  const index=Number($('pool').value)-2
  $('poolSize').textContent=String(index+2)
  const x=j=>48+81*j,y=v=>242-(v-3)*270
  const keys=Object.keys(DB.curves)
  const colors=['var(--accent)','var(--text)','#957039','#78756f']
  const dash=['','9 4','5 4','2 5']
  let plot=''
  for(let j=0;j<=4;j++){
    const v=3+j*.2
    plot+='<path d="M48 '+y(v)+'h486" stroke="var(--line)"/><text x="33" y="'+(y(v)+5)+'" text-anchor="end">'+v.toFixed(1)+'</text>'
  }
  for(let j=0;j<7;j++)plot+='<text text-anchor="middle" x="'+x(j)+'" y="270">'+(j+2)+'</text>'
  plot+='<path d="M'+x(index)+' 23V243" stroke="var(--muted)" stroke-dasharray="3 4"/>'
  const legend=keys.map((key,k)=>{
    const line=DB.curves[key]
    plot+='<polyline fill="none" points="'+line.map((v,j)=>x(j)+','+y(v)).join(' ')+'" stroke="'+colors[k]+'" stroke-width="'+(k?2.4:4)+'" stroke-dasharray="'+(dash[k]||'none')+'"/>'+
      '<circle cx="'+x(index)+'" cy="'+y(line[index])+'" r="'+(k?4:6)+'" fill="'+colors[k]+'" stroke="var(--bg)" stroke-width="1.5"/>'
    return '<div><svg width="26" height="6" aria-hidden="true"><path d="M0 3H26" stroke="'+colors[k]+'" stroke-width="3" stroke-dasharray="'+(dash[k]||'none')+'"/></svg>'+(names[key]||key)+'<b>'+line[index].toFixed(2)+'</b></div>'
  })
  $('curve').innerHTML='<svg viewBox="0 0 560 282" role="img" aria-label="Mean expert rating by pool size. DanceJudge leads at all seven pool sizes.">'+plot+'</svg>'
  $('curveKey').innerHTML=legend.join('')
}
