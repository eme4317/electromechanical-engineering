(function(){
  "use strict";
  function field(panel,name){
    var input=panel.querySelector('[data-field="'+name+'"]');
    return input?input.value.trim():"";
  }
  function number(panel,name){
    var value=Number(field(panel,name));
    return field(panel,name)===""||!Number.isFinite(value)?NaN:value;
  }
  function output(panel,text){
    var target=panel.querySelector("[data-calc-output]");
    if(target)target.textContent=text;
  }
  function calculate(panel){
    var type=panel.getAttribute("data-calculator");
    var om=!!panel.closest(".curriculum-om");
    var v=function(name){return number(panel,name);};
    var n=function(name){return field(panel,name);};
    var result="";
    if(type==="maintenance"){
      var scheduled=v("scheduled"),completed=v("completed"),planned=v("planned"),total=v("total");
      if([scheduled,completed,planned,total].some(Number.isNaN)||scheduled<=0||total<=0||completed<0||planned<0||completed>scheduled||planned>total||!Number.isInteger(scheduled)||!Number.isInteger(completed)){
        result=om?"Galmee sirrii galchi: scheduled fi total > 0; completed ≤ scheduled; planned ≤ total.":"Enter valid values: scheduled and total > 0; completed ≤ scheduled; planned ≤ total.";
      }else{
        result=(om?"Sagantaa irratti xumurame: ":"Schedule compliance: ")+(completed/scheduled*100).toFixed(1)+"% · "+(om?"Hojii karoorfame keessaa qooda: ":"Planned-work ratio: ")+(planned/total*100).toFixed(1)+"%.";
      }
    }else if(type==="reliability"){
      var mtbf=v("mtbf"),mttr=v("mttr"),mission=v("mission");
      if([mtbf,mttr,mission].some(Number.isNaN)||mtbf<=0||mttr<0||mission<0){
        result=om?"MTBF > 0; MTTR fi mission time ≥ 0 galchi.":"Enter MTBF > 0; MTTR and mission time ≥ 0.";
      }else{
        result="R(t) = "+(Math.exp(-mission/mtbf)*100).toFixed(2)+"% · "+(om?"Availability yeroo dhaabbataa: ":"Steady-state availability: ")+(mtbf/(mtbf+mttr)*100).toFixed(2)+"%.";
      }
    }else if(type==="condition"){
      var rpm=v("rpm");
      if(Number.isNaN(rpm)||rpm<=0)result=om?"RPM positive ta'e galchi.":"Enter a positive RPM value.";
      else result=(om?"Saffisa naanna'uu 1×: ":"1× running frequency: ")+(rpm/60).toFixed(3)+" Hz · 2×: "+(rpm/30).toFixed(3)+" Hz.";
    }else if(type==="asset"){
      var capex=v("capex"),energy=v("energy"),maint=v("maint"),years=v("years"),residual=v("residual");
      if([capex,energy,maint,years,residual].some(Number.isNaN)||[capex,energy,maint,residual].some(x=>x<0)||years<=0){
        result=om?"Gatii hundi ≥ 0; waggaa > 0 galchi.":"Enter non-negative costs and a study period greater than zero.";
      }else{
        result=(om?"Baasi waliigalaa (discount malee): ":"Undiscounted total cost of ownership: ")+(capex+years*(energy+maint)-residual).toFixed(2)+" · "+(om?"Gatii maallaqaa galchiteen.":"in the currency units entered.");
      }
    }else if(type==="safety"){
      var l=v("likelihood"),s=v("severity"),rl=v("residual-likelihood"),rs=v("residual-severity");
      if([l,s,rl,rs].some(Number.isNaN)||[l,s,rl,rs].some(x=>!Number.isInteger(x)||x<1||x>5)){
        result=om?"Lakkoofsa 1 hanga 5 guutuu galchi.":"Enter whole-number ratings from 1 to 5.";
      }else{
        result=(om?"Risk score jalqabaa: ":"Initial risk score: ")+(l*s)+" · "+(om?"Risk score hafaa: ":"Residual risk score: ")+(rl*rs)+". "+(om?"Matrix site hojii irra jiru hordofi.":"Interpret using the approved site risk matrix; scores alone do not authorise work.");
      }
    }else if(type==="research"){
      var raw=n("values"),arr=raw.split(",").map(function(x){return x.trim()===""?NaN:Number(x.trim());});
      if(!raw||arr.length<2||arr.some(function(x){return !Number.isFinite(x);}))result=om?"Safartuu lakkoofsaa lamaa ol comma'n addaan baasi.":"Enter at least two finite numeric measurements separated by commas.";
      else{
        var mean=arr.reduce(function(a,b){return a+b;},0)/arr.length;
        var variance=arr.reduce(function(a,b){return a+Math.pow(b-mean,2);},0)/(arr.length-1);
        result="n = "+arr.length+" · "+(om?"Giddugaleessa: ":"Mean: ")+mean.toFixed(4)+" · "+(om?"SD sample: ":"Sample SD: ")+Math.sqrt(variance).toFixed(4);
      }
    }else if(type==="product"){
      var weights=[v("w1"),v("w2"),v("w3")],a=[v("a1"),v("a2"),v("a3")],b=[v("b1"),v("b2"),v("b3")];
      if(weights.concat(a,b).some(Number.isNaN)||weights.some(x=>!Number.isInteger(x)||x<1||x>5)||a.concat(b).some(x=>!Number.isInteger(x)||x<1||x>5)){
        result=om?"Weight fi score hunda 1 hanga 5 guutuu ta'uu qabu.":"Enter whole-number weights and scores from 1 to 5.";
      }else{
        var sa=weights.reduce(function(t,w,i){return t+w*a[i];},0),sb=weights.reduce(function(t,w,i){return t+w*b[i];},0);
        result=(om?"Filannoo A: ":"Option A: ")+sa+" · "+(om?"Filannoo B: ":"Option B: ")+sb+" · "+(om?"Qabxii qofa; risk fi requirement dabalataan ilaali.":"Scores only: also review risks, requirements and evidence.");
      }
    }else if(type==="capstone"){
      var required=v("required"),verified=v("verified");
      if([required,verified].some(Number.isNaN)||!Number.isInteger(required)||!Number.isInteger(verified)||required<=0||verified<0||verified>required){
        result=om?"Requirement guutuu > 0; verified 0 hanga guutuu galchi.":"Enter whole-number requirements > 0 and verified from 0 to total.";
      }else result=(om?"Uwwisa requirement mirkanaa'e: ":"Verified requirement coverage: ")+(verified/required*100).toFixed(1)+"% ("+verified+"/"+required+").";
    }
    output(panel,result);
  }
  document.addEventListener("click",function(event){
    var button=event.target.closest("[data-calc-run]");
    if(!button)return;
    var panel=button.closest("[data-calculator]");
    if(panel)calculate(panel);
  });
  var style=document.createElement("style");
  style.textContent=".eme-calc{margin:20px 0;padding:18px;border:1px solid #cbdce5;border-radius:14px;background:#f7fafc}.eme-calc h3{margin-top:0}.eme-calc .calc-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,180px),1fr));gap:12px}.eme-calc label{display:block;font-weight:650;font-size:.95rem}.eme-calc input{display:block;width:100%;box-sizing:border-box;margin-top:5px;padding:10px;border:1px solid #91a9b8;border-radius:8px;background:white;color:#102d45;font:inherit}.eme-calc button{margin-top:14px;padding:10px 16px;border:0;border-radius:8px;background:#087b83;color:white;font-weight:700;cursor:pointer}.eme-calc [data-calc-output]{min-height:1.5em;font-weight:700;margin-bottom:0}.eme-calc small{display:block;margin-top:8px;color:#405765}@media(max-width:600px){.eme-calc{padding:14px}}";
  document.head.appendChild(style);
})();