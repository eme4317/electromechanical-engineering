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
  function renderVibrationLab(panel){
    var rpmInput=panel.querySelector("[data-vibration-rpm]");
    var rateInput=panel.querySelector("[data-vibration-rate]");
    var summary=panel.querySelector("[data-vibration-summary]");
    var wave=panel.querySelector("[data-vibration-waveform]");
    var spectrum=panel.querySelector("[data-vibration-spectrum]");
    var om=!!panel.closest(".curriculum-om");
    var rpm=Number(rpmInput.value),fs=Number(rateInput.value),N=512,f1=rpm/60,f2=2*f1,nyquist=fs/2;
    if(!Number.isFinite(rpm)||rpm<=0||rpm>100000){
      summary.textContent=om?"RPM 1 hanga 100000 gidduutti galchi.":"Enter an RPM value from 1 to 100000.";
      wave.replaceChildren();spectrum.replaceChildren();return;
    }
    if(!Number.isFinite(fs)||fs<=0||f2>=nyquist){
      summary.textContent=om?"2× frequency Nyquist (sample rate/2) keessaa ol jira. Sample rate olkaasi.":"The 2× component is at or above Nyquist (sample rate/2). Choose a higher sample rate.";
      wave.replaceChildren();spectrum.replaceChildren();return;
    }
    var samples=[],windowSum=0;
    for(var i=0;i<N;i++){
      var w=0.5-0.5*Math.cos(2*Math.PI*i/(N-1));
      var raw=Math.sin(2*Math.PI*f1*i/fs)+0.35*Math.sin(2*Math.PI*f2*i/fs);
      samples.push({t:i/fs,y:raw,windowed:raw*w,w:w});
      windowSum+=w;
    }
    var bins=[];
    for(var k=0;k<=N/2;k++){
      var re=0,im=0;
      for(var n=0;n<N;n++){
        var angle=2*Math.PI*k*n/N;
        re+=samples[n].windowed*Math.cos(angle);im-=samples[n].windowed*Math.sin(angle);
      }
      var mag=Math.hypot(re,im)/windowSum*(k===0||k===N/2?1:2);
      bins.push({f:k*fs/N,a:mag});
    }
    function plotSvg(points,kind,maxX,minY,maxY,label){
      var W=640,H=190,L=42,R=12,T=12,B=30,pw=W-L-R,ph=H-T-B;
      var path=points.map(function(p,i){return (i?"L":"M")+(L+p.x/maxX*pw).toFixed(2)+" "+(T+ph-((p.y-minY)/(maxY-minY))*ph).toFixed(2);}).join(" ");
      var axes='<path d="M'+L+' '+T+'V'+(T+ph)+'H'+(L+pw)+'" fill="none" stroke="#557080" stroke-width="1.5"/>';
      var svg='<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+label+'" xmlns="http://www.w3.org/2000/svg">'+axes+'<path d="'+path+'" fill="none" stroke="#087b83" stroke-width="2" vector-effect="non-scaling-stroke"/><text x="'+L+'" y="'+(H-7)+'" font-size="11" fill="currentColor">0</text><text x="'+(L+pw)+'" y="'+(H-7)+'" text-anchor="end" font-size="11" fill="currentColor">'+maxX.toFixed(1)+'</text><text x="8" y="15" font-size="11" fill="currentColor">'+kind+'</text></svg>';
      return svg;
    }
    var maxAmp=Math.max.apply(null,samples.map(function(p){return Math.abs(p.y);}))||1;
    wave.innerHTML=plotSvg(samples.map(function(p){return {x:p.t,y:p.y};}),"Amplitude",samples[N-1].t,-maxAmp*1.08,maxAmp*1.08,"Unwindowed synthetic vibration waveform in time domain");
    var maxMag=Math.max.apply(null,bins.map(function(p){return p.a;}))||1;
    var bars=bins.map(function(p){return {x:p.f,y:p.a};});
    spectrum.innerHTML=plotSvg(bars,"Magnitude",nyquist,0,maxMag*1.12,"One-sided FFT magnitude spectrum of synthetic vibration signal");
    var resolution=fs/N;
    summary.textContent=(om?"1× = ":"1× = ")+f1.toFixed(2)+" Hz · 2× = "+f2.toFixed(2)+" Hz · "+(om?"Nyquist = ":"Nyquist = ")+nyquist.toFixed(1)+" Hz · Δf = "+resolution.toFixed(3)+" Hz · "+N+" samples ("+(N/fs).toFixed(2)+" s).";
  }
  document.addEventListener("click",function(event){
    var button=event.target.closest("[data-vibration-run]");
    if(!button)return;
    var panel=button.closest("[data-vibration-lab]");
    if(panel)renderVibrationLab(panel);
  });
  document.addEventListener("click",function(event){
    var button=event.target.closest("[data-ethics-check]");
    if(!button)return;
    var panel=button.closest("[data-ethics-lab]");
    if(!panel)return;
    var feedback=panel.querySelector("[data-ethics-feedback]");
    if(!feedback)return;
    var selected=panel.querySelector('input[type="radio"]:checked');
    if(!selected){
      feedback.textContent=panel.getAttribute("data-message-empty")||"Select one action before checking.";
      feedback.setAttribute("data-state","empty");
      return;
    }
    var correct=selected.value===panel.getAttribute("data-correct");
    feedback.textContent=correct?panel.getAttribute("data-message-correct"):panel.getAttribute("data-message-incorrect");
    feedback.setAttribute("data-state",correct?"correct":"incorrect");
  });
  var style=document.createElement("style");
  style.textContent=".vibration-lab{margin:22px 0;padding:18px;border:1px solid #cbdce5;border-radius:14px;background:#fff}.vibration-controls{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,190px),1fr));gap:12px}.vibration-lab label{display:block;font-weight:650}.vibration-lab input,.vibration-lab select{display:block;width:100%;box-sizing:border-box;margin-top:5px;padding:10px;border:1px solid #91a9b8;border-radius:8px;background:white;color:#102d45;font:inherit}.vibration-lab button{margin-top:14px;padding:10px 16px;border:0;border-radius:8px;background:#087b83;color:white;font-weight:700;cursor:pointer}.vibration-lab [data-vibration-summary]{font-weight:700}.vibration-plot{margin:12px 0;padding:10px;border:1px solid #d8e4e9;border-radius:9px;overflow:hidden}.vibration-plot h4{margin:0 0 6px}.vibration-plot svg{display:block;width:100%;height:auto;max-height:220px}.vibration-note{font-size:.92rem}.eme-calc{margin:20px 0;padding:18px;border:1px solid #cbdce5;border-radius:14px;background:#f7fafc}.eme-calc h3{margin-top:0}.eme-calc .calc-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,180px),1fr));gap:12px}.eme-calc label{display:block;font-weight:650;font-size:.95rem}.eme-calc input{display:block;width:100%;box-sizing:border-box;margin-top:5px;padding:10px;border:1px solid #91a9b8;border-radius:8px;background:white;color:#102d45;font:inherit}.eme-calc button{margin-top:14px;padding:10px 16px;border:0;border-radius:8px;background:#087b83;color:white;font-weight:700;cursor:pointer}.eme-calc [data-calc-output]{min-height:1.5em;font-weight:700;margin-bottom:0}.eme-calc small{display:block;margin-top:8px;color:#405765}.ethics-lab{margin:20px 0;padding:18px;border:1px solid #cbdce5;border-radius:14px;background:#f7fafc}.ethics-lab fieldset{border:0;padding:0;margin:0}.ethics-lab legend{font-weight:750;margin-bottom:10px}.ethics-lab label{display:flex;gap:10px;align-items:flex-start;margin:9px 0;padding:11px;border:1px solid #d5e1e8;border-radius:9px;background:#fff;cursor:pointer}.ethics-lab input[type=radio]{width:auto;margin:4px 0 0;flex:0 0 auto}.ethics-lab button{margin-top:12px;padding:10px 16px;border:0;border-radius:8px;background:#087b83;color:white;font-weight:700;cursor:pointer}.ethics-lab [data-ethics-feedback]{min-height:1.5em;font-weight:700}.ethics-lab [data-ethics-feedback][data-state=correct]{color:#087b83}.ethics-lab [data-ethics-feedback][data-state=incorrect]{color:#a63b3b}@media(max-width:600px){.eme-calc{padding:14px}.ethics-lab{padding:14px}}";
  document.head.appendChild(style);
})();