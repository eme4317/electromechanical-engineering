(function(){
"use strict";
function init(){
 const registry=window.EMELearningRegistry;
 const lessonGrid=document.getElementById("lessonGrid");
 const filters=document.getElementById("levelFilters");
 const search=document.getElementById("systemSearch");
 const count=document.getElementById("systemResultCount");
 const empty=document.getElementById("systemNoResults");
 const languageButton=document.getElementById("systemLanguageToggle");
 const menuButton=document.getElementById("systemMenuToggle");
 const navigation=document.getElementById("systemNavigation");
 if(!lessonGrid||!filters||!search)return;
 let active="all",language="en";
 function setLanguage(next){
  language=next;
  document.documentElement.lang=language;
  document.querySelectorAll("[data-en][data-om]").forEach(function(el){
   if(el.children.length===0)el.textContent=el.getAttribute(language==="om"?"data-om":"data-en");
  });
  if(languageButton){
   languageButton.textContent=language==="en"?"Afaan Oromoo":"English";
   languageButton.setAttribute("aria-label",language==="en"?"Switch to Afaan Oromoo":"Switch to English");
  }
  search.placeholder=language==="en"?"Search motors, bearings, PLC, thermodynamics…":"Mootora, bearing, PLC fi thermodynamics barbaadi…";
  search.setAttribute("aria-label",language==="en"?"Search all lessons":"Barnoota hunda barbaadi");
  if(count)count.textContent=language==="en"?count.dataset.enText:count.dataset.omText;
  if(empty)empty.textContent=language==="en"?"No matching lessons. Try another keyword or clear the level filter.":"Barnoonni walsimu hin argamne. Jecha biraa yaali ykn filannoo sadarkaa haqi.";
 }
 function showRegistryFallback(){
  lessonGrid.innerHTML='<article class="system-card" role="status"><h3>Learning index temporarily unavailable</h3><p>The curriculum pages and learning library are still available. Refresh this page later to retry the searchable lesson index.</p><p><a href="advanced-electromechanical-roadmap.html">Open the advanced roadmap →</a> · <a href="learning-library.html">Browse the learning library →</a></p></article>';
  if(count)count.textContent="The searchable lesson index could not be loaded.";
  if(empty)empty.hidden=true;
 }
 function render(){
  if(!registry){return;}
  const q=search.value.trim().toLowerCase();
  const items=registry.lessons.filter(item=>(active==="all"||String(item.level)===active)&&(!q||[item.title,item.kind,item.topic,item.path,item.keywords,item.note,...item.prerequisites].join(" ").toLowerCase().includes(q)));
  lessonGrid.innerHTML=items.map(item=>{
   const level=registry.levels.find(x=>x.id===item.level);
   const next=item.next.map(url=>'<a href="'+url+'">Next step ↗</a>').join("");
   return '<article class="system-card"><span class="system-tag">'+item.kind+'</span> <span class="system-tag">Level '+item.level+'</span><h3><a href="'+item.url+'">'+item.title+'</a></h3><p>'+item.note+'</p><p class="system-meta"><strong>Topic:</strong> '+item.topic+' · <strong>Pathway:</strong> '+item.path+'</p><p class="system-meta"><strong>Prerequisites:</strong> '+item.prerequisites.join("; ")+'</p><div class="system-links"><a href="'+level.url+'">Curriculum context →</a>'+next+'</div></article>';
  }).join("");
  const shown=items.length+" of "+registry.lessons.length+" learning resources shown.";
  const shownOm="Maddaalee barnootaa "+items.length+" keessaa "+registry.lessons.length+" agarsiifamaa jiru.";
  if(count){count.dataset.enText=shown;count.dataset.omText=shownOm;count.textContent=language==="en"?shown:shownOm;}
  // Do not show an empty-result warning until a visitor has searched or filtered.
  if(empty)empty.hidden=!(q||active!=="all")||items.length!==0;
 }
 filters.addEventListener("click",event=>{
  const button=event.target.closest("button[data-level]");if(!button)return;
  active=button.dataset.level;
  filters.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(b===button)));
  render();
 });
 search.addEventListener("input",render);
 const clear=document.getElementById("clearSystemSearch");
 if(clear)clear.addEventListener("click",()=>{
  search.value="";active="all";
  filters.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.level==="all")));
  render();search.focus();
 });
 if(languageButton)languageButton.addEventListener("click",()=>setLanguage(language==="en"?"om":"en"));
 if(menuButton&&navigation){
  menuButton.addEventListener("click",()=>{
   const open=navigation.classList.toggle("open");
   menuButton.setAttribute("aria-expanded",String(open));
  });
  navigation.querySelectorAll("a").forEach(link=>link.addEventListener("click",()=>{
   navigation.classList.remove("open");menuButton.setAttribute("aria-expanded","false");
  }));
  document.addEventListener("keydown",event=>{
   if(event.key==="Escape"&&navigation.classList.contains("open")){
    navigation.classList.remove("open");menuButton.setAttribute("aria-expanded","false");menuButton.focus();
   }
  });
 }
 if(registry){
  // Static HTML is the no-JavaScript fallback; this enhances it with search and filtering.
  filters.querySelectorAll("button[data-level]").forEach(button=>button.setAttribute("aria-pressed",String(button.dataset.level==="all")));
  render();
 }else{
  showRegistryFallback();
 }
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();