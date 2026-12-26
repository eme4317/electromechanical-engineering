(function(){
  "use strict";
  // Keep the visitor's language choice across pages; English remains the first-visit default.
  var savedLanguage="en";
  try{
    savedLanguage=window.localStorage.getItem("eme-language")==="om"?"om":"en";
  }catch(error){}
  document.documentElement.lang=savedLanguage;
  // Let page-specific language controllers refresh titles, diagrams and other custom UI.
  try{if(typeof window.setLanguage==="function")window.setLanguage(savedLanguage);}catch(error){}
  var footer=document.querySelector("footer");
  if(!footer){footer=document.createElement("footer");document.body.appendChild(footer);}
  footer.className="site-footer eme-global-footer";
  footer.setAttribute("role","contentinfo");
  footer.innerHTML=
    '<div class="eme-footer-wrap">'+
      '<div class="eme-footer-brand-block">'+
        '<a class="eme-footer-brand" href="index.html" aria-label="EME homepage">'+
          '<img src="images/eme-logo.svg" alt="EME symbol" width="52" height="52" loading="lazy">'+
          '<span><strong>EME | Electromechanical</strong><small>Learn · Build · Maintain</small></span>'+
        '</a>'+
        '<p data-footer-en="Engineering learning resources in English and Afaan Oromoo." data-footer-om="Maddoota barnoota injinariingii Afaan Ingilizii fi Afaan Oromoo.">Engineering learning resources in English and Afaan Oromoo.</p>'+
        '<small class="eme-footer-copy" data-footer-en="© '+new Date().getFullYear()+' EME | Electromechanical. All rights reserved." data-footer-om="© '+new Date().getFullYear()+' EME | Electromechanical. Mirgi hundi eegama.">© '+new Date().getFullYear()+' EME | Electromechanical. All rights reserved.</small>'+
      '</div>'+
      '<nav class="eme-footer-links" aria-label="Footer navigation">'+
        '<a href="index.html" data-footer-en="Home" data-footer-om="Mana">Home</a>'+
        '<a href="index.html#subjects" data-footer-en="Subjects" data-footer-om="Damee barnootaa">Subjects</a>'+
        '<a href="index.html#projects" data-footer-en="Projects" data-footer-om="Pirojektoota">Projects</a>'+
        '<a href="index.html#resources" data-footer-en="Study Resources" data-footer-om="Maddoota barnootaa">Study Resources</a>'+
        '<a href="learning-system.html" data-footer-en="Learning System" data-footer-om="Sirna barnootaa">Learning System</a>'+
      '<a href="ai-tutor.html" data-footer-en="AI Tutor" data-footer-om="Gargaaraa AI">AI Tutor</a>'+
        '<a href="learning-library.html" data-footer-en="Learning Library" data-footer-om="Kuusaa barnootaa">Learning Library</a>'+
        '<a href="advanced-electromechanical-roadmap.html" data-footer-en="Roadmap" data-footer-om="Karoora daandii">Roadmap</a>'+
        '<a href="subject-learning-standard.html" data-footer-en="Learning Standard" data-footer-om="Istaandardii barnootaa">Learning Standard</a>'+
        '<a href="about.html" data-footer-en="About" data-footer-om="Waa’ee EME">About</a>'+
        '<a href="contact.html" data-footer-en="Contact" data-footer-om="Nu qunnamaa">Contact</a>'+
        '<a href="partnerships.html" data-footer-en="Sponsorship & Partnerships" data-footer-om="Deeggarsa fi Tumsa">Sponsorship & Partnerships</a>'+
        '<a href="learning-store.html" data-footer-en="Learning Store" data-footer-om="Kuusaa Barnootaa">Learning Store</a>'+
        '<a href="privacy.html" data-footer-en="Privacy" data-footer-om="Iccitii dhuunfaa">Privacy</a>'+
      '</nav>'+
    '</div>';
  function updateFooterLanguage(){
    var language=document.documentElement.lang==="om"?"om":"en";
    footer.querySelectorAll("[data-footer-en][data-footer-om]").forEach(function(el){
      el.textContent=el.getAttribute("data-footer-"+language);
    });
    var nav=footer.querySelector(".eme-footer-links");
    if(nav)nav.setAttribute("aria-label",language==="om"?"Geessituu miilaa":"Footer navigation");
    var brand=footer.querySelector(".eme-footer-brand");
    if(brand)brand.setAttribute("aria-label",language==="om"?"Gara fuula jalqabaa EME":"EME homepage");
  }
  updateFooterLanguage();
  function syncLanguageButtons(){
    var language=document.documentElement.lang==="om"?"om":"en";
    var toggleSelector="#languageToggle,#systemLanguageToggle,#language,#languageBtn,#lang,[data-site-language-toggle],[data-curriculum-language-toggle],.lang-btn,.lang,.language-button,.eme-auto-language-toggle";
    document.querySelectorAll(toggleSelector).forEach(function(button){
      button.textContent=language==="en"?"Afaan Oromoo":"English";
      button.setAttribute("aria-label",language==="en"?"Switch to Afaan Oromoo":"Switch to English");
      button.setAttribute("aria-pressed",language==="om"?"true":"false");
    });
    var englishButtons=document.querySelectorAll("#enBtn,#englishBtn,#englishButton");
    var oromoButtons=document.querySelectorAll("#omBtn,#oromoBtn,#oromoButton");
    englishButtons.forEach(function(button){
      button.classList.toggle("active",language==="en");
      button.setAttribute("aria-pressed",language==="en"?"true":"false");
    });
    oromoButtons.forEach(function(button){
      button.classList.toggle("active",language==="om");
      button.setAttribute("aria-pressed",language==="om"?"true":"false");
    });
  }
  function saveLanguagePreference(){
    try{window.localStorage.setItem("eme-language",document.documentElement.lang==="om"?"om":"en");}catch(error){}
  }
  document.addEventListener("click",function(event){
    var button=event.target.closest&&event.target.closest("button");
    if(!button)return;
    if(button.matches("#languageToggle,#systemLanguageToggle,#language,#languageBtn,#lang,#enBtn,#omBtn,#englishBtn,#oromoBtn,#englishButton,#oromoButton,[data-site-language-toggle],[data-curriculum-language-toggle],.lang-btn,.lang,.language-button,.eme-auto-language-toggle")){
      saveLanguagePreference();
    }
  });
  function syncBilingualContent(){
    var language=document.documentElement.lang==="om"?"om":"en";
    document.querySelectorAll(".en").forEach(function(el){el.hidden=language!=="en";el.classList.toggle("active",language==="en");});
    document.querySelectorAll(".om").forEach(function(el){el.hidden=language!=="om";el.classList.toggle("active",language==="om");});
    document.querySelectorAll("[data-en][data-om]").forEach(function(el){
      if(el.children.length===0)el.textContent=el.getAttribute("data-"+language);
    });
    updateFooterLanguage();
    syncLanguageButtons();
  }
  new MutationObserver(function(){
    saveLanguagePreference();
    syncBilingualContent();
  }).observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});
  syncBilingualContent();
  syncLanguageButtons();
  var header=document.querySelector("header");
  var headerNav=header&&header.querySelector("nav");
  var languageContainer=headerNav||(header&&(header.querySelector(".top")||header));
  var bilingualContent=(document.querySelector(".en")&&document.querySelector(".om"))||document.querySelector("[data-en][data-om]");
  var existingLanguageButton=!!document.querySelector("[data-curriculum-language-toggle],[data-site-language-toggle],#language,#languageBtn,#lang,#systemLanguageToggle,#enBtn,#omBtn,#englishBtn,#oromoBtn,#englishButton,#oromoButton")||(header&&Array.from(header.querySelectorAll("button")).some(function(btn){
    return /afaan\s*oromoo|switch language|english|language/i.test(btn.textContent+" "+btn.id+" "+btn.className);
  }));
  if(languageContainer&&bilingualContent&&!existingLanguageButton){
    var languageButton=document.createElement("button");
    languageButton.type="button";
    languageButton.className="eme-auto-language-toggle";
    languageButton.textContent="Afaan Oromoo";
    languageButton.setAttribute("aria-label","Switch to Afaan Oromoo");
    languageButton.setAttribute("aria-pressed","false");
    languageButton.style.cssText="min-height:42px;padding:9px 12px;border:0;border-radius:8px;background:#087b83;color:#fff;font-weight:750;cursor:pointer";
    languageContainer.appendChild(languageButton);
    languageButton.addEventListener("click",function(){
      var next=document.documentElement.lang==="om"?"en":"om";
      document.documentElement.lang=next;
      languageButton.textContent=next==="en"?"Afaan Oromoo":"English";
      languageButton.setAttribute("aria-label",next==="en"?"Switch to Afaan Oromoo":"Switch to English");
      languageButton.setAttribute("aria-pressed",next==="om"?"true":"false");
      syncBilingualContent();
    });
  }
  syncLanguageButtons();
  if(!document.getElementById("eme-global-footer-styles")){
    var style=document.createElement("style");style.id="eme-global-footer-styles";
    style.textContent=
      '.eme-global-footer{display:block!important;margin:0!important;padding:30px 0 24px!important;background:linear-gradient(120deg,#071729,#0b2945)!important;color:#e3edf4!important;border:0!important;font-family:Arial,Helvetica,sans-serif!important}'+
      '.eme-footer-wrap{width:min(1160px,calc(100% - 40px));margin:0 auto;display:flex;justify-content:space-between;align-items:center;gap:32px}'+
      '.eme-footer-brand{display:flex;align-items:center;gap:12px;color:#fff!important;text-decoration:none!important}'+
      '.eme-footer-brand img{width:52px;height:52px;object-fit:contain;flex:0 0 auto}'+
      '.eme-footer-brand span{display:flex;flex-direction:column;gap:4px}'+
      '.eme-footer-brand strong{font-size:1.15rem;line-height:1.2;color:#fff}'+
      '.eme-footer-brand small,.eme-footer-brand-block p,.eme-footer-copy{color:#c8d8e5!important}'+
      '.eme-footer-brand-block p{margin:10px 0 5px;font-size:.92rem}'+
      '.eme-footer-copy{font-size:.78rem}'+
      '.eme-footer-links{display:grid;grid-template-columns:repeat(2,minmax(115px,1fr));gap:8px 20px;min-width:280px}'+
      '.eme-footer-links a{display:inline-block;padding:5px 0;color:#fff!important;text-decoration:none!important;font-size:.9rem;font-weight:650}'+
      '.eme-footer-links a:hover{color:#85e5de!important;text-decoration:underline!important}'+
      '.eme-global-footer a:focus-visible{outline:3px solid #85e5de!important;outline-offset:3px!important}'+
      'header .brand-mark,header .brand img,header .road-brand img{width:48px!important;height:48px!important;max-width:48px!important;object-fit:contain}'+
      'header .header-inner,header .head,header .road-head-inner{min-height:68px!important;gap:12px}'+
      'header .brand,header .road-brand{font-size:.96rem;gap:9px}'+
      '@media(max-width:700px){header .brand-mark,header .brand img,header .road-brand img{width:44px!important;height:44px!important;max-width:44px!important}header .header-inner,header .head,header .road-head-inner{min-height:60px!important;padding-block:6px}header .head nav,header .road-nav{width:100%;display:flex;flex-wrap:wrap;justify-content:flex-start;gap:7px}header .brand,header .road-brand{font-size:.92rem}header .road-head-inner{flex-wrap:wrap}}'+
      '@media(max-width:380px){header .brand-mark,header .brand img,header .road-brand img{width:40px!important;height:40px!important;max-width:40px!important}header .brand,header .road-brand{font-size:.88rem}}'+
      '@media(max-width:700px){.eme-footer-wrap{width:calc(100% - 32px);align-items:flex-start;flex-direction:column;gap:22px}.eme-footer-links{width:100%;min-width:0;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 14px}.eme-footer-brand strong{font-size:1.05rem}}'+
      '@media(max-width:360px){.eme-footer-brand img{width:44px;height:44px}.eme-footer-brand strong{font-size:.98rem}}'+
      '@media(max-width:700px){.layout,.layout>*{min-width:0!important;max-width:100%!important}.tablewrap,.table-wrap,.table-responsive{min-width:0!important;max-width:100%!important;overflow-x:auto!important}table{width:100%!important;max-width:100%!important;min-width:0!important;table-layout:fixed}td,th{overflow-wrap:anywhere;word-break:normal}figure,.tutorial-figure{min-width:0!important;max-width:100%!important;margin-left:0!important;margin-right:0!important;overflow:hidden}figure img,figure svg{display:block;width:100%!important;max-width:100%!important;height:auto!important}img,svg,video,iframe,canvas{max-width:100%!important;height:auto}pre{max-width:100%;white-space:pre-wrap;overflow-wrap:anywhere}code{max-width:100%;white-space:normal;overflow-wrap:anywhere}}';
    document.head.appendChild(style);
  }
})();