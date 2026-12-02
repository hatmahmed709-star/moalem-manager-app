"use strict";
/* سياسة الأرقام: العربية ٠١٢٣٤٥٦٧٨٩ افتراضياً، مع خيار الإنجليزية 0123456789. */
(function(){
  const AR="٠١٢٣٤٥٦٧٨٩", EN="0123456789";
  const studioRoutes=new Set(["assessmentStudio","educationalAidsStudio","posterStudio"]);
  function ensure(){state.settings ||= {}; if(!["arabic","english"].includes(state.settings.numeralSystem)) state.settings.numeralSystem="arabic";}
  function convert(value,mode){let s=String(value??""); if(mode==="arabic") return s.replace(/[0-9]/g,d=>AR[Number(d)]); return s.replace(/[٠-٩]/g,d=>String(AR.indexOf(d)));}
  function current(){ensure();return state.settings.numeralSystem;}
  window.formatAppNumerals=value=>convert(value,current());
  window.setAppNumeralSystem=mode=>{ensure();state.settings.numeralSystem=mode==="english"?"english":"arabic";persist();applyNumerals(document);toast(state.settings.numeralSystem==="arabic"?"تم اعتماد الأرقام العربية ٠١٢٣٤٥٦٧٨٩":"تم اعتماد الأرقام الإنجليزية 0123456789");};
  function eligibleText(node){const p=node.parentElement;if(!p)return false;if(p.closest("script,style,textarea,input,select,option,code,pre"))return false;return !!p.closest("#main-content,.modal-card");}
  function applyNumerals(root=document){ensure();if(!studioRoutes.has(window.currentRoute||currentRoute))return;const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);const nodes=[];while(walker.nextNode())if(eligibleText(walker.currentNode))nodes.push(walker.currentNode);for(const n of nodes)n.nodeValue=convert(n.nodeValue,current());}
  function addControl(){if(!studioRoutes.has(currentRoute))return;const host=document.querySelector("#main-content .toolbar")||document.querySelector("#main-content");if(!host||host.querySelector("[data-numeral-system]"))return;const wrap=document.createElement("label");wrap.className="numeral-system no-print";wrap.innerHTML=`<span>الأرقام:</span><select data-numeral-system><option value="arabic">العربية ٠١٢٣٤٥٦٧٨٩</option><option value="english">English 0123456789</option></select>`;const sel=wrap.querySelector("select");sel.value=current();sel.onchange=()=>window.setAppNumeralSystem(sel.value);host.appendChild(wrap);}
  const observer=new MutationObserver(()=>{if(observer.busy)return;observer.busy=true;try{addControl();applyNumerals(document);}finally{observer.busy=false;}});observer.observe(document.documentElement,{childList:true,subtree:true});
  document.addEventListener("DOMContentLoaded",()=>{ensure();addControl();applyNumerals(document);});
})();
