(function(){
"use strict";
var KEY = "hvac_study_v1";
var main = document.getElementById("main");
var QBY = {}; QUESTIONS.forEach(function(q){ QBY[q.id] = q; });

function load(){
  var s = {};
  try { s = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch(e){ s = {}; }
  s.studied = s.studied || {};
  s.mastered = s.mastered || {};
  s.missed = s.missed || {};
  s.dark = !!s.dark;
  s.lastStep = s.lastStep || 1;
  return s;
}
var state = load();
function save(){ try { localStorage.setItem(KEY, JSON.stringify(state)); } catch(e){} }

function esc(t){ return String(t).replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
function shuffle(a){ a = a.slice(); for (var i=a.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)); var t=a[i]; a[i]=a[j]; a[j]=t; } return a; }
function count(o){ return Object.keys(o).filter(function(k){ return o[k]; }).length; }

// ---------- Knowledge bar ----------
function updateBar(){
  var steps = STEPS.filter(function(s){ return state.studied[s.n]; }).length;
  var mast = QUESTIONS.filter(function(q){ return state.mastered[q.id]; }).length;
  var total = STEPS.length + QUESTIONS.length;
  var pct = Math.round((steps + mast) / total * 100);
  document.getElementById("ktext").textContent = "Knowledge: " + pct + "%";
  document.getElementById("ksub").innerHTML = steps + "/" + STEPS.length + " steps &middot; " + mast + "/" + QUESTIONS.length + " questions mastered";
  document.getElementById("kfill").style.width = pct + "%";
  var b = document.getElementById("kbar"); b.setAttribute("aria-valuenow", pct);
}
function applyTheme(){
  document.documentElement.classList.toggle("dark", state.dark);
  var m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute("content", state.dark ? "#1f2228" : "#ffffff");
}

// ---------- Routing ----------
var view = {tab:"toc", step:1, settings:false};
function setTabs(){
  document.querySelectorAll(".tab").forEach(function(t){ t.classList.toggle("active", !view.settings && t.dataset.tab === view.tab); });
}
function go(hash){ if (location.hash === hash) render(); else location.hash = hash; }
function top(){ window.scrollTo(0,0); }

function parse(){
  var h = (location.hash || "#toc").slice(1);
  var p = h.split("/");
  view.settings = false; quiz = null;
  if (p[0] === "study"){ view.tab = "study"; view.step = clampStep(p[1] || state.lastStep); state.lastStep = view.step; save(); }
  else if (p[0] === "tests"){ view.tab = "tests"; }
  else if (p[0] === "test" && p[1]){ view.tab = "tests"; startTest(p[1], p[2]); }
  else if (p[0] === "settings"){ view.settings = true; }
  else { view.tab = "toc"; }
}
function clampStep(n){ n = parseInt(n,10); if (!(n>=1 && n<=STEPS.length)) n = 1; return n; }
function render(){ parse(); setTabs(); if (view.settings) renderSettings(); else if (quiz) renderQuiz(); else if (view.tab === "study") renderLesson(view.step); else if (view.tab === "tests") renderTests(); else renderToc(); }

// ---------- TOC ----------
function stepStats(n){
  var qs = QUESTIONS.filter(function(q){ return q.step === n; });
  var m = qs.filter(function(q){ return state.mastered[q.id]; }).length;
  return {m:m, t:qs.length};
}
function renderToc(){
  var h = '<h1>Table of Contents</h1><p class="muted">Step by step, from knowing nothing to your first day on the job. Tap any step to open it.</p><ol class="toc">';
  STEPS.forEach(function(s){
    var st = stepStats(s.n), done = !!state.studied[s.n];
    h += '<li><button class="tocbtn" type="button" data-step="'+s.n+'"><span class="num'+(done?" done":"")+'">'+(done?"&#10003;":s.n)+'</span><span class="tinfo"><span class="ttitle">Step '+s.n+': '+esc(s.title)+'</span><span class="tmeta">'+(done?"Studied":"Not studied yet")+' &middot; '+st.m+'/'+st.t+' questions mastered</span></span></button></li>';
  });
  h += '</ol>';
  main.innerHTML = h;
  main.querySelectorAll(".tocbtn").forEach(function(b){ b.onclick = function(){ go("#study/"+b.dataset.step); top(); }; });
}

// ---------- Lesson ----------
function renderLesson(n){
  var s = STEPS[n-1], st = stepStats(n), done = !!state.studied[n];
  var h = '<p class="muted small">Step '+n+' of '+STEPS.length+'</p><h1>Step '+n+': '+esc(s.title)+'</h1>';
  h += '<div class="card"><ul>' + s.bullets.map(function(b){ return "<li>"+b+"</li>"; }).join("") + '</ul></div>';
  h += '<div class="plain"><b>In Plain English:</b> '+esc(s.plain)+'</div>';
  h += '<h2>Key Terms</h2><dl class="terms card">' + s.terms.map(function(t){ return "<dt>"+esc(t[0])+"</dt><dd>"+esc(t[1])+"</dd>"; }).join("") + '</dl>';
  h += '<p class="muted small">Step quiz: '+st.m+'/'+st.t+' questions mastered</p>';
  h += '<button class="btn'+(done?" done":" primary")+'" id="markBtn" type="button">'+(done?"&#10003; Studied (tap to undo)":"Mark Step Studied")+'</button>';
  h += '<button class="btn" id="quizBtn" type="button">Take Step Quiz ('+st.t+' questions)</button>';
  h += '<div class="row"><button class="btn" id="prevBtn" type="button"'+(n===1?" disabled":"")+'>&larr; Previous Step</button><button class="btn" id="nextBtn" type="button"'+(n===STEPS.length?" disabled":"")+'>Next Step &rarr;</button></div>';
  h += '<button class="btn" id="tocBtn" type="button">Back to Table of Contents</button>';
  main.innerHTML = h;
  document.getElementById("markBtn").onclick = function(){ if (state.studied[n]) delete state.studied[n]; else state.studied[n] = true; save(); updateBar(); renderLesson(n); };
  document.getElementById("quizBtn").onclick = function(){ go("#test/step/"+n); top(); };
  document.getElementById("prevBtn").onclick = function(){ go("#study/"+(n-1)); top(); };
  document.getElementById("nextBtn").onclick = function(){ go("#study/"+(n+1)); top(); };
  document.getElementById("tocBtn").onclick = function(){ go("#toc"); top(); };
}

// ---------- Tests list ----------
var TESTS = [
  {id:"core", name:"EPA 608 Core Test", desc:"All Core questions: ozone, laws, refrigerant types, recovery, cylinders, leak repair, safety."},
  {id:"type1", name:"EPA 608 Type I Test", desc:"Small appliances: 5 lbs or less, 80%/90% recovery, active vs passive recovery."},
  {id:"type2", name:"EPA 608 Type II Test", desc:"High-pressure systems: R-22, R-410A, A2Ls, evacuation levels, vacuum and leak tests, charging."},
  {id:"type3", name:"EPA 608 Type III Test", desc:"Low-pressure chillers: R-123, purge units, 10 psig, 25 mm Hg, freeze-up."},
  {id:"universal", name:"Full EPA 608 Universal Practice Exam", desc:"40 random questions from Core + Type I + II + III. Passing score: 70%."},
  {id:"job", name:"First-Day Job Readiness Test", desc:"25 random practical questions on basics, electrical, airflow, tools, safety, and day one."},
  {id:"missed", name:"Review Missed Questions", desc:"Practice only the questions you got wrong until you get them right."}
];
function testPool(id, arg){
  var byStep = function(n){ return QUESTIONS.filter(function(q){ return q.step === n; }); };
  if (id === "step") return {title:"Step "+arg+" Quiz: "+STEPS[arg-1].short, qs: byStep(arg), back:"#study/"+arg};
  if (id === "core") return {title:"EPA 608 Core Test", qs: byStep(6)};
  if (id === "type1") return {title:"EPA 608 Type I Test", qs: byStep(7)};
  if (id === "type2") return {title:"EPA 608 Type II Test", qs: byStep(8)};
  if (id === "type3") return {title:"EPA 608 Type III Test", qs: byStep(9)};
  if (id === "universal") { var p = QUESTIONS.filter(function(q){ return q.step>=6 && q.step<=9; }); return {title:"Full EPA 608 Universal Practice Exam", qs: shuffle(p).slice(0,40), pass:70}; }
  if (id === "job") { var j = QUESTIONS.filter(function(q){ return (q.step>=1 && q.step<=5) || q.step===10; }); return {title:"First-Day Job Readiness Test", qs: shuffle(j).slice(0,25), pass:70}; }
  if (id === "missed") return {title:"Review Missed Questions", qs: QUESTIONS.filter(function(q){ return state.missed[q.id]; })};
  return null;
}
function renderTests(){
  var missedN = QUESTIONS.filter(function(q){ return state.missed[q.id]; }).length;
  var h = '<h1>Tests</h1><p class="muted">Pick a test. If you get a question wrong, you will see a plain-English explanation right away.</p>';
  h += '<h2>Step Quizzes</h2>';
  STEPS.forEach(function(s){ var st = stepStats(s.n); h += '<button class="testbtn" type="button" data-test="step/'+s.n+'"><span class="ttitle">Step '+s.n+' Quiz: '+esc(s.short)+'</span><span class="tmeta">'+st.t+' questions &middot; '+st.m+'/'+st.t+' mastered</span></button>'; });
  h += '<h2>EPA 608 &amp; Job Tests</h2>';
  TESTS.forEach(function(t){
    var meta = "";
    if (t.id === "missed") meta = missedN + (missedN===1?" question":" questions") + " to review";
    else { var pool = testPool(t.id).qs; meta = pool.length + " questions"; }
    h += '<button class="testbtn" type="button" data-test="'+t.id+'"><span class="ttitle">'+esc(t.name)+'</span><span class="tmeta">'+esc(t.desc)+'</span><span class="tmeta">'+meta+'</span></button>';
  });
  main.innerHTML = h;
  main.querySelectorAll(".testbtn").forEach(function(b){ b.onclick = function(){ go("#test/"+b.dataset.test); top(); }; });
}

// ---------- Quiz ----------
var quiz = null;
function startTest(id, arg){
  var t = testPool(id, clampStep(arg));
  if (!t) { view.tab = "tests"; return; }
  if (id !== "step") arg = null; else arg = clampStep(arg);
  var order = (id === "universal" || id === "job") ? t.qs : shuffle(t.qs);
  quiz = {id:id, arg:arg, title:t.title, pass:t.pass, back:t.back || "#tests", qs:order, i:0, correct:0, answered:false, wrong:[], done:false};
}
function renderQuiz(){
  if (!quiz.qs.length){
    main.innerHTML = '<h1>'+esc(quiz.title)+'</h1><div class="card"><p>'+(quiz.id==="missed" ? "No missed questions right now. Nice work!" : "No questions available.")+'</p></div><button class="btn" id="backBtn" type="button">Back to Tests</button>';
    document.getElementById("backBtn").onclick = function(){ go("#tests"); top(); };
    return;
  }
  if (quiz.done) return renderResult();
  var q = quiz.qs[quiz.i];
  if (!quiz.order) quiz.order = shuffle(q.c.map(function(_,i){ return i; }));
  var h = '<p class="muted small">'+esc(quiz.title)+'</p>';
  h += '<p class="qprog">Question '+(quiz.i+1)+' of '+quiz.qs.length+'</p>';
  h += '<div class="qtext">'+esc(q.q)+'</div><div id="choices">';
  var L = ["A","B","C","D"];
  quiz.order.forEach(function(ci, k){ h += '<button class="choice" type="button" data-c="'+ci+'"><span class="letter">'+L[k]+'</span><span>'+esc(q.c[ci])+'</span></button>'; });
  h += '</div><div id="fb"></div>';
  h += '<button class="btn" id="quitBtn" type="button">Exit Test</button>';
  main.innerHTML = h;
  main.querySelectorAll(".choice").forEach(function(b){ b.onclick = function(){ answer(parseInt(b.dataset.c,10)); }; });
  document.getElementById("quitBtn").onclick = function(){ go(quiz.back); top(); };
}
function answer(ci){
  if (quiz.answered) return;
  quiz.answered = true;
  var q = quiz.qs[quiz.i];
  var ok = ci === q.a;
  main.querySelectorAll(".choice").forEach(function(b){
    b.disabled = true;
    var c = parseInt(b.dataset.c,10);
    if (c === q.a) b.classList.add("correct");
    else if (c === ci) b.classList.add("wrong");
  });
  if (ok){ quiz.correct++; state.mastered[q.id] = true; delete state.missed[q.id]; }
  else { quiz.wrong.push(q); state.missed[q.id] = true; delete state.mastered[q.id]; }
  save(); updateBar();
  var last = quiz.i === quiz.qs.length - 1;
  var fb = document.getElementById("fb");
  fb.innerHTML = '<div class="explain '+(ok?"ok":"no")+'"><strong>'+(ok?"Correct! ":"Not quite. ")+'What this means:</strong>'+esc(q.e)+'</div>'+
    '<button class="btn primary" id="nextQ" type="button">'+(last?"See Results":"Next Question")+' &rarr;</button>';
  document.getElementById("nextQ").onclick = function(){
    if (last){ quiz.done = true; }
    else { quiz.i++; quiz.answered = false; quiz.order = null; }
    renderQuiz(); top();
  };
  fb.scrollIntoView({behavior:"smooth", block:"nearest"});
}
function renderResult(){
  var n = quiz.qs.length, pct = Math.round(quiz.correct / n * 100);
  var h = '<p class="muted small">'+esc(quiz.title)+'</p><h1>Results</h1>';
  h += '<div class="result">'+quiz.correct+' / '+n+' ('+pct+'%)</div>';
  if (quiz.pass){
    var p = pct >= quiz.pass;
    h += '<p class="'+(p?"pass":"fail")+'"><b>'+(p?"Passed":"Not passed yet")+'</b> &middot; Passing score: '+quiz.pass+'%'+(quiz.id==="universal"?" (the real EPA 608 exam also requires 70% on each section)":"")+'</p>';
  }
  if (quiz.wrong.length){
    h += '<h2>Review What You Missed</h2>';
    quiz.wrong.forEach(function(q){ h += '<div class="review"><b>'+esc(q.q)+'</b><p>Correct answer: '+esc(q.c[q.a])+'</p><div class="plain"><b>What this means:</b> '+esc(q.e)+'</div></div>'; });
  } else h += '<p>Perfect! You got every question right.</p>';
  h += '<button class="btn primary" id="againBtn" type="button">Retake This Test</button>';
  if (quiz.id === "step") h += '<button class="btn" id="lessonBtn" type="button">Back to Step '+quiz.arg+' Lesson</button>';
  h += '<button class="btn" id="testsBtn" type="button">Back to Tests</button>';
  main.innerHTML = h;
  var id = quiz.id, arg = quiz.arg;
  document.getElementById("againBtn").onclick = function(){ startTest(id, arg); renderQuiz(); top(); };
  var lb = document.getElementById("lessonBtn"); if (lb) lb.onclick = function(){ go("#study/"+arg); top(); };
  document.getElementById("testsBtn").onclick = function(){ go("#tests"); top(); };
}

// ---------- Settings ----------
function renderSettings(){
  var h = '<h1>Settings</h1>';
  h += '<div class="card"><b>Appearance</b><button class="btn" id="darkBtn" type="button">'+(state.dark?"Switch to Light Mode":"Switch to Dark Mode")+'</button><p class="muted small">Dark mode is easier on the eyes when studying at night.</p></div>';
  h += '<div class="card"><b>Progress</b><p class="muted small">Your progress is saved only on this device.</p><div id="resetArea"><button class="btn danger" id="resetBtn" type="button">Reset Progress</button></div></div>';
  h += '<button class="btn" id="backBtn" type="button">Back</button>';
  main.innerHTML = h;
  document.getElementById("darkBtn").onclick = function(){ state.dark = !state.dark; save(); applyTheme(); renderSettings(); };
  document.getElementById("resetBtn").onclick = function(){
    document.getElementById("resetArea").innerHTML = '<p>Reset all studied steps and question progress? This cannot be undone.</p><div class="row"><button class="btn danger" id="yesReset" type="button">Yes, Reset</button><button class="btn" id="noReset" type="button">Cancel</button></div>';
    document.getElementById("yesReset").onclick = function(){ state.studied = {}; state.mastered = {}; state.missed = {}; save(); updateBar(); renderSettings(); };
    document.getElementById("noReset").onclick = function(){ renderSettings(); };
  };
  document.getElementById("backBtn").onclick = function(){ history.length > 1 ? history.back() : go("#toc"); };
}

document.querySelectorAll(".tab").forEach(function(t){ t.onclick = function(){ go("#"+t.dataset.tab); top(); }; });
document.getElementById("settingsBtn").onclick = function(){ go("#settings"); top(); };
window.addEventListener("hashchange", render);
applyTheme(); updateBar(); render();
})();
