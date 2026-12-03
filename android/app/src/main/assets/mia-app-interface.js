(function(){
 if(!navigator.userAgent.includes("MiaAndroidApp/1")||window.__miaAndroidInterface)return;
 window.__miaAndroidInterface=true;document.body.classList.add("mia-app-interface");
 const avatarHost=document.getElementById("avatar");
 if(avatarHost&&!document.getElementById("mia-app-model")){
  const model=document.createElement("model-viewer");model.id="mia-app-model";model.alt="Avatar 3D de Mia";
  model.src="/mia-avatar-female.glb";model.setAttribute("camera-controls","");model.setAttribute("auto-rotate","");
  model.setAttribute("auto-rotate-delay","0");model.setAttribute("rotation-per-second","7deg");
  model.setAttribute("interaction-prompt","none");model.setAttribute("shadow-intensity","1");
  model.setAttribute("camera-orbit","0deg 75deg 2.8m");model.setAttribute("field-of-view","35deg");
  model.addEventListener("load",()=>{const old=document.getElementById("mia-3d-host");if(old)old.style.visibility="hidden";const status=document.getElementById("mia-3d-status");if(status)status.textContent="Mia est prête"});
  model.addEventListener("error",()=>{const status=document.getElementById("mia-3d-status");if(status)status.textContent="Chargement 3D indisponible"});
  avatarHost.appendChild(model);
  const loader=document.createElement("script");loader.type="module";loader.src="https://ajax.googleapis.com/ajax/libs/model-viewer/4.0.0/model-viewer.min.js";document.head.appendChild(loader);
 }
 const header=document.createElement("header");header.id="mia-app-header";
 header.innerHTML='<button class="round" id="mia-menu" aria-label="Menu">☰</button><div class="title">✧ MIA UNIVERSE<small>ESPACE PRIVÉ · ANDROID</small></div><button class="round" id="mia-settings" aria-label="Réglages">⚙</button>';
 document.body.appendChild(header);
 const nav=document.createElement("nav");nav.id="mia-app-nav";
 nav.innerHTML='<button data-open="dialogue">▢ &nbsp; Dialogue</button><button data-open="github">⌘ &nbsp; GitHub</button><button data-open="validation">⬡ &nbsp; Validation</button>';
 document.body.appendChild(nav);
 const sheet=document.createElement("div");sheet.id="mia-app-sheet";
 sheet.innerHTML='<div class="card"><h2 id="mia-sheet-title">Mia</h2><p id="mia-sheet-copy"></p><button id="mia-guide-open" hidden>Guide d’urgence hors ligne</button><button id="mia-sheet-close">Fermer</button></div>';
 document.body.appendChild(sheet);
 const guideButton=document.getElementById("mia-guide-open");
 guideButton.onclick=()=>{window.location.href="/mia-guide-survie.html"};
 const show=(title,copy,withGuide=false)=>{document.getElementById("mia-sheet-title").textContent=title;document.getElementById("mia-sheet-copy").textContent=copy;guideButton.hidden=!withGuide;sheet.classList.add("open")};
 sheet.onclick=e=>{if(e.target===sheet)sheet.classList.remove("open")};
 document.getElementById("mia-sheet-close").onclick=()=>sheet.classList.remove("open");
 nav.onclick=e=>{const b=e.target.closest("button");if(!b)return;const s=b.dataset.open;
 if(s==="dialogue"){document.getElementById("conversation")?.scrollIntoView({behavior:"smooth",block:"end"});return}
 if(s==="github")show("Projet Mia","Mia peut préparer une proposition de correction. Aucune modification du site ou de l’application ne part sans ton accord.");
 if(s==="validation")show("Validation","Chaque action devra afficher son résumé et attendre ta confirmation avant application.");
 };
 document.getElementById("mia-menu").onclick=()=>show("Menu Mia","Dialogue, projet GitHub, validation des actions et guide d’urgence hors ligne.",true);
 document.getElementById("mia-settings").onclick=()=>show("Réglages","Interface Mia Universe pour Android.");
 const form=document.getElementById("composer");
 const mic=document.getElementById("mic");
 if(form&&mic&&!document.getElementById("mia-app-mic")){const b=document.createElement("button");b.id="mia-app-mic";b.type="button";b.className="mia-app-mic";b.textContent="🎙";b.setAttribute("aria-label","Microphone");b.onclick=()=>mic.click();form.insertBefore(b,form.firstChild)}
})();