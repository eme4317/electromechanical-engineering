(function(){
  "use strict";
  if(document.querySelector(".eme-reading-progress")) return;
  const main=document.querySelector("main");
  if(!main) return;
  const en=document.documentElement.lang!=="om";
  const words=en?{home:"Home",contents:"On this page",print:"Print / Save PDF",top:"Back to top",reference:"Using this tutorial as a reference",refText:"Check the equipment manufacturer's documentation, applicable standards and local regulations before applying these learning notes to real equipment. Verify ratings, units, assumptions and the current edition of any standard."}:{home:"Mana",contents:"Qabiyyee fuula kanaa",print:"Maxxansi / PDF olkaa'i",top:"Gara gubbaatti",reference:"Barnoota kana akka maddaatti fayyadamuu",refText:"Yaadannoo barnootaa kana meeshaa dhugaa irratti hojii irra oolchuu dura galmee oomishtaa, istaandardii hojiirra jiru fi seera naannoo mirkaneessi. Sadarkaa, yuunitii, tilmaama fi maxxansa istaandardii yeroo ammaa ilaali."};
  const progress=document.createElement("div");progress.className="eme-reading-progress";progress.setAttribute("aria-hidden","true");progress.innerHTML="<span></span>";document.body.prepend(progress);
  const tools=document.createElement("div");tools.className="eme-tools";tools.innerHTML='<div class="eme-tools-inner"><div class="eme-breadcrumb"><a href="index.html">'+words.home+'</a> / <span>'+document.title.replace(/\s\|\sEME.*$/,"")+'</span></div><div class="eme-actions"><button class="eme-action" type="button" data-print>'+words.print+'</button></div></div>';
  const header=document.querySelector("header");if(header)header.insertAdjacentElement("afterend",tools);else main.insertAdjacentElement("beforebegin",tools);
  const headings=Array.from(main.querySelectorAll("h2")).filter(h=>h.textContent.trim());
  if(headings.length){
    const details=document.createElement("details");details.className="eme-toc";details.open=window.matchMedia("(min-width: 850px)").matches;
    const summary=document.createElement("summary");summary.textContent=words.contents;details.appendChild(summary);
    const list=document.createElement("div");list.className="eme-toc-links";
    headings.forEach((h,i)=>{
      const section=h.closest("section")||h.parentElement;
      if(!section.id) section.id="eme-section-"+(i+1);
      const a=document.createElement("a");a.href="#"+section.id;a.textContent=h.textContent.trim().replace(/\s+/g," ");a.addEventListener("click",()=>{if(window.innerWidth<850)details.open=false;});list.appendChild(a);
    });
    details.appendChild(list);main.insertAdjacentElement("beforebegin",details);
  }
  const note=document.createElement("aside");note.className="eme-reference-note";note.innerHTML="<strong>"+words.reference+":</strong> "+words.refText;
  const existingReferences=Array.from(main.querySelectorAll("h2,h3")).some(h=>/reference|further learning|maddoota|sources/i.test(h.textContent));
  if(!existingReferences) main.appendChild(note);
  const back=document.createElement("button");back.className="eme-back-top";back.type="button";back.setAttribute("aria-label",words.top);back.textContent="↑";document.body.appendChild(back);
  back.addEventListener("click",()=>window.scrollTo({top:0,behavior:"smooth"}));
  const printButton=tools.querySelector("[data-print]");printButton.addEventListener("click",()=>window.print());
  const bar=progress.querySelector("span");
  function update(){
    const max=document.documentElement.scrollHeight-window.innerHeight;
    const pct=max>0?Math.min(100,Math.max(0,window.scrollY/max*100)):0;
    bar.style.width=pct+"%";back.classList.toggle("is-visible",window.scrollY>500);
  }
  window.addEventListener("scroll",update,{passive:true});window.addEventListener("resize",update);update();
})();