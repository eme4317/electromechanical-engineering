(function(){
  "use strict";
  if(document.querySelector(".eme-reading-progress")) return;
  const main=document.querySelector("main");
  if(!main) return;
  const words={home:"Home",contents:"On this page",print:"Print / Save PDF",top:"Back to top",reference:"Using this tutorial as a reference",refText:"Check the equipment manufacturer's documentation, applicable standards and local regulations before applying these learning notes to real equipment. Verify ratings, units, assumptions and the current edition of any standard."};
  const progress=document.createElement("div");progress.className="eme-reading-progress";progress.setAttribute("aria-hidden","true");progress.innerHTML="<span></span>";document.body.prepend(progress);
  const tools=document.createElement("div");tools.className="eme-tools";tools.innerHTML='<div class="eme-tools-inner"><div class="eme-breadcrumb"><a href="index.html">Home</a> / <span>'+document.title.replace(/\s\|\sEME.*$/,"")+'</span></div><div class="eme-actions"><button class="eme-action" type="button" data-print>Print / Save PDF</button></div></div>';
  const header=document.querySelector("header");if(header)header.insertAdjacentElement("afterend",tools);else main.insertAdjacentElement("beforebegin",tools);
  const headings=Array.from(main.querySelectorAll("h2")).filter(h=>h.textContent.trim());
  if(headings.length){
    const details=document.createElement("details");details.className="eme-toc";details.open=window.matchMedia("(min-width: 850px)").matches;
    const summary=document.createElement("summary");summary.textContent=words.contents;details.appendChild(summary);
    const list=document.createElement("div");list.className="eme-toc-links";
    const headingLinks=[];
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
    const languageObserver=new MutationObserver(()=>headingLinks.forEach(item=>item.link.textContent=headingLabel(item.heading)));
    languageObserver.observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});
    details.appendChild(list);main.insertAdjacentElement("beforebegin",details);
  }
  const note=document.createElement("aside");note.className="eme-reference-note";note.innerHTML="<strong>"+words.reference+":</strong> "+words.refText;
  const existingReferences=Array.from(main.querySelectorAll("h2,h3")).some(h=>/reference|further learning|maddoota|sources/i.test(h.textContent));
  if(!existingReferences) main.appendChild(note);
  const back=document.createElement("button");back.className="eme-back-top";back.type="button";back.setAttribute("aria-label",words.top);back.textContent="↑";document.body.appendChild(back);
  back.addEventListener("click",()=>window.scrollTo({top:0,behavior:"smooth"}));
  tools.querySelector("[data-print]").addEventListener("click",()=>window.print());
  const bar=progress.querySelector("span");
  function update(){
    const max=document.documentElement.scrollHeight-window.innerHeight;
    const pct=max>0?Math.min(100,Math.max(0,window.scrollY/max*100)):0;
    bar.style.width=pct+"%";back.classList.toggle("is-visible",window.scrollY>500);
  }
  window.addEventListener("scroll",update,{passive:true});window.addEventListener("resize",update);update();
})();