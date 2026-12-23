'use strict'
{
  const header=document.querySelector('header')
  const nav=$('chapters'), menu=$('menu')
  // The blind comparison opens from Overview, outside the five-page reading order.
  const chapters=Array.from(nav.querySelectorAll('a'))
  const links=[...chapters,$('tryJudge')]
  const pages=links.map(a=>$(a.hash.slice(1)))
  const homeTitle=document.title
  const close=()=>menu.setAttribute('aria-expanded','false')
  menu.onclick=()=>menu.setAttribute('aria-expanded',menu.getAttribute('aria-expanded')!=='true')
  document.addEventListener('focusin',e=>{if(!header.contains(e.target))close()})
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && menu.getAttribute('aria-expanded')==='true'){close();menu.focus()}
  })
  matchMedia('(max-width: 960px)').addEventListener('change',close)

  function pageLink(anchor,link,label){
    anchor.hidden=!link
    if(!link)return
    anchor.href=link.hash
    const caption=document.createElement('small'), text=document.createElement('span')
    caption.textContent=label
    text.append(caption,link.textContent)
    anchor.replaceChildren(text)
  }

  // Keep each page mounted so browser navigation preserves selections and scores.
  function showPage(focus){
    const target=$(location.hash.slice(1))
    const page=target?.closest('[data-page]') || pages[0]
    const index=pages.indexOf(page), name=links[index].textContent
    close()
    if($('detail').open)$('detail').close()
    pages.forEach((root,k)=>{
      if(root!==page && !root.hidden)root.querySelectorAll('video').forEach(v=>v.pause())
      root.hidden=root!==page
      if(root===page)links[k].setAttribute('aria-current','page')
      else links[k].removeAttribute('aria-current')
    })
    page.querySelector('.stripfoot, .pageTop').append($('motion'))
    menu.firstElementChild.textContent=name
    menu.setAttribute('aria-label',name+' — navigation menu')
    document.title=index?'DanceBench · '+name:homeTitle
    const comparing=links[index]===$('tryJudge')
    pageLink($('previousPage'),comparing?chapters[0]:chapters[index-1],comparing?'Back to':'Previous page')
    pageLink($('nextPage'),chapters[index+1],'Next page')

    const destination=page.contains(target) && !target.closest('[hidden]') ? target : page
    if(focus){
      if(!destination.hasAttribute('tabindex') && destination.tabIndex<0)destination.tabIndex=-1
      destination.focus({preventScroll:true})
    }
    if(destination===page)scrollTo(0,0)
    else destination.scrollIntoView({block:'start'})
    schedule()
  }
  document.addEventListener('click',e=>{
    if(!menu.contains(e.target))close()
    const link=e.target.closest('a[href^="#"]')
    if(!link || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)return
    if(link.hash===location.hash){
      e.preventDefault()
      showPage(true)
    }
  })
  if('scrollRestoration' in history)history.scrollRestoration='manual'
  addEventListener('hashchange',()=>showPage(true))

  let pending=false
  function schedule(){
    if(pending)return
    pending=true
    requestAnimationFrame(()=>{
      pending=false
      const extent=document.documentElement.scrollHeight-innerHeight
      const progress=Math.max(0,Math.min(1,scrollY/Math.max(1,extent)))
      $('progress').style.transform='scaleX('+progress+')'
    })
  }
  addEventListener('scroll',schedule,{passive:true})
  addEventListener('resize',schedule)
  addEventListener('pageshow',schedule)
  new ResizeObserver(schedule).observe(document.body)
  showPage(false)
}
