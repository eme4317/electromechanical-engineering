(function(){
  "use strict";
  var main=document.querySelector("main");
  var button=document.querySelector("[data-curriculum-language-toggle]");
  if(!main||!button)return;
  var english=document.createElement("div");
  english.className="curriculum-english";
  var oromo=main.querySelector(".curriculum-om");
  if(!oromo)return;
  var children=Array.from(main.childNodes);
  children.forEach(function(node){
    if(node!==oromo)english.appendChild(node);
  });
  main.appendChild(english);
  main.appendChild(oromo);
  var style=document.createElement("style");
  style.textContent=
    ".curriculum-om{max-width:1120px;margin:0 auto;padding:34px 18px 54px;line-height:1.75;color:#263946}"+
    ".curriculum-om[hidden],.curriculum-english[hidden]{display:none!important}"+
    ".curriculum-om h1,.curriculum-om h2,.curriculum-om h3{color:#102d45;line-height:1.25}"+
    ".curriculum-om h1{font-size:clamp(1.8rem,5vw,2.5rem)}"+
    ".curriculum-om h2{font-size:clamp(1.35rem,3vw,1.8rem);margin-top:26px}"+
    ".curriculum-om .om-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:14px}"+
    ".curriculum-om .om-card{background:#fff;border:1px solid #d8e4e9;border-radius:12px;padding:17px;box-shadow:0 4px 16px #102d450b}"+
    ".curriculum-om .om-note{background:#eaf5f4;border-left:4px solid #138a8a;border-radius:8px;padding:14px 16px}"+
    ".curriculum-om li{margin:5px 0}"+
    ".curriculum-om .om-steps{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,155px),1fr));gap:10px}"+
    ".curriculum-om .om-step{background:#edf4f7;border-radius:9px;padding:12px;font-weight:650}"+
    "@media(max-width:600px){.curriculum-om{padding:26px 16px 38px}.curriculum-om .om-card{padding:14px}}";
  document.head.appendChild(style);
  function setLanguage(language){
    var useOromo=language==="om";
    english.hidden=useOromo;
    oromo.hidden=!useOromo;
    document.querySelectorAll(".en, .om").forEach(function(element){
      element.hidden=useOromo?!element.classList.contains("om"):!element.classList.contains("en");
    });
    document.documentElement.lang=useOromo?"om":"en";
    button.textContent=useOromo?"English":"Afaan Oromoo";
    button.setAttribute("aria-label",useOromo?"Switch to English":"Switch to Afaan Oromoo");
    button.setAttribute("aria-pressed",useOromo?"true":"false");
    try{window.localStorage.setItem("eme-language",useOromo?"om":"en");}catch(error){}
  }
  button.addEventListener("click",function(){
    setLanguage(document.documentElement.lang==="om"?"en":"om");
  });
  var savedLanguage="en";
  try{savedLanguage=window.localStorage.getItem("eme-language")==="om"?"om":"en";}catch(error){}
  setLanguage(savedLanguage);
})();