(function(){
  "use strict";
  var button=document.querySelector("[data-site-language-toggle]");
  if(!button)return;
  function setLanguage(language){
    document.querySelectorAll("[data-en][data-om]").forEach(function(el){
      if(el.children.length>0)return;
      var value=el.getAttribute("data-"+language);
      if(value!==null)el.textContent=value;
    });
    document.documentElement.lang=language;
    button.textContent=language==="en"?"Afaan Oromoo":"English";
    button.setAttribute("aria-label",language==="en"?"Switch to Afaan Oromoo":"Switch to English");
    button.setAttribute("aria-pressed",language==="om"?"true":"false");
    try{window.localStorage.setItem("eme-language",language);}catch(error){}
  }
  button.addEventListener("click",function(){
    setLanguage(document.documentElement.lang==="om"?"en":"om");
  });
  var savedLanguage="en";
  try{savedLanguage=window.localStorage.getItem("eme-language")==="om"?"om":"en";}catch(error){}
  setLanguage(savedLanguage);
})();