(function(){
"use strict";
function init(){
 const registry=window.EMELearningRegistry;
 if(!registry)return;
 const levelGrid=document.getElementById("levelGrid"),lessonGrid=document.getElementById("lessonGrid");
 const filters=document.getElementById("levelFilters"),search=document.getElementById("systemSearch");
 const count=document.getElementById("systemResultCount"),empty=document.getElementById("systemNoResults");
 if(!levelGrid||!lessonGrid||!filters||!search)return;
 levelGrid.innerHTML=registry.levels.map(level=>'<article class="system-card"><span class="system-tag">LEVEL '+String(level.id).padStart(2,"0")+'</span><h3>'+level.title+'</h3><p>'+level.focus+'</p><a href="'+level.url+'">Explore Level '+level.id+' curriculum →</a></article>').join("");
 filters.insertAdjacentHTML("beforeend",registry.levels.map(level=>'<button class="system-filter" data-level="'+level.id+'" aria-pressed="false" type="button">Level '+level.id+'</button>').join(""));
 let active="all";
 function render(){
  const q=search.value.trim().toLowerCase();
  const items=registry.lessons.filter(item=>(active==="all"||String(item.level)===active)&&(!q||[item.title,item.kind,item.topic,item.path,item.keywords,item.note,...item.prerequisites].join(" ").toLowerCase().includes(q)));
  lessonGrid.innerHTML=items.map(item=>{
   const level=registry.levels.find(x=>x.id===item.level);
   const next=item.next.map(url=>'<a href="'+url+'">Next step ↗</a>').join("");
   return '<article class="system-card"><span class="system-tag">'+item.kind+'</span> <span class="system-tag">Level '+item.level+'</span><h3><a href="'+item.url+'">'+item.title+'</a></h3><p>'+item.note+'</p><p class="system-meta"><strong>Topic:</strong> '+item.topic+' · <strong>Pathway:</strong> '+item.path+'</p><p class="system-meta"><strong>Prerequisites:</strong> '+item.prerequisites.join("; ")+'</p><div class="system-links"><a href="'+level.url+'">Curriculum context →</a>'+next+'</div></article>';
  }).join("");
  count.textContent=items.length+" of "+registry.lessons.length+" learning resources shown.";
  empty.hidden=items.length!==0;
 }
 filters.addEventListener("click",event=>{const button=event.target.closest("button[data-level]");if(!button)return;active=button.dataset.level;filters.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(b===button)));render();});
 search.addEventListener("input",render);
 document.getElementById("clearSystemSearch").addEventListener("click",()=>{search.value="";active="all";filters.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.level==="all")));render();search.focus();});
 render();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();