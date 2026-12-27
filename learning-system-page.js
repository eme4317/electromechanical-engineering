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
 function readAssessmentHistory(){
  try{
   const saved=JSON.parse(localStorage.getItem("eme-assessment-history-v1")||"[]");
   if(!Array.isArray(saved))return [];
   return saved.filter(function(item){
    const date=item&&typeof item.date==="string"?new Date(item.date):null;
    return item&&date&&!Number.isNaN(date.getTime())&&Number.isFinite(item.score)&&Number.isFinite(item.total)&&item.total>0&&item.score>=0&&item.score<=item.total&&Number.isFinite(item.percent)&&item.percent===Math.round(item.score/item.total*100)&&typeof item.topic==="string"&&typeof item.difficulty==="string";
   }).slice(0,10);
  }catch(error){return [];}
 }
 function renderAssessmentSummary(isOm){
  const section=document.createElement("section");
  section.className="assessment-summary";
  section.setAttribute("aria-labelledby","assessmentSummaryTitle");
  const heading=document.createElement("h4");
  heading.id="assessmentSummaryTitle";
  heading.textContent=isOm?"Yaaliiwwan madaallii dhiheenyaa":"Recent assessment attempts";
  section.appendChild(heading);
  const attempts=readAssessmentHistory();
  const overview=document.createElement("p");
  overview.setAttribute("aria-live","polite");
  let list=null;
  if(!attempts.length){
   overview.textContent=isOm?"Yaaliin madaallii hin jiru. Shaakala madaallii jalqabi.":"No assessment attempts yet. Start a practice assessment.";
  }else{
   const best=Math.max.apply(null,attempts.map(function(item){return item.percent;}));
   overview.textContent=isOm?"Yaaliiwwan dhiheenyaa "+attempts.length+" · qabxii gaarii "+best+"%":attempts.length+" recent attempts · best score "+best+"%";
   list=document.createElement("ul");
   const topicOmLabels={Electrical:"Elektirikii",Mechanical:"Makaanikaa",Automation:"Automation",Maintenance:"Suphaa"};
   const difficultyOmLabels={Foundation:"Bu'uura",Intermediate:"Giddugaleessa",Advanced:"Ol'aanaa"};
   attempts.slice(0,3).forEach(function(item){
    const li=document.createElement("li");
    const date=new Date(item.date);
    const dateLabel=date.toLocaleDateString();
    const topic=isOm?(topicOmLabels[item.topic]||item.topic):item.topic;
    const difficulty=isOm?(difficultyOmLabels[item.difficulty]||item.difficulty):item.difficulty;
    li.textContent=dateLabel+" — "+item.score+"/"+item.total+" ("+item.percent+"%) · "+topic+" · "+difficulty;
    list.appendChild(li);
   });
  }
  section.appendChild(overview);
  if(list)section.appendChild(list);
  const link=document.createElement("a");
  link.href="advanced-engineering-assessment.html";
  link.textContent=isOm?"Madaallii sadarkaa olaanaa bani →":"Open advanced assessments →";
  section.appendChild(link);
  const privacy=document.createElement("p");
  privacy.className="system-meta";
  privacy.textContent=isOm?"Cuunfaan kun meeshaa kana irratti qofa kuufama; deebiiwwan gaaffii hin kuufaman.":"This summary uses attempt metadata saved on this device only; question answers are not stored.";
  section.appendChild(privacy);
  progressPanel.appendChild(section);
 }

 function renderGuidedPathways(isOm){
  const section=document.createElement("section");
  section.className="guided-pathways";
  section.setAttribute("aria-labelledby","guidedPathwaysTitle");
  const heading=document.createElement("h4");
  heading.id="guidedPathwaysTitle";
  heading.textContent=isOm?"Daandiiwwan barnootaa saddeettan":"Your eight guided learning pathways";
  section.appendChild(heading);
  const intro=document.createElement("p");
  intro.className="system-meta";
  intro.textContent=isOm
   ?"Sadarkaa tokko filadhu, barnoota hin xumuramne itti aanu hordofi. Kun yaada barnootaa kenna; daangaa ykn hayyama hin uumu."
   :"Choose a curriculum level, then continue with its next uncompleted resource. These are recommendations, not locked prerequisites.";
  section.appendChild(intro);
  const grid=document.createElement("div");
  grid.className="guided-pathway-grid";
  const levelTitlesOm={
   1:"Bu'uura Saayinsii Injinariingii fi Herregaa",
   2:"Injinariingii Elektirikii Sadarkaa Ol'aanaa",
   3:"Injinariingii Makaanikaa Sadarkaa Ol'aanaa",
   4:"Elektirooniksii, Safartuu fi To'annoo",
   5:"Automation Warshaa, Roobootiksii fi Embedded Systems",
   6:"Dizaayinii Elektromekaanikaa fi Simuleeshinii",
   7:"Hojii Warshaa, Suphaa fi Amanamummaa",
   8:"Qorannoo, Kalaqa fi Hojii Ogummaa"
  };
  const levelFocusOm={
   1:"Herrega, fiiziksii, meeshaalee, thermodynamics, dhangala'oo fi shallaggii kompiitaraa.",
   2:"Sarkiyuutii, maashinoota, tiraansfoormaroota, sirna humnaa, drive fi eegumsa.",
   3:"Makaaniksii, qaamolee maashinii, sirnoota ho'aa-dhangala'oo fi oomisha.",
   4:"Elektirooniksii, sensaroota, safartuu, moodeelii fi to'annoo deebii.",
   5:"PLC, HMI, networkii, roobootiksii, embedded control fi walitti makuu.",
   6:"CAD, FEA, thermal/CFD, co-simulation, fooyyessa dizaayinii fi digital twins.",
   7:"Tarsiimoo suphaa, hordoffii haala meeshaa, FMEA, nageenyaa fi umurii qabeenyaa.",
   8:"Mala qorannoo, kalaqa, ragaa teeknikaa, naamusa fi hojii ogummaa."
  };
  const prerequisiteOm={
   "Engineering foundations":"Bu'uura injinariingii",
   "AC circuits and phasors":"Sarkiyuutii AC fi phasors",
   "Motor fundamentals":"Bu'uura mootaraa",
   "Basic electrical quantities":"Safartuuwwan elektirikii bu'uuraa",
   "Electrical safety":"Nageenya elektirikii",
   "Control fundamentals":"Bu'uura to'annoo",
   "Algebra and trigonometry":"Algebra fi trigonometry",
   "Calculus and basic programming":"Calculus fi programming bu'uuraa",
   "Mathematics and physics":"Herrega fi fiiziksii",
   "Fluid mechanics":"Makaaniksii dhangala'oo",
   "Fluid mechanics and pressure":"Makaaniksii dhangala'oo fi dhiibbaa",
   "Thermodynamics and heat transfer":"Thermodynamics fi daddarbinsa ho'aa",
   "Mechanics and materials":"Makaaniksii fi meeshaalee",
   "Measurement science and basic electronics":"Saayinsii safartuu fi elektirooniksii bu'uuraa"
  };
  registry.levels.forEach(function(level){
   const items=registry.lessons.filter(function(item){return item.level===level.id;});
   const done=items.filter(function(item){return completed.has(item.id);}).length;
   const total=items.length;
   const next=items.find(function(item){return !completed.has(item.id);});
   const article=document.createElement("article");
   article.className="guided-pathway-card";
   article.dataset.guidedLevel=String(level.id);
   const title=document.createElement("h5");
   title.textContent=(isOm?"Sadarkaa ":"Level ")+level.id+" · "+(isOm?(levelTitlesOm[level.id]||level.title):level.title);
   article.appendChild(title);
   const summary=document.createElement("p");
   summary.className="system-meta";
   summary.textContent=isOm?done+" / "+total+" madda xumurame":done+" of "+total+" resources completed";
   article.appendChild(summary);
   const progress=document.createElement("progress");
   progress.max=Math.max(total,1);
   progress.value=done;
   progress.setAttribute("aria-label",isOm?"Adeemsa sadarkaa "+level.id:"Level "+level.id+" completion");
   article.appendChild(progress);
   const focus=document.createElement("p");
   focus.textContent=isOm?(levelFocusOm[level.id]||level.focus||""):(level.focus||"");
   article.appendChild(focus);
   if(next){
    const nextLabel=document.createElement("p");
    nextLabel.className="system-meta";
    nextLabel.textContent=isOm?"Barnoota itti aanu:":"Suggested next lesson:";
    article.appendChild(nextLabel);
    const link=document.createElement("a");
    link.href=next.url;
    link.textContent=isOm?(omTitles[next.title]||next.title):next.title;
    article.appendChild(link);
    if(next.prerequisites&&next.prerequisites.length){
     const prerequisites=document.createElement("p");
     prerequisites.className="system-meta";
     prerequisites.textContent=(isOm?"Beekumsa duraa: ":"Prerequisites: ")+(isOm?next.prerequisites.map(function(value){return prerequisiteOm[value]||value;}):next.prerequisites).join("; ");
     article.appendChild(prerequisites);
    }
   }else{
    const complete=document.createElement("p");
    complete.className="system-pathway-complete";
    complete.textContent=isOm?"Maddoonni sadarkaa kanaa hundi xumuramaniiru.":"All listed resources in this level are complete.";
    article.appendChild(complete);
   }
   const levelLink=document.createElement("a");
   levelLink.href=level.url;
   levelLink.textContent=isOm?"Bal'ina sadarkaa ilaali →":"Explore level curriculum →";
   article.appendChild(levelLink);
   grid.appendChild(article);
  });
  section.appendChild(grid);
  const privacy=document.createElement("p");
  privacy.className="system-meta";
  privacy.textContent=isOm
   ?"Adeemsi kun browser kana irratti qofa kuufama; meeshaa biraatti hin wal-simsiisu."
   :"Pathway progress is stored in this browser only and is not synced across devices.";
  section.appendChild(privacy);
  progressPanel.appendChild(section);
 }
 function renderProgress(){
  if(!registry)return;
  const validIds=new Set(registry.lessons.map(item=>item.id));
  completed=new Set(Array.from(completed).filter(id=>validIds.has(id)));
  const total=registry.lessons.length,done=completed.size,percent=total?Math.round(done/total*100):0,isOm=language==="om";
  progressPanel.setAttribute("aria-label",isOm?"Adeemsa barnootaa":"Learning progress");
  progressPanel.innerHTML='<h3>'+(isOm?'Adeemsa barnootaa kee':'Your learning progress')+'</h3>'+
   '<p>'+(isOm?done+' / '+total+' barnoota xumurame ('+percent+'%)':done+' of '+total+' resources completed ('+percent+'%)')+'</p>'+
   '<progress max="'+total+'" value="'+done+'" aria-label="'+(isOm?'Barnoota xumurame':'Completed learning resources')+'" style="width:100%;height:1.1rem"></progress>'+
   '<p class="system-meta">'+(isOm?'Galmeen kun meeshaa kana irratti qofa kuufama; account ykn meeshaa biraatti hin wal-simsiisu.':'Progress is saved on this device only; it is not synced to an account or other devices.')+'</p>'+
   '<button class="system-filter" id="clearLearningProgress" type="button">'+(isOm?'Galmee xumurame haqi':'Reset progress')+'</button>';
  renderAssessmentSummary(isOm);
  renderGuidedPathways(isOm);
 }


 const checkpointQuestions=[{"en":"A 24 V supply is connected to a 6 Ω resistor. What current flows?","om":"Madda humnaa 24 V resistor 6 Ω waliin yoo walqabate, current meeqa darba?","options":[{"en":"2 A","om":"2 A"},{"en":"4 A","om":"4 A"},{"en":"6 A","om":"6 A"},{"en":"144 A","om":"144 A"}],"correct":1,"explanationEn":"Ohm's law: I = V/R = 24/6 = 4 A.","explanationOm":"Seerri Ohm: I = V/R = 24/6 = 4 A."},{"en":"A balanced three-phase load uses 400 V line voltage, 10 A line current and power factor 0.8. What is its approximate active power?","om":"Fe'umsi faazii sadii madaalawaan voltage line 400 V, current line 10 A fi power factor 0.8 qaba. Humni hojii isaa tilmaamaan meeqa?","options":[{"en":"3.20 kW","om":"3.20 kW"},{"en":"5.54 kW","om":"5.54 kW"},{"en":"6.93 kW","om":"6.93 kW"},{"en":"8.00 kW","om":"8.00 kW"}],"correct":1,"explanationEn":"P = √3 × VL × IL × pf = √3 × 400 × 10 × 0.8 ≈ 5.54 kW.","explanationOm":"P = √3 × VL × IL × pf = √3 × 400 × 10 × 0.8 ≈ 5.54 kW."},{"en":"A shaft transmits 2 kW at 1,500 rpm. What is the approximate torque?","om":"Shaft tokko humna 2 kW saffisa 1,500 rpm irratti dabarsa. Torque tilmaamaan meeqa?","options":[{"en":"6.37 N·m","om":"6.37 N·m"},{"en":"12.7 N·m","om":"12.7 N·m"},{"en":"19.1 N·m","om":"19.1 N·m"},{"en":"31.8 N·m","om":"31.8 N·m"}],"correct":1,"explanationEn":"T = 9550P/n = 9550 × 2/1500 ≈ 12.73 N·m, with P in kW and n in rpm.","explanationOm":"T = 9550P/n = 9550 × 2/1500 ≈ 12.73 N·m; P kW, n rpm dha."},{"en":"A 4–20 mA transmitter represents 0–100 bar. What pressure does 12 mA represent?","om":"Transmitter 4–20 mA range 0–100 bar agarsiisa. 12 mA dhiibbaa meeqa agarsiisa?","options":[{"en":"25 bar","om":"25 bar"},{"en":"40 bar","om":"40 bar"},{"en":"50 bar","om":"50 bar"},{"en":"75 bar","om":"75 bar"}],"correct":2,"explanationEn":"The signal is halfway: (12−4)/(20−4) = 0.5, so pressure = 50 bar.","explanationOm":"Mallattoon walakkaa range irra jira: (12−4)/(20−4) = 0.5; kanaaf dhiibbaan 50 bar dha."},{"en":"A machine guard is open. What should a correctly designed safety interlock do?","om":"Eegduun maashinii banamee jira. Interlock nageenyaa sirnaan dizaayinii godhame maal gochuu qaba?","options":[{"en":"Keep the motor running and show a warning","om":"Mootara hojii irra tursiisuu fi akeekkachiisa agarsiisuu"},{"en":"Prevent hazardous motion until the guard is closed and the required reset is completed","om":"Hanga eegduun cufamee reset barbaachisu raawwatamutti sochii balaa qabu dhorkuu"},{"en":"Ignore the guard input","om":"Input eegduu tuffachuu"},{"en":"Only record the event for later review","om":"Taatee qofa galmeessuu"}],"correct":1,"explanationEn":"The safety function must move or keep the system in its defined safe state; a warning alone is not an interlock.","explanationOm":"Hojii nageenyaa sirna gara haala nageenya qabuutti geessuu qaba; akeekkachiisni qofti interlock miti."},{"en":"How should an engineer check whether a finite-element result is mesh-independent enough for a design decision?","om":"Bu'aan finite-element mesh irratti hirkannaa gahaa hin qabne ta'uu isaa injinariin akkamitti mirkaneessa?","options":[{"en":"Use only the coarsest mesh","om":"Mesh baay'ee coarse qofa fayyadamuu"},{"en":"Refine the mesh, compare key results and also verify boundary conditions and material data","om":"Mesh fooyyessuu, bu'aawwan ijoo walbira qabuu, boundary conditions fi daataa meeshaalee mirkaneessuu"},{"en":"Accept the first solver result without review","om":"Bu'aa solver isa jalqabaa sakatta'iinsa malee fudhachuu"},{"en":"Change material properties until the result looks acceptable","om":"Amala meeshaa hanga bu'aan bareedutti jijjiiruu"}],"correct":1,"explanationEn":"A convergence study compares results across refined meshes; model assumptions, loads, restraints and material properties still require validation.","explanationOm":"Qorannoon convergence bu'aawwan mesh fooyya'an walbira qaba; assumptions, fe'umsa, restraints fi amala meeshaa illee mirkaneessuu barbaachisa."},{"en":"Which expression is commonly used for steady-state availability?","om":"Foormulaan steady-state availability yeroo baay'ee fayyadamu kam?","options":[{"en":"MTTR / MTBF","om":"MTTR / MTBF"},{"en":"MTBF / (MTBF + MTTR)","om":"MTBF / (MTBF + MTTR)"},{"en":"MTBF × MTTR","om":"MTBF × MTTR"},{"en":"MTBF + MTTR","om":"MTBF + MTTR"}],"correct":1,"explanationEn":"Availability = MTBF/(MTBF + MTTR), assuming the usual repairable-system model.","explanationOm":"Availability = MTBF/(MTBF + MTTR); kun moodeela sirna suphamuu danda'u isa idilee irratti hundaa'a."},{"en":"What should a reproducible engineering experiment report include?","om":"Gabaasni yaalii injinariingii irra deebi'amee hojjetamuu danda'u maal of keessaa qabaachuu qaba?","options":[{"en":"Only the final answer","om":"Deebii xumuraa qofa"},{"en":"Only photographs of the apparatus","om":"Suuraalee meeshaa qofa"},{"en":"Method, equipment and calibration, raw data, uncertainty and data processing","om":"Mala, meeshaa fi calibration, daataa jalqabaa, uncertainty fi adeemsa daataa"},{"en":"A conclusion without supporting measurements","om":"Xumura safartuu deeggaru malee"}],"correct":2,"explanationEn":"Traceable methods, calibrated equipment, raw data, uncertainty and transparent processing let others check and repeat the work.","explanationOm":"Malli galmaa'e, meeshaan calibration qabu, daataan jalqabaa, uncertainty fi adeemsi ifa ta'e namoota biroo hojii irra deebi'anii mirkaneessuuf gargaara."}];
 const checkpointPanel=document.createElement("section");
 checkpointPanel.className="system-card";checkpointPanel.id="learningCheckpoint";
 checkpointPanel.setAttribute("aria-label","Engineering self-assessment");
 checkpointPanel.style.margin="1.5rem 0";lessonGrid.parentNode.appendChild(checkpointPanel);
 let checkpointAnswers={},checkpointGraded=false;
 function gradeCheckpoint(){
  const isOm=language==="om",result=checkpointPanel.querySelector("#learningCheckpointResult");if(!result)return;
  if(checkpointQuestions.some((q,i)=>checkpointAnswers[i]===undefined)){result.textContent=isOm?"Gaaffilee saddeettan hunda deebisi; sana booda madaali.":"Answer all eight questions before grading.";return;}
  const score=checkpointQuestions.reduce((sum,q,i)=>sum+(Number(checkpointAnswers[i])===q.correct?1:0),0);
  const reviews=checkpointQuestions.map((q,i)=>{
   const correct=q.options[q.correct][isOm?"om":"en"],explanation=q[isOm?"explanationOm":"explanationEn"],right=Number(checkpointAnswers[i])===q.correct;
   return "<li><strong>"+(isOm?"Gaaffii ":"Question ")+(i+1)+": </strong>"+(right?(isOm?"Sirrii. ":"Correct. "):(isOm?"Deebiin sirrii: ":"Correct answer: ")+correct+". ")+explanation+"</li>";
  }).join("");
  result.innerHTML="<p><strong>"+(isOm?"Bu'aa: ":"Score: ")+score+" / "+checkpointQuestions.length+" ("+Math.round(score/checkpointQuestions.length*100)+"%)</strong></p><ol>"+reviews+"</ol>";
 }
 function renderCheckpoint(){
  const isOm=language==="om",key=isOm?"om":"en";
  const questionHtml=checkpointQuestions.map((q,i)=>{
   const options=q.options.map((option,j)=>'<label style="display:block;margin:.45rem 0"><input type="radio" name="checkpoint-'+i+'" value="'+j+'" '+(checkpointAnswers[i]===String(j)?"checked":"")+'> <span>'+option[key]+'</span></label>').join("");
   return '<fieldset style="border:1px solid #d7e2eb;border-radius:10px;padding:12px 14px;margin:12px 0"><legend><strong>'+(i+1)+'. '+q[key]+'</strong></legend>'+options+'</fieldset>';
  }).join("");
  checkpointPanel.innerHTML='<h3>'+(isOm?'Madaallii ofii: bu’uura injinariingii':'Self-assessment: engineering foundations')+'</h3>'+
   '<p>'+(isOm?'Gaaffilee kun yaad-rimeewwan bu’uuraa dameewwan sagantaa saddeettan irraa qoratu. Shaakala bilisaa dha; ragaa gahumsaa ykn certification miti.':'This free diagnostic checks core concepts across the eight curriculum levels. It is practice, not a qualification or certification exam.')+'</p>'+
   questionHtml+'<div style="display:flex;gap:10px;flex-wrap:wrap"><button class="system-filter" id="gradeLearningCheckpoint" type="button">'+(isOm?'Deebii madaali':'Grade answers')+'</button><button class="system-filter" id="resetLearningCheckpoint" type="button">'+(isOm?'Irra deebi’i':'Reset quiz')+'</button></div>'+
   '<div id="learningCheckpointResult" role="status" aria-live="polite" style="margin-top:12px"></div>';
  if(checkpointGraded)gradeCheckpoint();
 }
 checkpointPanel.addEventListener("change",event=>{
  const input=event.target.closest('input[type="radio"][name^="checkpoint-"]');if(!input)return;
  const index=Number(input.name.slice("checkpoint-".length));checkpointAnswers[index]=input.value;checkpointGraded=false;
  const result=checkpointPanel.querySelector("#learningCheckpointResult");if(result)result.textContent="";
 });
 checkpointPanel.addEventListener("click",event=>{
  if(event.target.closest("#gradeLearningCheckpoint")){checkpointGraded=true;gradeCheckpoint();}
  if(event.target.closest("#resetLearningCheckpoint")){checkpointAnswers={};checkpointGraded=false;renderCheckpoint();}
 });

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
  render();renderCheckpoint();
 }
 function showRegistryFallback(){
  const isOromo=language==="om";
  lessonGrid.innerHTML=isOromo
   ?'<article class="system-card" role="status"><h3>Tarreen barnootaa yeroo ammaa hin argamu</h3><p>Fuulonni sagantaa barnootaa fi kuusaan barnootaa ni jiru. Fuula kana booda haaromsiitii irra deebi’ii yaali.</p><p><a href="advanced-electromechanical-roadmap.html">Karaa barnootaa sadarkaa ol’aanaa bani →</a> · <a href="learning-library.html">Kuusaa barnootaa ilaali →</a></p></article>'
   :'<article class="system-card" role="status"><h3>Learning index temporarily unavailable</h3><p>The curriculum pages and learning library are still available. Refresh this page later to retry the searchable lesson index.</p><p><a href="advanced-electromechanical-roadmap.html">Open the advanced roadmap →</a> · <a href="learning-library.html">Browse the learning library →</a></p></article>';
  if(count)count.textContent=isOromo?"Tarreen barnootaa barbaadamu fe’amuu hin dandeenye.":"The searchable lesson index could not be loaded.";
  if(empty)empty.hidden=true;
 }
 function safeLessonHref(value){
  if(typeof value!=="string"||value.length>240||value.startsWith("/")||value.includes("\\\\")||value.split("/").includes(".."))return null;
  return /^[a-z0-9][a-z0-9._/-]*\\.(?:html|pdf)(?:#[a-z0-9_-]+)?$/i.test(value)?value:null;
 }
 function createLessonLink(label,value){
  const link=document.createElement("a");
  link.textContent=String(label==null?"":label);
  const href=safeLessonHref(value);
  if(href){link.setAttribute("href",href);}
  else{link.setAttribute("aria-disabled","true");link.setAttribute("tabindex","-1");}
  return link;
 }
 function appendMetaLine(card,label,value,pathLabel,pathway){
  const line=document.createElement("p");
  line.className="system-meta";
  const strong=document.createElement("strong");strong.textContent=label;
  line.append(strong,document.createTextNode(" "+String(value==null?"":value)+" · "));
  const second=document.createElement("strong");second.textContent=pathLabel;
  line.append(second,document.createTextNode(" "+String(pathway==null?"":pathway)));
  card.appendChild(line);
 }
 function render(){
  if(!registry||!Array.isArray(registry.lessons)||!Array.isArray(registry.levels))return;
  const q=search.value.trim().toLowerCase();
  const items=registry.lessons.filter(item=>{
   if(!item||typeof item!=="object")return false;
   const prerequisites=Array.isArray(item.prerequisites)?item.prerequisites:[];
   const searchable=[item.title,item.kind,item.topic,item.path,item.keywords,item.note,omTitles[item.title],omNotes[item.title],topicOm[item.topic],pathOm[item.path],...prerequisites].filter(value=>typeof value==="string").join(" ").toLowerCase();
   return(active==="all"||String(item.level)===active)&&(!q||searchable.includes(q));
  });
  lessonGrid.replaceChildren();
  items.forEach(item=>{
   const level=registry.levels.find(entry=>entry&&entry.id===item.level);
   const card=document.createElement("article");card.className="system-card";
   const kind=document.createElement("span");kind.className="system-tag";
   kind.textContent=language==="om"?(omTitles[item.kind]||kindOm[item.kind]||item.kind||""):(item.kind||"");
   const levelTag=document.createElement("span");levelTag.className="system-tag";
   levelTag.textContent=(language==="om"?"Sadarkaa ":"Level ")+String(item.level==null?"":item.level);
   card.append(kind,document.createTextNode(" "),levelTag);
   const heading=document.createElement("h3");
   const title=language==="om"?(omTitles[item.title]||item.title):(item.title||"");
   heading.appendChild(createLessonLink(title,item.url));card.appendChild(heading);
   const note=document.createElement("p");
   note.textContent=language==="om"?(omNotes[item.title]||item.note||""):(item.note||"");
   card.appendChild(note);
   const topic=language==="om"?(topicOm[item.topic]||item.topic):(item.topic||"");
   const pathway=language==="om"?(pathOm[item.path]||item.path):(item.path||"");
   appendMetaLine(card,language==="om"?"Mata-duree:":"Topic:",topic,language==="om"?"Daandii:":"Pathway:",pathway);
   const prereqLine=document.createElement("p");prereqLine.className="system-meta";
   const prereqLabel=document.createElement("strong");prereqLabel.textContent=language==="om"?"Beekumsa duraa:":"Prerequisites:";
   const prereqs=Array.isArray(item.prerequisites)?item.prerequisites:[];
   const translated=language==="om"?prereqs.map(value=>omTitles[value]||value):prereqs;
   prereqLine.append(prereqLabel,document.createTextNode(" "+translated.filter(value=>typeof value==="string").join("; ")));
   card.appendChild(prereqLine);
   const links=document.createElement("div");links.className="system-links";
   links.appendChild(createLessonLink(language==="om"?"Haala sagantaa →":"Curriculum context →",level&&level.url));
   const nextItems=Array.isArray(item.next)?item.next:[];
   nextItems.forEach(url=>links.appendChild(createLessonLink(language==="om"?"Tarkaanfii itti aanu →":"Next step ↗",url)));
   card.appendChild(links);
   const actionLine=document.createElement("p");
   const toggle=document.createElement("button");toggle.type="button";toggle.className="system-filter";
   toggle.dataset.progressToggle=String(item.id==null?"":item.id);
   toggle.setAttribute("aria-pressed",String(completed.has(item.id)));
   toggle.textContent=completed.has(item.id)?(language==="om"?"Xumurame ✓":"Completed ✓"):(language==="om"?"Xumurame godhi":"Mark complete");
   actionLine.appendChild(toggle);card.appendChild(actionLine);
   lessonGrid.appendChild(card);
  });
  const shown=items.length+" of "+registry.lessons.length+" learning resources shown.";
  const shownOm="Maddaalee barnootaa "+items.length+" keessaa "+registry.lessons.length+" agarsiifamaa jiru.";
  if(count){count.dataset.enText=shown;count.dataset.omText=shownOm;count.textContent=language==="en"?shown:shownOm;}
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
 window.addEventListener("storage",event=>{
  if(event.key==="eme-assessment-history-v1"||event.key===null)renderProgress();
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