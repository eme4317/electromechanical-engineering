(function(){
  "use strict";
  var form=document.getElementById("chatForm");
  if(!form)return;
  var input=document.getElementById("questionInput");
  var messages=document.getElementById("chatMessages");
  var send=document.getElementById("sendButton");
  var status=document.getElementById("chatStatus");
  var serviceStatus=document.getElementById("serviceStatus");
  var serviceDescription=document.getElementById("serviceDescription");
  var serviceDot=document.getElementById("serviceDot");
  var clear=document.getElementById("clearChat");
  var languageButton=document.getElementById("language");
  var history=[];
  var busy=false;
  function lang(){return document.documentElement.lang==="om"?"om":"en";}
  function words(en,om){return lang()==="om"?om:en;}
  function setText(el,en,om){if(el)el.textContent=words(en,om);}
  function setStatus(en,om,ready){
    setText(status,en,om);
    status.classList.toggle("ready",!!ready);
  }
  function appendMessage(role,content){
    var article=document.createElement("article");
    article.className="ai-message "+(role==="user"?"ai-user":"ai-assistant");
    var avatar=document.createElement("span");
    avatar.className="ai-avatar";
    avatar.setAttribute("aria-hidden","true");
    avatar.textContent=role==="user"?"YOU":"EME";
    var bubble=document.createElement("div");
    bubble.className="ai-bubble";
    var label=document.createElement("strong");
    label.textContent=role==="user"?words("You","Ati"):words("EME AI Tutor","Gorsaa AI EME");
    var text=document.createElement("p");
    text.textContent=content;
    bubble.append(label,text);
    article.append(avatar,bubble);
    messages.append(article);
    messages.scrollTop=messages.scrollHeight;
    return article;
  }
  function setBusy(value){
    busy=value;
    send.disabled=value;
    input.disabled=value;
    setText(send,value?"Thinking…":"Send question",value?"Yaadaa jira…":"Gaaffii ergi");
  }
  async function ask(question){
    if(busy||!question.trim())return;
    appendMessage("user",question);
    history.push({role:"user",content:question});
    var pending=appendMessage("assistant",words("Thinking through your question…","Gaaffii kee irratti yaadaa jira…"));
    pending.querySelector("p").classList.add("ai-typing");
    setBusy(true);
    setStatus("Connecting to the secure EME AI service…","Tajaajila AI EME nageenya qabu waliin wal qunnamaa jira…",false);
    try{
      var response=await fetch("/api/ai/chat",{
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({messages:history.slice(-8),language:lang()})
      });
      var data=await response.json().catch(function(){return {};});
      if(!response.ok){
        var error=new Error(data.error||words("The AI service is not available yet.","Tajaajilli AI ammaaf hin jiru."));
        error.code=data.code||"AI_REQUEST_FAILED";
        throw error;
      }
      var answer=typeof data.answer==="string"?data.answer.trim():"";
      if(!answer)throw new Error(words("The AI returned an empty answer. Please try again.","AI deebii duwwaa kenne. Irra deebi'ii yaali."));
      pending.querySelector("p").classList.remove("ai-typing");
      pending.querySelector("p").textContent=answer;
      history.push({role:"assistant",content:answer});
      history=history.slice(-8);
      setStatus("AI Tutor is connected. Check important engineering details against trusted references.","Gorsaan AI wal qunnnameera. Odeeffannoo injinariingii barbaachisaa madda amanamaa waliin mirkaneessi.",true);
      serviceDot.classList.add("ready");
      setText(serviceStatus,"AI Tutor ready","Gorsaan AI qophaa'eera");
      setText(serviceDescription,"The secure AI service is responding.","Tajaajilli AI nageenya qabu deebii kennaa jira.");
    }catch(error){
      pending.remove();
      history.pop();
      var message=error.code==="AI_NOT_CONFIGURED"
        ?words("The AI service has not been activated yet. The interface is ready; Cloudflare Workers AI still needs to be connected.","Tajaajilli AI amma hin banamne. Fuulli qophaa'eera; Workers AI Cloudflare wal qunnamsiisuu barbaachisa.")
        :error.code==="AI_RATE_LIMITED"
          ?words("Please wait a minute before asking another question.","Maaloo gaaffii biraa gaafachuu dura daqiiqaa tokko eegi.")
          :error.message||words("Something went wrong. Please try again later.","Rakkoon uumameera. Booda irra deebi'ii yaali.");
      appendMessage("assistant",message);
      setStatus(message,"Rakkoon tajaajila AI irratti uumameera.",false);
    }finally{
      setBusy(false);
      input.focus();
    }
  }
  form.addEventListener("submit",function(event){
    event.preventDefault();
    var question=input.value.trim();
    if(!question)return;
    input.value="";
    ask(question);
  });
  document.querySelectorAll("[data-prompt-en][data-prompt-om]").forEach(function(button){
    button.addEventListener("click",function(){
      var question=button.getAttribute("data-prompt-"+lang());
      input.value=question||button.getAttribute("data-prompt-en")||"";
      input.focus();
    });
  });
  clear.addEventListener("click",function(){
    history=[];
    messages.innerHTML="";
    var welcome=words("Welcome back! Ask a new engineering question.","Baga nagaan deebite! Gaaffii injinariingii haaraa gaafadhu.");
    appendMessage("assistant",welcome);
    setStatus("New conversation started. Your previous chat is not stored by this page.","Mariin haaraan jalqabameera. Mariin duraanii fuula kanaan hin kuufamu.",false);
  });
  languageButton.addEventListener("click",function(){
    var next=lang()==="en"?"om":"en";
    document.documentElement.lang=next;
    languageButton.textContent=next==="en"?"Afaan Oromoo":"English";
    languageButton.setAttribute("aria-label",next==="en"?"Switch to Afaan Oromoo":"Switch to English");
    try{localStorage.setItem("eme-language",next);}catch(error){}
    input.placeholder=words("Ask an engineering question…","Gaaffii injinariingii gaafadhu…");
  });
  var saved="en";
  try{saved=localStorage.getItem("eme-language")==="om"?"om":"en";}catch(error){}
  document.documentElement.lang=saved;
  languageButton.textContent=saved==="en"?"Afaan Oromoo":"English";
  input.placeholder=saved==="en"?"Ask an engineering question…":"Gaaffii injinariingii gaafadhu…";
})();
