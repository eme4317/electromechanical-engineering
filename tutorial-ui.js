(function(){
  "use strict";
  if(document.querySelector(".eme-reading-progress")) return;
  const main=document.querySelector("main");
  if(!main) return;
  const labels={
    en:{home:"Home",contents:"On this page",print:"Print / Save PDF",top:"Back to top",reference:"Using this tutorial as a reference",refText:"Check the equipment manufacturer's documentation, applicable standards and local regulations before applying these learning notes to real equipment. Verify ratings, units, assumptions and the current edition of any standard."},
    om:{home:"Mana",contents:"Qabiyyee fuula kanaa",print:"Maxxansi / PDF olkaa'i",top:"Gara gubbaatti",reference:"Barnoota kana akka maddaatti fayyadamuu",refText:"Yaadannoo barnootaa kana meeshaa dhugaa irratti hojii irra oolchuu dura galmee oomishtaa, istaandardii hojiirra jiru fi seera naannoo mirkaneessi. Sadarkaa, yuunitii, tilmaama fi maxxansa istaandardii yeroo ammaa ilaali."}
  };
  const progress=document.createElement("div");progress.className="eme-reading-progress";progress.setAttribute("aria-hidden","true");progress.innerHTML="<span></span>";document.body.prepend(progress);
  const tools=document.createElement("div");tools.className="eme-tools";
  tools.innerHTML='<div class="eme-tools-inner"><div class="eme-breadcrumb"><a href="index.html" data-home></a> / <span>'+document.title.replace(/\s\|\sEME.*$/,"")+'</span></div><div class="eme-actions"><button class="eme-action" type="button" data-print></button></div></div>';
  const header=document.querySelector("header");if(header)header.insertAdjacentElement("afterend",tools);else main.insertAdjacentElement("beforebegin",tools);
  const headings=Array.from(main.querySelectorAll("h2")).filter(h=>h.textContent.trim());
  let summary=null,headingLinks=[];
  if(headings.length){
    const details=document.createElement("details");details.className="eme-toc";details.open=window.matchMedia("(min-width: 850px)").matches;
    summary=document.createElement("summary");details.appendChild(summary);
    const list=document.createElement("div");list.className="eme-toc-links";list.id="eme-toc-links";
    summary.setAttribute("aria-controls",list.id);
    function headingLabel(h){
      const language=document.documentElement.lang==="om"?"om":"en";
      const preferred=h.querySelector("."+language);
      return (preferred?preferred.textContent:h.textContent).trim().replace(/\s+/g," ");
    }
    headings.forEach((h,i)=>{
      if(!h.id) h.id="eme-heading-"+(i+1);
      const a=document.createElement("a");a.href="#"+h.id;a.textContent=headingLabel(h);headingLinks.push({heading:h,link:a});
      a.addEventListener("click",()=>{if(window.innerWidth<850)details.open=false;});list.appendChild(a);
    });
    details.appendChild(list);main.insertAdjacentElement("beforebegin",details);
    if("IntersectionObserver" in window){
      const observer=new IntersectionObserver(entries=>{
        const visible=entries.filter(entry=>entry.isIntersecting).sort((a,b)=>a.boundingClientRect.top-b.boundingClientRect.top);
        if(!visible.length)return;
        const currentId=visible[0].target.id;
        headingLinks.forEach(item=>{
          if(item.heading.id===currentId)item.link.setAttribute("aria-current","location");
          else item.link.removeAttribute("aria-current");
        });
      },{rootMargin:"-18% 0px -72% 0px",threshold:0});
      headings.forEach(h=>observer.observe(h));
    }
  }
  const note=document.createElement("aside");note.className="eme-reference-note";main.appendChild(note);
  const hasReferenceSection=Array.from(main.querySelectorAll("h2,h3")).some(h=>/reference|further learning|maddoota|sources/i.test(h.textContent));
  if(hasReferenceSection) note.remove();
  const back=document.createElement("button");back.className="eme-back-top";back.type="button";back.textContent="↑";document.body.appendChild(back);
  back.addEventListener("click",()=>window.scrollTo({top:0,behavior:"smooth"}));
  const printButton=tools.querySelector("[data-print]");
  printButton.addEventListener("click",()=>window.print());
  function refreshLanguage(){
    const language=document.documentElement.lang==="om"?"om":"en",w=labels[language];
    tools.querySelector("[data-home]").textContent=w.home;
    printButton.textContent=w.print;
    back.setAttribute("aria-label",w.top);
    if(summary)summary.textContent=w.contents;
    headingLinks.forEach(item=>item.link.textContent=(function(){const preferred=item.heading.querySelector("."+language);return (preferred?preferred.textContent:item.heading.textContent).trim().replace(/\s+/g," ");})());
    if(note.isConnected)note.innerHTML="<strong>"+w.reference+":</strong> "+w.refText;
  }
  refreshLanguage();
  const languageObserver=new MutationObserver(refreshLanguage);
  languageObserver.observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});
  const bar=progress.querySelector("span");
  function update(){
    const max=document.documentElement.scrollHeight-window.innerHeight;
    const pct=max>0?Math.min(100,Math.max(0,window.scrollY/max*100)):0;
    bar.style.width=pct+"%";back.classList.toggle("is-visible",window.scrollY>500);
  }
  window.addEventListener("scroll",update,{passive:true});window.addEventListener("resize",update);update();
})();