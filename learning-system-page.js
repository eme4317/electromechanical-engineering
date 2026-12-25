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
 const omTitles={
  "Electric Motor Basics":"Bu'uura Mootara Elektirikii",
  "Electrical Power & Energy":"Humna Elektirikii fi Anniisaa",
  "Three-Phase Transformers":"Tiraansfoormaroota Faazii Sadii",
  "Star-Delta Motor Starter":"Starter Mootaraa Star-Delta",
  "Electrical Motors & Transformers Study Pack":"Qophii Barnootaa Mootorootaa fi Tiraansfoormarootaa",
  "Arduino Automatic Transfer Switch Project":"Pirojektii Arduino Automatic Transfer Switch",
  "DOL Motor Starter Project":"Pirojektii Starter Mootaraa DOL",
  "Engineering Calculus for Electromechanical Systems":"Herrega Calculus Sirnoota Electromechanical",
  "Linear Algebra and Complex Numbers":"Linear Algebra fi Lakkoofsota Complex",
  "Numerical Methods and Engineering Computation":"Mala Lakkoofsaa fi Shallaggii Kompiitaraa",
  "Engineering Statistics, Measurement and Uncertainty":"Istaatistiksii Injinariingii, Safartuu fi Hin-Mirkanoomina",
  "Engineering Mechanics & Materials Foundations":"Bu'uura Makaaniksii fi Meeshaalee",
  "Thermodynamics & Heat Transfer Foundations":"Bu'uura Thermodynamics fi Daddarbinsa Ho'aa",
  "Advanced Electrical Circuit Analysis":"Xiinxala Sarkiyuutii Elektirikii Sadarkaa Olaanaa",
  "Electrical Power Systems Protection":"Sirna Humna Elektirikii fi Eegumsa",
  "Variable-Frequency Drives & Motor Control":"Drive Saffisa Jijjiiramaa fi To'annoo Mootaraa",
  "Mechanical Shaft Design: Bending, Torsion & Fatigue":"Dizaayinii Shaft: Bending, Torsion fi Fatigue",
  "Bearings: Selection, Life & Failure":"Bearings: Filannoo, Umurii fi Kufaatii",
  "Pumps, Compressors & Fluid Systems":"Pumps, Compressors fi Sirna Dhangala'oo",
  "Hydraulic & Pneumatic Power Transmission":"Dabarsa Humna Hydraulic fi Pneumatic",
  "Refrigeration & Air Conditioning":"Refrigeration fi Air Conditioning",
  "Steam & Gas Turbines: Energy Conversion":"Steam fi Gas Turbines: Jijjiirama Anniisaa",
  "Industrial Instrumentation & Sensors":"Instrumentation Industirii fi Sensara",
  "Control Systems Modelling & PID":"Moodeela Sirna To'annoo fi PID",
  "PLC Conveyor Automation Design":"Dizaayinii Automation Conveyor PLC",
  "Industrial Robotics & Kinematics":"Roobootiksii Industirii fi Kinematics",
  "CAD Engineering Drawings & GD&T":"CAD, Fakkii Injinariingii fi GD&T",
  "Finite Element Analysis: Structural Simulation":"Finite Element Analysis fi Simuleeshinii Caasaa",
  "Digital Twins & Model-Based Systems Engineering":"Digital Twin fi MBSE",
  "Reliability Engineering, FMEA & Root Cause Analysis":"Injinariingii Amanamummaa, FMEA fi RCA",
  "Engineering Research Methodology & Experimental Design":"Mala Qorannoo Injinariingii fi Dizaayinii Qorannoo",
  "Mechanical Parts and Machine Elements":"Qaamolee Makaanikaa fi Qaamolee Maashinii",
  "Electrical Machines Practice":"Shaakala Maashinoota Elektirikii",
  "Electrical Engineering Revision Practice":"Shaakala Irra-deebii Injinariingii Elektirikii",
  "Mechanical Engineering Revision Practice":"Shaakala Irra-deebii Injinariingii Makaanikaa",
  "PLC Conveyor Project":"Pirojektii Conveyor PLC",
  "Engineering Mechanics: Dynamics & Vibration":"Dynamics fi Vibration Injinariingii",
  "Advanced Electromechanical Research Areas & Capstone Engineering":"Qorannoo Elektromekaanikaa Sadarkaa Olaanaa fi Pirojektii Xumuraa",
  "Centrifugal Pump Performance Analysis Project":"Pirojektii Xiinxala Raawwii Pump Centrifugal",
  "Computational Fluid Dynamics for Electromechanical Systems":"Computational Fluid Dynamics Sirnoota Elektromekaanikaaf",
  "Electromagnetic Field Simulation & Electric Machine Design":"Simuleeshinii Dirree Elektroomaagneetii fi Dizaayinii Maashinii Elektirikii",
  "Electromechanical System Modelling & Co-Simulation":"Moodeela Sirna Elektromekaanikaa fi Co-Simulation",
  "Embedded Systems and Microcontrollers":"Embedded Systems fi Microcontrollers",
  "Engineering Design Methodology & Requirements":"Mala Dizaayinii Injinariingii fi Ulaagaalee",
  "Engineering Design Optimisation & Sensitivity Analysis":"Fooyyessa Dizaayinii Injinariingii fi Xiinxala Sensitivity",
  "Engineering Innovation & Product Development":"Kalaqa Injinariingii fi Guddina Oomishaa",
  "Industrial Asset Management & Lifecycle Engineering":"Bulchiinsa Qabeenya Industirii fi Marsaa Jireenyaa",
  "Industrial Communication Networks and Protocols":"Neetworkii Qunnamtii Industirii fi Protocols",
  "Industrial Condition Monitoring & Predictive Maintenance":"Hordoffii Haala Meeshaa fi Suphaa Tilmaamaa",
  "Industrial Maintenance Engineering & Work Management":"Injinariingii Suphaa Industirii fi Bulchiinsa Hojii",
  "Industrial Safety, Risk Assessment & Permit-to-Work":"Nageenya Industirii, Madaallii Balaa fi Hayyama Hojii",
  "Manufacturing Processes & Workshop Engineering":"Adeemsa Oomishaa fi Injinariingii Workshop",
  "Professional Engineering Practice, Ethics & Standards":"Hojii Ogummaa Injinariingii, Naamusa fi Istaandardii",
  "Regenerative Braking and Energy Recovery":"Braking Deebisanii Fayyadamuu fi Anniisaa Deebisuu",
  "Renewable Energy Systems and Grid Integration":"Sirna Anniisaa Haaromfamuu fi Walitti Hidhuu Grid",
  "Servo Drives and Precision Motion Control":"Servo Drives fi To'annoo Sochii Sirrii",
  "Soft Starters for Three-Phase Induction Motors":"Soft Starters Mootaroota Induction Faazii Sadii",
  "Thermal Engineering Simulation & Heat-Transfer Analysis":"Simuleeshinii Injinariingii Ho'aa fi Xiinxala Daddarbinsa Ho'aa"
 };
 const omNotes={
  "Electric Motor Basics":"Mootara elektirikii ijaaramuu, seera hojii fi shallaggii bu'uuraa irraa jalqabi.",
  "Electrical Power & Energy":"Yaad-rimeewwan humnaa fi anniisaa maashinoota fi sirnoota industirii keessatti barbaachisan ijaari.",
  "Three-Phase Transformers":"Barnoota transformer bu'uuraa gara xiinxala sirna humnaa sadarkaa olaanaatti walqabsiisa.",
  "Star-Delta Motor Starter":"Logic contactor, interlock fi eegumsa mootaraa hojii qabatamaatti oolchi.",
  "Electrical Motors & Transformers Study Pack":"Madda walitti qabame; barnoota bal'aaf tutorial addaa fayyadami.",
  "Arduino Automatic Transfer Switch Project":"Eegumsa elektirikii, sensing, logic fi automation pirojektii tokko keessatti walitti fida.",
  "DOL Motor Starter Project":"Bu'uura to'annoo mootaraa dizaayinii starter qabatamaa keessatti hojii irra oolchi.",
  "Engineering Calculus for Electromechanical Systems":"Meeshaalee herregaa barnoota injinariingii sadarkaa olaanaa hunda keessatti fayyadaman.",
  "Linear Algebra and Complex Numbers":"Xiinxala AC, modelling fi shallaggii jijjiiramtoota hedduu deeggaru.",
  "Numerical Methods and Engineering Computation":"Furmaata numerical qorachuu fi simuleeshinii injinariingii itti gaafatamummaan fayyadamuu barsiisa.",
  "Engineering Statistics, Measurement and Uncertainty":"Qulqullina safartuu, qorannoo fi amanamummaa irratti xiyyeeffata.",
  "Engineering Mechanics & Materials Foundations":"Bu'uura dizaayinii machine element fi amanamummaa makaanikaa.",
  "Thermodynamics & Heat Transfer Foundations":"Energy balance fi seerota daddarbinsa ho'aa sirnoota thermal keessatti fayyadaman kenna.",
  "Advanced Electrical Circuit Analysis":"Yaad-rimee elektirikii bu'uuraa gara xiinxala sarkiyuutii sirna qabeessaatti fida.",
  "Electrical Power Systems Protection":"Xiinxala sirna humnaa eegumsa fi hojii nageenya qabu waliin walqabsiisa.",
  "Variable-Frequency Drives & Motor Control":"Jalqabsiisa mootaraa irraa gara drive saffisa jijjiiramaa fi closed-loop controltti ce'a.",
  "Mechanical Shaft Design: Bending, Torsion & Fatigue":"Makaaniksii fi jabina meeshaalee qaama maashinii dhugaa irratti hojii irra oolcha.",
  "Bearings: Selection, Life & Failure":"Filannoo qaama, tilmaama umurii fi murtii suphaa walqabsiisa.",
  "Pumps, Compressors & Fluid Systems":"Fluid mechanics irraa gara raawwii maashinii fi amala sirnaatti ce'a.",
  "Hydraulic & Pneumatic Power Transmission":"Dabarsa humna makaanikaa sensing fi automated control waliin walqabsiisa.",
  "Refrigeration & Air Conditioning":"Thermodynamics gara xiinxala marsaa refrigeration fi sizingtti hojii irra oolcha.",
  "Steam & Gas Turbines: Energy Conversion":"Marsaa thermodynamic, power shaft fi oomisha elektirikii walqabsiisa.",
  "Industrial Instrumentation & Sensors":"Sirna safartuu amanamaa to'annoo ofumaan hojjetuuf barbaachisu ijaara.",
  "Control Systems Modelling & PID":"Jijjiiramtoota safaraman irraa gara moodeela dynamic fi feedback controltti ce'a.",
  "PLC Conveyor Automation Design":"Pirojektii dizaayinii automation I/O, state, interlock fi test case qaba.",
  "Industrial Robotics & Kinematics":"Mathematical modelling, motion planning fi automation industirii walqabsiisa.",
  "CAD Engineering Drawings & GD&T":"Yaada dizaayinii gara galmee injinariingii to'atamee sakatta'amuu danda'utti jijjiira.",
  "Finite Element Analysis: Structural Simulation":"Boundary condition, qulqullina mesh fi verification irratti hubannoo simuleeshinii ijaara.",
  "Digital Twins & Model-Based Systems Engineering":"Moodeela injinariingii fi daataa hojii asset umurii isaa guutuu walqabsiisa.",
  "Reliability Engineering, FMEA & Root Cause Analysis":"Gosa kufaatii adda baasuu irraa gara dursa balaa fi hir'isuutti ce'a.",
  "Engineering Research Methodology & Experimental Design":"Gaaffii injinariingii qorachuu fi mirkaneessuuf mala ragaa irratti hundaa'e kenna.",
  "Mechanical Parts and Machine Elements":"Madda bu'uuraa qaamolee maashinii, dizaayinii sadarkaa olaanaa fi reliability waliin walqabatu.",
  "Electrical Machines Practice":"Gaaffilee shaakalaa fayyadamuun hubannoo maashinoota elektirikii mirkaneessi.",
  "Electrical Engineering Revision Practice":"Beekumsa elektirikii bu'uuraa xiinxala sadarkaa olaanaa dura jabeessi.",
  "Mechanical Engineering Revision Practice":"Hubannoo mechanics fi machine element dizaayinii sadarkaa olaanaa dura madaali.",
  "PLC Conveyor Project":"Madda pirojektii qabatamaa kan barnoota dizaayinii PLC bal'aa deeggaru.",
  "Engineering Mechanics: Dynamics & Vibration":"Xiinxala sirna dynamic fi vibration maashinootaaf barbaachisu guddisa.",
  "Advanced Electromechanical Research Areas & Capstone Engineering":"Damee qorannoo filadhu, gaaffii ragaa irratti hundaa'e qopheessi, pirojektii xumuraa karoorfadhu.",
  "Centrifugal Pump Performance Analysis Project":"Head, humna hydraulic, efficiency fi operating point daataa fakkeenyaa fayyadamuun xiinxali.",
  "Computational Fluid Dynamics for Electromechanical Systems":"Seerota conservation, boundary condition fi verification irratti hundaa'uun CFD qopheessi.",
  "Electromagnetic Field Simulation & Electric Machine Design":"Seerota dirree fi magnetic quantities dizaayinii maashinii elektirikii waliin walqabsiisi.",
  "Electromechanical System Modelling & Co-Simulation":"Damee elektirikii, makaanikaa fi ho'aa walitti dhufeenya qaban moodeeli.",
  "Embedded Systems and Microcontrollers":"Firmware amanamaa fi walqunnamtii sensara, actuator fi meeshaalee electromechanical dizaayini godhi.",
  "Engineering Design Methodology & Requirements":"Fedhii stakeholder gara ulaagaalee safaramuu fi qorannoon mirkanaa'aniitti jijjiiri.",
  "Engineering Design Optimisation & Sensitivity Analysis":"Filannoo dizaayinii kaayyoo, daangaa fi ragaa irratti hundaa'uun madaali.",
  "Engineering Innovation & Product Development":"Fedhii fayyadamaa irraa gara prototype qoramuu danda'uu fi technology transferitti ce'i.",
  "Industrial Asset Management & Lifecycle Engineering":"Murtii qabeenyaa bittaa irraa hanga hojii, suphaa fi haaromsuutti madaali.",
  "Industrial Communication Networks and Protocols":"Caasaalee networkii, protocols, diagnostics fi amanamummaa isaanii walbira qabi.",
  "Industrial Condition Monitoring & Predictive Maintenance":"Mala hordoffii haala meeshaa sababa kufaatii fi haala hojii waliin wal-simsiisi.",
  "Industrial Maintenance Engineering & Work Management":"Hojii suphaa ragaa fi dursa irratti hundaa'uun karoorfadhu, saganteessi fi cufi.",
  "Industrial Safety, Risk Assessment & Permit-to-Work":"Balaa adda baasi; to'annoo, isolation fi permit hojii sirnaan hojiirra oolchi.",
  "Manufacturing Processes & Workshop Engineering":"Adeemsa oomishaa fi sakatta'iinsa filadhu; ulaagaalee drawing fi quality guuti.",
  "Professional Engineering Practice, Ethics & Standards":"Nageenya uummataa, dandeettii, amanamummaa fi murtii ogummaa itti gaafatamummaa qabu hojiirra oolchi.",
  "Regenerative Braking and Energy Recovery":"Yeroo drive generator ta'u yaa'a anniisaa fi daangaa deebisanii fayyadamuu ibsi.",
  "Renewable Energy Systems and Grid Integration":"Solar, wind, inverter, storage fi daangaa grid walitti hidhuu xiinxali.",
  "Servo Drives and Precision Motion Control":"Servo architecture, feedback, motion profile fi precision performance walqabsiisi.",
  "Soft Starters for Three-Phase Induction Motors":"Voltage ramp, current limitation, torque fi protection reduced-voltage starting keessatti madaali.",
  "Thermal Engineering Simulation & Heat-Transfer Analysis":"Conduction, convection, radiation fi energy balance fayyadamuun moodeela ho'aa mirkaneessi."
 };
 const topicOm={
  "Electrical machines":"Maashinoota elektirikii","Power engineering":"Injinariingii humnaa","Motor control":"To'annoo mootaraa","Automation and control":"Automation fi to'annoo",
  "Engineering mathematics":"Herrega injinariingii","Engineering computing":"Shallaggii kompiitaraa","Measurement science":"Saayinsii safartuu","Mechanics and materials":"Makaaniksii fi meeshaalee",
  "Thermal engineering":"Injinariingii ho'aa","Electrical analysis":"Xiinxala elektirikii","Power systems":"Sirna humnaa","Motor drives":"Drive mootaraa","Machine design":"Dizaayinii maashinii",
  "Machine elements":"Qaamolee maashinii","Fluid systems":"Sirna dhangala'oo","Fluid power":"Humna dhangala'oo","Thermal systems":"Sirna ho'aa",
  "Instrumentation":"Meeshaalee safartuu","Control engineering":"Injinariingii to'annoo","Industrial automation":"Automation industirii","Robotics":"Roobootiksii",
  "Engineering design":"Dizaayinii injinariingii","Simulation":"Simuleeshinii","Digital engineering":"Injinariingii dijitaalaa","Reliability":"Amanamummaa","Research":"Qorannoo",
  "Electrical engineering":"Injinariingii elektirikii","Mechanical engineering":"Injinariingii makaanikaa","Dynamics and vibration":"Dynamics fi vibration",
  "Electromagnetic simulation":"Simuleeshinii elektroomaagneetii",
  "Embedded systems":"Embedded systems",
  "Product development":"Guddina oomishaa",
  "Asset management":"Bulchiinsa qabeenyaa",
  "Industrial communication":"Qunnamtii industirii",
  "Condition monitoring":"Hordoffii haala meeshaa",
  "Maintenance management":"Bulchiinsa suphaa",
  "Safety engineering":"Injinariingii nageenyaa",
  "Manufacturing":"Oomisha",
  "Professional practice":"Hojii ogummaa",
  "Energy recovery":"Deebisanii fayyadamuu anniisaa",
  "Renewable energy":"Anniisaa haaromfamuu",
  "Servo drives":"Servo drives",
  "Motor starting":"Jalqabsiisa mootaraa",
  "Thermal simulation":"Simuleeshinii ho'aa"
 };
 const pathOm={
  "Electrical Power & Energy":"Humna Elektirikii fi Anniisaa","Industrial Automation & Control":"Automation fi To'annoo Industirii",
  "Engineering Foundations":"Bu'uura Injinariingii","Mechanical Systems & Machine Design":"Sirnoota Makaanikaa fi Dizaayinii Maashinii",
  "Maintenance & Reliability":"Suphaa fi Amanamummaa","Electromechanical Design & Digital Engineering":"Dizaayinii Electromechanical fi Injinariingii Dijitaalaa",
  "Research & Professional Practice":"Qorannoo fi Hojii Ogummaa"
 };
 const kindOm={"Foundation tutorial":"Barnoota bu'uuraa","Advanced lesson":"Barnoota sadarkaa olaanaa","Practical project":"Pirojektii qabatamaa","Study resource":"Madda barnootaa","Revision practice":"Shaakala irra-deebii"};
 if(!lessonGrid||!filters||!search)return;
 let active="all",language=(function(){try{return localStorage.getItem("eme-language")==="om"?"om":"en";}catch(error){return "en";}})();
 const progressKey="eme-learning-progress-v1";
 let completed=new Set();
 try{const saved=JSON.parse(localStorage.getItem(progressKey)||"[]");if(Array.isArray(saved))completed=new Set(saved.filter(value=>typeof value==="string"));}catch(error){}
 const progressPanel=document.createElement("section");
 progressPanel.className="system-card";
 progressPanel.id="learningProgress";
 progressPanel.setAttribute("aria-label","Learning progress");
 progressPanel.style.margin="1rem 0";
 lessonGrid.parentNode.insertBefore(progressPanel,lessonGrid);
 function saveProgress(){try{localStorage.setItem(progressKey,JSON.stringify(Array.from(completed)));}catch(error){}}
 function renderProgress(){
  if(!registry)return;
  const validIds=new Set(registry.lessons.map(item=>item.id));
  completed=new Set(Array.from(completed).filter(id=>validIds.has(id)));
  const total=registry.lessons.length,done=completed.size,percent=total?Math.round(done/total*100):0,isOm=language==="om";
  progressPanel.innerHTML='<h3>'+(isOm?'Adeemsa barnootaa kee':'Your learning progress')+'</h3>'+
   '<p>'+(isOm?done+' / '+total+' barnoota xumurame ('+percent+'%)':done+' of '+total+' resources completed ('+percent+'%)')+'</p>'+
   '<progress max="'+total+'" value="'+done+'" aria-label="'+(isOm?'Barnoota xumurame':'Completed learning resources')+'" style="width:100%;height:1.1rem"></progress>'+
   '<p class="system-meta">'+(isOm?'Galmeen kun meeshaa kana irratti qofa kuufama; account ykn meeshaa biraatti hin wal-simsiisu.':'Progress is saved on this device only; it is not synced to an account or other devices.')+'</p>'+
   '<button class="system-filter" id="clearLearningProgress" type="button">'+(isOm?'Galmee xumurame haqi':'Reset progress')+'</button>';
 }

 function setLanguage(next){
  language=next;
  try{localStorage.setItem("eme-language",language);}catch(error){}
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
  filters.setAttribute("aria-label",language==="en"?"Filter lessons by curriculum level":"Barnoota sadarkaa sagantaatiin calali");
  if(count)count.textContent=language==="en"?count.dataset.enText:count.dataset.omText;
  if(empty)empty.textContent=language==="en"?"No matching lessons. Try another keyword or clear the level filter.":"Barnoonni walsimu hin argamne. Jecha biraa yaali ykn filannoo sadarkaa haqi.";
  render();
 }
 function showRegistryFallback(){
  const isOromo=language==="om";
  lessonGrid.innerHTML=isOromo
   ?'<article class="system-card" role="status"><h3>Tarreen barnootaa yeroo ammaa hin argamu</h3><p>Fuulonni sagantaa barnootaa fi kuusaan barnootaa ni jiru. Fuula kana booda haaromsiitii irra deebi’ii yaali.</p><p><a href="advanced-electromechanical-roadmap.html">Karaa barnootaa sadarkaa ol’aanaa bani →</a> · <a href="learning-library.html">Kuusaa barnootaa ilaali →</a></p></article>'
   :'<article class="system-card" role="status"><h3>Learning index temporarily unavailable</h3><p>The curriculum pages and learning library are still available. Refresh this page later to retry the searchable lesson index.</p><p><a href="advanced-electromechanical-roadmap.html">Open the advanced roadmap →</a> · <a href="learning-library.html">Browse the learning library →</a></p></article>';
  if(count)count.textContent=isOromo?"Tarreen barnootaa barbaadamu fe’amuu hin dandeenye.":"The searchable lesson index could not be loaded.";
  if(empty)empty.hidden=true;
 }
 function render(){
  if(!registry){return;}
  const q=search.value.trim().toLowerCase();
  const items=registry.lessons.filter(item=>(active==="all"||String(item.level)===active)&&(!q||[item.title,item.kind,item.topic,item.path,item.keywords,item.note,omTitles[item.title],omNotes[item.title],topicOm[item.topic],pathOm[item.path],...item.prerequisites].filter(Boolean).join(" ").toLowerCase().includes(q)));
  lessonGrid.innerHTML=items.map(item=>{
   const level=registry.levels.find(x=>x.id===item.level);
   const next=item.next.map(url=>'<a href="'+url+'">Next step ↗</a>').join("");
   const title=language==="om"?(omTitles[item.title]||item.title):item.title;
   const note=language==="om"?(omNotes[item.title]||item.note):item.note;
   const kind=language==="om"?(kindOm[item.kind]||item.kind):item.kind;
   const topic=language==="om"?(topicOm[item.topic]||item.topic):item.topic;
   const pathway=language==="om"?(pathOm[item.path]||item.path):item.path;
   const prerequisites=language==="om"?item.prerequisites.map(function(value){return omTitles[value]||value;}):item.prerequisites;
   const levelLabel=language==="om"?"Sadarkaa ":"Level ";
   const topicLabel=language==="om"?"Mata-duree:":"Topic:";
   const pathLabel=language==="om"?"Daandii:":"Pathway:";
   const prerequisiteLabel=language==="om"?"Beekumsa duraa:":"Prerequisites:";
   const contextLabel=language==="om"?"Haala sagantaa →":"Curriculum context →";
   const nextLabel=language==="om"?"Tarkaanfii itti aanu →":"Next step →";
   return '<article class="system-card"><span class="system-tag">'+kind+'</span> <span class="system-tag">'+levelLabel+item.level+'</span><h3><a href="'+item.url+'">'+title+'</a></h3><p>'+note+'</p><p class="system-meta"><strong>'+topicLabel+'</strong> '+topic+' · <strong>'+pathLabel+'</strong> '+pathway+'</p><p class="system-meta"><strong>'+prerequisiteLabel+'</strong> '+prerequisites.join("; ")+'</p><div class="system-links"><a href="'+level.url+'">'+contextLabel+'</a>'+next.replaceAll("Next step ↗",nextLabel)+'</div><p><button class="system-filter" type="button" data-progress-toggle="'+item.id+'" aria-pressed="'+String(completed.has(item.id))+'">'+(completed.has(item.id)?(language==="om"?"Xumurame ✓":"Completed ✓"):(language==="om"?"Xumurame godhi":"Mark complete"))+'</button></p></article>';
  }).join("");
  const shown=items.length+" of "+registry.lessons.length+" learning resources shown.";
  const shownOm="Maddaalee barnootaa "+items.length+" keessaa "+registry.lessons.length+" agarsiifamaa jiru.";
  if(count){count.dataset.enText=shown;count.dataset.omText=shownOm;count.textContent=language==="en"?shown:shownOm;}
  // Do not show an empty-result warning until a visitor has searched or filtered.
  if(empty)empty.hidden=!(q||active!=="all")||items.length!==0;
  renderProgress();
 }
 filters.addEventListener("click",event=>{
  const button=event.target.closest("button[data-level]");if(!button)return;
  active=button.dataset.level;
  filters.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(b===button)));
  render();
 });

 lessonGrid.addEventListener("click",event=>{
  const button=event.target.closest("button[data-progress-toggle]");
  if(!button)return;
  const id=button.dataset.progressToggle;
  if(completed.has(id))completed.delete(id);else completed.add(id);
  saveProgress();render();
 });
 progressPanel.addEventListener("click",event=>{
  if(event.target.closest("#clearLearningProgress")){completed.clear();saveProgress();render();}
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
 setLanguage(language);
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