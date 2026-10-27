/* Section 02 — home dashboard accessibility. Isolated from authentication and data. */
(() => {
  "use strict";
  const KEY = "moalem-section02-appearance-v2";
  const defaults = Object.freeze({scale:1, density:"comfortable", contrast:false, motion:true, showSummary:true});
  const allowedScale = [1,1.1,1.2,1.3];
  const read = () => {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || "{}");
      return {
        scale:allowedScale.includes(raw.scale)?raw.scale:1,
        density:["comfortable","compact"].includes(raw.density)?raw.density:"comfortable",
        contrast:raw.contrast===true,
        motion:raw.motion!==false,
        showSummary:raw.showSummary!==false
      };
    } catch (_) { return {...defaults}; }
  };
  let preferences=read();
  const save = () => {
    try {localStorage.setItem(KEY,JSON.stringify(preferences));return true;}
    catch (_) {return false;}
  };
  function apply() {
    document.documentElement.style.fontSize=(16*preferences.scale)+"px";
    document.body.classList.toggle("section02-compact",preferences.density==="compact");
    document.body.classList.toggle("section02-contrast",preferences.contrast);
    document.body.classList.toggle("section02-reduce-motion",!preferences.motion);
    document.body.classList.toggle("section02-hide-summary",!preferences.showSummary);
  }
  const makeSelect=(id,label,choices,value,change)=>{
    const wrap=document.createElement("div");wrap.className="field";
    const lbl=document.createElement("label");lbl.htmlFor=id;lbl.textContent=label;
    const select=document.createElement("select");select.id=id;
    for(const [v,t] of choices){const o=document.createElement("option");o.value=String(v);o.textContent=t;select.append(o);}
    select.value=String(value);
    select.addEventListener("change",()=>change(select.value));
    wrap.append(lbl,select);return wrap;
  };
  const makeCheck=(id,label,value,change)=>{
    const wrap=document.createElement("label");wrap.className="section02-check";
    const input=document.createElement("input");input.type="checkbox";input.id=id;input.checked=value;
    input.addEventListener("change",()=>change(input.checked));
    const span=document.createElement("span");span.textContent=label;wrap.append(input,span);return wrap;
  };
  function update(name,value){preferences[name]=value;apply();if(!save()){const status=document.getElementById("section02-save-status");if(status)status.textContent="تعذر حفظ التفضيلات على هذا الجهاز."}}
  function mount(){
    const main=document.getElementById("main-content");
    if(!main||!main.querySelector(".hero")||main.querySelector("#section02-appearance"))return;
    const details=document.createElement("details");details.id="section02-appearance";details.className="card no-print section02-appearance";
    const summary=document.createElement("summary");summary.textContent="🎨 تخصيص الصفحة الرئيسية وحجم الخط";
    const grid=document.createElement("div");grid.className="section02-options";
    grid.append(
      makeSelect("section02-font-size","حجم خط التطبيق",[[1,"عادي"],[1.1,"كبير"],[1.2,"أكبر"],[1.3,"كبير جداً"]],preferences.scale,v=>update("scale",Number(v))),
      makeSelect("section02-density","تباعد بطاقات الصفحة",[["comfortable","مريح"],["compact","مدمج"]],preferences.density,v=>update("density",v)),
      makeCheck("section02-contrast","تباين مرتفع للنصوص والحدود",preferences.contrast,v=>update("contrast",v)),
      makeCheck("section02-motion","السماح بالحركات والانتقالات",preferences.motion,v=>update("motion",v)),
      makeCheck("section02-summary","عرض موجز اليوم",preferences.showSummary,v=>update("showSummary",v))
    );
    const status=document.createElement("p");status.id="section02-save-status";status.className="hint";status.textContent="تُحفظ التفضيلات على هذا الجهاز فقط.";
    const reset=document.createElement("button");reset.type="button";reset.className="btn secondary";reset.textContent="إعادة ضبط مظهر الصفحة";
    reset.addEventListener("click",()=>{preferences={...defaults};apply();save();details.remove();mount();document.getElementById("section02-appearance").open=true;});
    details.append(summary,grid,status,reset);
    main.querySelector(".hero").after(details);
    const stats=main.querySelector(".dashboard-grid");
    if(stats)stats.classList.add("section02-dashboard-summary");
  }
  function init(){
    const css=document.createElement("style");
    css.textContent=`
      .section02-appearance{margin-block:12px}
      .section02-appearance>summary{cursor:pointer;font-weight:700;min-height:44px;display:flex;align-items:center}
      .section02-options{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;margin:14px 0}
      .section02-check{display:flex;align-items:center;gap:10px;min-height:44px}
      .section02-check input{width:20px;height:20px;flex-shrink:0}
      .section02-compact .feature-card,.section02-compact .stat-card{padding:10px!important}
      .section02-contrast .card,.section02-contrast .feature-card{border:2px solid currentColor}
      .section02-reduce-motion *, .section02-reduce-motion *::before,.section02-reduce-motion *::after{animation-duration:0.01ms!important;transition-duration:0.01ms!important}
      .section02-hide-summary .section02-dashboard-summary{display:none}
      @media print{#section02-appearance{display:none!important}}
    `;
    document.head.append(css);
    apply();
    const main=document.getElementById("main-content");if(!main)return;
    new MutationObserver(mount).observe(main,{childList:true});
    mount();
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});
  else init();
})();
