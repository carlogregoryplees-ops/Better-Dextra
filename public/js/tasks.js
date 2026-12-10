/* Dextra – Taken.
   Gewoon script (geen module): alles deelt één gemeenschappelijke ruimte, zie index.html. */
/* ---------- taken ---------- */
function dueLab(k){if(!k)return null;var n=Math.round((pd(k)-pd(todayK()))/864e5);return el("span",{cls:"due"+(n<=1?" hot":""),title:dn(k),text:n<0?L("te laat","overdue"):n===0?L("vandaag","today"):n===1?L("morgen","tomorrow"):n<7?L("over "+n+" d","in "+n+" d"):dn(k)})}
function taskRow(x,showKind){return el("div",{cls:"trow"+(x.done?" done":"")},[el("button",{cls:"ck"+(x.done?" on":""),title:L("Afvinken","Tick off"),onclick:function(e){e.stopPropagation();x.done=!x.done;save();render();if(x.done)toast("✓ "+x.title,function(){x.done=false;save();render()})}}),el("span",{cls:"tt",text:x.title}),showKind?el("span",{cls:"kd",text:t(x.kind==="school"?"school":"priv")}):null,x.done?null:dueLab(x.due)])}
function wTasks(){var w=$("#wTasks");w.textContent="";var open=S.tasks.filter(function(x){return!x.done});
 w.appendChild(el("div",{cls:"wlab"},[ic("task"),el("span",{text:t("Taken")}),el("span",{cls:"n",text:open.length+L(" open"," open")})]));
 w.appendChild(el("div",{cls:"expand"},[ic("grow")]));
 var g=el("div",{cls:"tk"});
 [["school",t("school")],["private",t("priv")]].forEach(function(k){var col=el("div",{},[el("h4",{text:k[1]})]),l=open.filter(function(x){return x.kind===k[0]}).sort(function(a,b){return(a.due||"9").localeCompare(b.due||"9")});l.slice(0,4).forEach(function(x){col.appendChild(taskRow(x))});if(!l.length)col.appendChild(el("div",{cls:"empty-s",text:L("Niets open 🎉","Nothing open 🎉")}));if(l.length>4)col.appendChild(el("div",{cls:"empty-s",text:"+"+(l.length-4)+L(" meer"," more")}));g.appendChild(col)});
 w.appendChild(g);w.onclick=function(){openFull("tasks",w)};$("#tAll").onclick=function(){openFull("tasks",w)}}
var TF="all";
FV.tasks=function(fin){fin.appendChild(fbar(t("Taken")));var w=fbody(fin,"narrow");
 var ti=el("input",{type:"text",placeholder:t("task")+"…"}),kd=el("select",{},[el("option",{value:"school",text:t("school")}),el("option",{value:"private",text:t("priv")})]),du=el("input",{type:"date",title:t("due")});
 function addT(){if(!ti.value.trim()){ti.focus();return}S.tasks.push({title:ti.value.trim(),kind:kd.value,done:false,due:du.value||""});save();toast(L("Taak toegevoegd","Task added"));refreshFull(true);render();var ni=$("#fin .addrow input");if(ni)ni.focus()}
 ti.addEventListener("keydown",function(e){if(e.key==="Enter")addT()});
 w.appendChild(el("div",{cls:"addrow"},[ti,kd,du,el("button",{cls:"btn",text:t("add"),onclick:addT})]));
 w.appendChild(toggle([["all",L("Alles","All")],["school",t("school")],["private",t("priv")]],TF,function(v){TF=v;refreshFull(true)}));
 var l=S.tasks.filter(function(x){return TF==="all"||x.kind===TF}),open=l.filter(function(x){return!x.done}),dn0=l.filter(function(x){return x.done});
 open.sort(function(a,b){return(a.due||"9").localeCompare(b.due||"9")});
 w.appendChild(el("h3",{cls:"h3s",text:L("Open","Open")+" ("+open.length+")"}));
 if(!open.length)w.appendChild(el("p",{cls:"sub",text:L("Alles gedaan 🎉","All done 🎉")}));
 function delBtn(x){return el("button",{cls:"x1",title:L("Verwijder","Delete"),text:"✕",onclick:function(e){e.stopPropagation();var ix=S.tasks.indexOf(x);S.tasks.splice(ix,1);save();render();toast(L("Taak verwijderd","Task deleted"),function(){S.tasks.splice(ix,0,x);save();render()})}})}
 open.forEach(function(x){var r=taskRow(x,TF==="all");r.appendChild(delBtn(x));w.appendChild(r)});
 if(dn0.length){w.appendChild(el("h3",{cls:"h3s",style:"color:var(--mute)",text:L("Afgewerkt","Done")+" ("+dn0.length+")"}));dn0.forEach(function(x){var r=taskRow(x,TF==="all");r.appendChild(delBtn(x));w.appendChild(r)})}}

