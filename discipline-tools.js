(function(){
  "use strict";
  function value(widget,name){
    var input=widget.querySelector('[data-input="'+name+'"]');
    return input?Number(input.value):NaN;
  }
  function checked(widget,name){
    var input=widget.querySelector('[data-input="'+name+'"]');
    return !!(input&&input.checked);
  }
  function text(widget,message){
    var output=widget.querySelector("[data-tool-result]");
    if(output)output.textContent=message;
  }
  function updateLanguage(widget){
    var language=document.documentElement.lang==="om"?"om":"en";
    widget.querySelectorAll("[data-en][data-om]").forEach(function(el){el.textContent=el.getAttribute("data-"+language);});
  }
  function calculate(widget){
    var type=widget.getAttribute("data-tool");
    var lang=document.documentElement.lang==="om"?"om":"en";
    if(type==="three-phase-power"){
      var v=value(widget,"voltage"),i=value(widget,"current"),pf=value(widget,"pf");
      if(!Number.isFinite(v)||!Number.isFinite(i)||!Number.isFinite(pf)||v<=0||i<0||pf<0||pf>1){
        text(widget,lang==="om"?"Voltage fi current sirrii galchi; PF 0 hanga 1 gidduu ta'uu qaba.":"Enter valid voltage and current; power factor must be between 0 and 1.");return;
      }
      var kva=Math.sqrt(3)*v*i/1000,kw=kva*pf,kvar=Math.sqrt(Math.max(0,kva*kva-kw*kw));
      text(widget,"P = "+kw.toFixed(2)+" kW · S = "+kva.toFixed(2)+" kVA · Q ≈ "+kvar.toFixed(2)+" kVAr");
    }else if(type==="shaft-power"){
      var t=value(widget,"torque"),n=value(widget,"speed"),eff=value(widget,"efficiency");
      if(!Number.isFinite(t)||!Number.isFinite(n)||!Number.isFinite(eff)||t<0||n<0||eff<=0||eff>100){
        text(widget,lang==="om"?"Torque fi speed zeeroo ykn isaa ol; efficiency 0 ol hanga 100% ta'uu qaba.":"Enter non-negative torque and speed; efficiency must be greater than 0 and at most 100%.");return;
      }
      var out=2*Math.PI*n*t/60/1000,input=out/(eff/100),loss=input-out;
      text(widget,"Pout = "+out.toFixed(3)+" kW · Pin ≈ "+input.toFixed(3)+" kW · Loss ≈ "+loss.toFixed(3)+" kW");
    }else if(type==="mesh-check"){
      var ref=value(widget,"reference"),sim=value(widget,"simulation");
      if(!Number.isFinite(ref)||!Number.isFinite(sim)||ref<=0||sim<0){
        text(widget,lang==="om"?"Gatii reference 0 ol fi gatii simulation zeeroo ykn isaa ol galchi.":"Enter a positive reference value and a non-negative simulation value.");return;
      }
      var error=Math.abs(sim-ref)/ref*100;
      text(widget,"Relative difference from reference = "+error.toFixed(2)+"%");
    }else if(type==="plc-permissive"){
      var start=checked(widget,"start"),estop=checked(widget,"estop"),guard=checked(widget,"guard"),fault=checked(widget,"fault"),end=checked(widget,"end");
      var state=!estop?(lang==="om"?"DHAABBII: emergency-stop hojiirra jira":"STOP: emergency stop active"):
        !guard?(lang==="om"?"DHAABBII: guard banaadha":"STOP: guard is open"):
        fault?(lang==="om"?"DHAABBII: fault jira":"STOP: fault is active"):
        end?(lang==="om"?"DHAABBII: sensor dhuma ga'e":"STOP: end sensor reached"):
        start?(lang==="om"?"HOJII: hayyamni hundi guutame":"RUN: all permissives satisfied"):
        (lang==="om"?"DHAABBII: ajajni start hin kennamne":"STOP: no start request");
      text(widget,state);
    }else if(type==="risk-matrix"){
      var severity=value(widget,"severity"),likelihood=value(widget,"likelihood");
      if(!Number.isInteger(severity)||!Number.isInteger(likelihood)||severity<1||severity>5||likelihood<1||likelihood>5){
        text(widget,lang==="om"?"Severity fi likelihood 1 hanga 5 gidduu filadhu.":"Choose severity and likelihood from 1 to 5.");return;
      }
      var score=severity*likelihood;
      var band=score<=4?(lang==="om"?"Balaa xiqqaa":"Low"):(score<=9?(lang==="om"?"Balaa giddu-galeessaa":"Moderate"):(score<=16?(lang==="om"?"Balaa ol'aanaa":"High"):(lang==="om"?"Balaa baay'ee ol'aanaa":"Very high")));
      text(widget,(lang==="om"?"Score balaa":"Illustrative risk score")+": "+score+"/25 · "+band);
    }
  }
  document.querySelectorAll("[data-tool]").forEach(function(widget){
    updateLanguage(widget);
    widget.querySelectorAll("input,select").forEach(function(input){input.addEventListener("input",function(){calculate(widget);});input.addEventListener("change",function(){calculate(widget);});});
    calculate(widget);
  });
  new MutationObserver(function(){
    document.querySelectorAll("[data-tool]").forEach(function(widget){updateLanguage(widget);calculate(widget);});
  }).observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});
})();