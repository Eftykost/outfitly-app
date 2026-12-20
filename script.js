/* Outfitly keeps its complete wardrobe and planning data in this browser. */
const CATEGORIES = ["Tops", "Bottoms", "Dresses", "Jackets", "Shoes", "Accessories"];
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const STORAGE_KEY = "outfitly-data-v1";
const COLOR_HEX = {Black:"#282725",White:"#f4f1eb",Cream:"#e9ddc9",Beige:"#c8ad8e",Brown:"#755a48",Blue:"#728da7",Navy:"#343d56",Pink:"#d69a9e",Red:"#bc625b",Green:"#788e75",Yellow:"#d9bd68",Gray:"#999995",Purple:"#93819e",Orange:"#d18b5f"};

const sampleItems = [
  {id:"s-top",name:"Linen button-down",category:"Tops",color:"White",description:"An airy, relaxed linen shirt.",favorite:true,createdAt:Date.now()-84000000,wears:4,kind:"shirt",tone:"#e9e4d9"},
  {id:"s-knit",name:"Weekend knit",category:"Tops",color:"Pink",description:"Soft blush knit for cooler mornings.",favorite:false,createdAt:Date.now()-172800000,wears:2,kind:"sweater",tone:"#ead2cc"},
  {id:"s-jeans",name:"The straight jean",category:"Bottoms",color:"Blue",description:"Your go-everywhere vintage denim.",favorite:true,createdAt:Date.now()-259200000,wears:5,kind:"pants",tone:"#dce3e6"},
  {id:"s-trouser",name:"Tailored trousers",category:"Bottoms",color:"Beige",description:"A little polish, a lot of comfort.",favorite:false,createdAt:Date.now()-345600000,wears:3,kind:"pants",tone:"#e7dfd2"},
  {id:"s-dress",name:"Sunday midi dress",category:"Dresses",color:"Green",description:"Easy movement in a muted botanical green.",favorite:true,createdAt:Date.now()-432000000,wears:1,kind:"dress",tone:"#dce4d8"},
  {id:"s-blazer",name:"The soft blazer",category:"Jackets",color:"Brown",description:"A relaxed layer that makes everything feel finished.",favorite:false,createdAt:Date.now()-518400000,wears:3,kind:"jacket",tone:"#e2d4c8"},
  {id:"s-sneakers",name:"Everyday sneakers",category:"Shoes",color:"White",description:"A clean classic for all-day wandering.",favorite:false,createdAt:Date.now()-604800000,wears:6,kind:"shoes",tone:"#ece9e2"},
  {id:"s-bag",name:"Little city bag",category:"Accessories",color:"Brown",description:"Just enough room for the essentials.",favorite:true,createdAt:Date.now()-691200000,wears:4,kind:"bag",tone:"#e7d6c7"},
  {id:"s-loafers",name:"Sunday loafers",category:"Shoes",color:"Black",description:"A polished pair with a soft step.",favorite:false,createdAt:Date.now()-777600000,wears:2,kind:"shoes",tone:"#e7e4df"}
];
const sampleOutfits = [
  {id:"s-outfit1",name:"Coffee & a little sunshine",occasion:"Casual",description:"An easy favorite for slow weekends.",itemIds:["s-knit","s-jeans","s-sneakers","s-bag"],favorite:true,createdAt:Date.now()-86400000},
  {id:"s-outfit2",name:"A day well dressed",occasion:"Work",description:"A soft tailored look for wherever the day takes you.",itemIds:["s-top","s-trouser","s-blazer","s-loafers"],favorite:false,createdAt:Date.now()-172800000},
  {id:"s-outfit3",name:"Dinner, just because",occasion:"Party",description:"A little color for a lovely evening.",itemIds:["s-dress","s-blazer","s-loafers"],favorite:true,createdAt:Date.now()-259200000}
];
let state = loadState();
let activeView = "dashboard";
let wardrobeFavoritesOnly = false;
let outfitFavoritesOnly = false;
let generatedIds = [];
let currentOccasion = "Casual";
let pendingPhoto = "";
let toastTimer;

function freshState() {
  return {items:structuredClone(sampleItems),outfits:structuredClone(sampleOutfits),plans:{},wearLog:{}};
}
function loadState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return freshState();
    const parsed = JSON.parse(saved);
    return {items:Array.isArray(parsed.items)?parsed.items:[],outfits:Array.isArray(parsed.outfits)?parsed.outfits:[],plans:parsed.plans||{},wearLog:parsed.wearLog||{}};
  } catch (error) {
    console.error("Could not load Outfitly data:",error);
    return freshState();
  }
}
function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY,JSON.stringify(state));
    return true;
  } catch (error) {
    console.error("Could not save Outfitly data:",error);
    showToast("Your browser storage is full. Try removing a large photo first.",true);
    return false;
  }
}
function uid(prefix="item") { return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,7)}`; }
function escapeHTML(value="") { return String(value).replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char])); }
function itemById(id) { return state.items.find(item=>item.id===id); }
function outfitById(id) { return state.outfits.find(outfit=>outfit.id===id); }
function showToast(message,error=false) {
  const region=document.getElementById("toast-region");
  const toast=document.createElement("div");
  toast.className=`toast${error?" error":""}`;
  toast.textContent=message;
  region.append(toast);
  setTimeout(()=>toast.remove(),3300);
}
function artMarkup(item, extraClass="") {
  if (!item) return `<div class="item-art ${extraClass}" style="--item-bg:#f0e7e1"><svg viewBox="0 0 140 160" aria-hidden="true"><rect width="140" height="160" fill="#f1ebe4"/><text x="70" y="88" text-anchor="middle" fill="#b9a79a" font-size="35">✳</text></svg></div>`;
  const bg=item.tone||"#eee7df", fill=COLOR_HEX[item.color]||"#b5a99c";
  if (item.photo) return `<div class="item-art ${extraClass}" style="--item-bg:${bg}"><img src="${item.photo}" alt="${escapeHTML(item.name)}"></div>`;
  let shape="";
  switch(item.kind||({Tops:"shirt",Bottoms:"pants",Dresses:"dress",Jackets:"jacket",Shoes:"shoes",Accessories:"bag"}[item.category]||"shirt")) {
    case "pants": shape=`<path d="M43 32h54l-5 50-7 58H64l-1-52-6 52H38l6-65z" fill="${fill}"/><path d="M46 39h47" stroke="#fff" stroke-opacity=".35" stroke-width="2"/>`; break;
    case "dress": shape=`<path d="M55 27h30l8 24 24 76H23l24-76z" fill="${fill}"/><path d="M57 29l13 17 13-17" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="2"/><path d="M35 105h70" stroke="#fff" stroke-opacity=".35"/>`; break;
    case "jacket": shape=`<path d="M50 29l20 8 20-8 20 17-11 34-10-7 3 62H48l3-62-10 7-11-34z" fill="${fill}"/><path d="M70 38v96M58 31l12 20 12-20" stroke="#fff" stroke-opacity=".48" stroke-width="2"/>`; break;
    case "shoes": shape=`<path d="M27 92q17-4 29-34l19 8q5 19 24 27 16 6 20 24 2 10-10 12H31q-17 0-17-12 0-14 13-25z" fill="${fill}"/><path d="M24 111h92M67 68l-8 14m18-11-8 13" stroke="#fff" stroke-opacity=".55" stroke-width="2"/>`; break;
    case "bag": shape=`<rect x="34" y="58" width="72" height="68" rx="8" fill="${fill}"/><path d="M51 61V48q0-24 19-24t19 24v13" fill="none" stroke="${fill}" stroke-width="8"/><path d="M36 77h68" stroke="#fff" stroke-opacity=".4" stroke-width="2"/>`; break;
    default: shape=`<path d="M49 28l21 8 21-8 31 18-14 29-14-8 5 64H41l5-64-14 8-14-29z" fill="${fill}"/><path d="M49 29l21 26 21-26M70 55v76" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2"/>`;
  }
  return `<div class="item-art ${extraClass}" style="--item-bg:${bg}"><svg viewBox="0 0 140 160" role="img" aria-label="${escapeHTML(item.name)}"><rect width="140" height="160" fill="${bg}"/><ellipse cx="70" cy="145" rx="38" ry="5" fill="#483a3020"/>${shape}</svg></div>`;
}
function navigate(view) {
  const target=document.getElementById(`view-${view}`);
  if (!target) return;
  activeView=view;
  document.querySelectorAll(".view").forEach(section=>section.classList.toggle("active",section===target));
  document.querySelectorAll(".nav-link").forEach(link=>link.classList.toggle("active",link.dataset.view===view));
  const labels={dashboard:"Overview",wardrobe:"My wardrobe",generator:"Outfit generator",outfits:"My outfits",planner:"Weekly planner",statistics:"Statistics"};
  document.getElementById("current-page").textContent=labels[view]||"Overview";
  closeMenu();
  window.scrollTo({top:0,behavior:"smooth"});
}
function closeMenu() {
  document.getElementById("sidebar").classList.remove("open");
  document.getElementById("sidebar-scrim").classList.remove("active");
  document.getElementById("menu-toggle").setAttribute("aria-expanded","false");
}
function getWeekDates() {
  const now=new Date(), day=(now.getDay()+6)%7, monday=new Date(now);
  monday.setDate(now.getDate()-day); monday.setHours(0,0,0,0);
  return DAYS.map((_,index)=>{const date=new Date(monday);date.setDate(monday.getDate()+index);return date;});
}
function renderDashboard() {
  document.getElementById("dash-items").textContent=state.items.length;
  document.getElementById("dash-outfits").textContent=state.outfits.length;
  document.getElementById("dash-favorites").textContent=state.items.filter(item=>item.favorite).length+state.outfits.filter(outfit=>outfit.favorite).length;
  document.getElementById("dash-plans").textContent=Object.values(state.plans).filter(Boolean).length;
  document.getElementById("nav-item-count").textContent=state.items.length;
  const recent=[...state.items].sort((a,b)=>(b.createdAt||0)-(a.createdAt||0)).slice(0,4);
  document.getElementById("recent-items").innerHTML=recent.length?recent.map(item=>`<div class="recent-item">${artMarkup(item)}<div class="recent-item-name">${escapeHTML(item.name)}</div><div class="recent-item-cat">${escapeHTML(item.category)}</div></div>`).join(""):`<p class="empty-inline">Your next favorite piece belongs here.</p>`;
  const outfits=[...state.outfits].sort((a,b)=>(b.createdAt||0)-(a.createdAt||0)).slice(0,3);
  document.getElementById("recent-outfits").innerHTML=outfits.length?outfits.map(outfit=>`<div class="recent-outfit" data-open-outfit="${escapeHTML(outfit.id)}"><div class="outfit-thumbs">${outfit.itemIds.slice(0,2).map(id=>artMarkup(itemById(id))).join("")}</div><div><strong>${escapeHTML(outfit.name)}</strong><small>${escapeHTML(outfit.occasion||"Personal look")} · ${outfit.itemIds.length} pieces</small></div><span class="outfit-arrow">↗</span></div>`).join(""):`<p class="empty-inline">Create a look and it will show up here.</p>`;
  const dates=getWeekDates();
  document.getElementById("mini-week").innerHTML=dates.map((date,index)=>`<div class="mini-day ${state.plans[dateKey(date)]?"planned":""}"><span>${DAYS[index].slice(0,3)}</span><strong>${date.getDate()}</strong>${state.plans[dateKey(date)]?"<i></i>":""}</div>`).join("");
}
function renderWardrobe() {
  const query=document.getElementById("wardrobe-search").value.trim().toLowerCase();
  const category=document.getElementById("category-filter").value;
  const filtered=state.items.filter(item=>(category==="all"||item.category===category)&&(!wardrobeFavoritesOnly||item.favorite)&&(!query||`${item.name} ${item.category} ${item.color} ${item.description||""}`.toLowerCase().includes(query)));
  document.getElementById("wardrobe-count").textContent=`${filtered.length} ${filtered.length===1?"piece":"pieces"}`;
  document.getElementById("wardrobe-grid").innerHTML=filtered.length?filtered.map(item=>`<article class="wardrobe-card" data-card-item="${escapeHTML(item.id)}">${artMarkup(item)}<button class="item-heart ${item.favorite?"is-favorite":""}" data-favorite-item="${escapeHTML(item.id)}" aria-label="${item.favorite?"Remove from":"Add to"} favorites">${item.favorite?"♥":"♡"}</button><div class="card-actions"><button data-edit-item="${escapeHTML(item.id)}" aria-label="Edit ${escapeHTML(item.name)}">✎</button><button data-delete-item="${escapeHTML(item.id)}" aria-label="Delete ${escapeHTML(item.name)}">×</button></div><div class="card-detail"><strong>${escapeHTML(item.name)}</strong><p>${escapeHTML(item.category)} · ${escapeHTML(item.color)}</p></div></article>`).join(""):`<div class="empty-inline">${state.items.length?"No pieces match these filters. Try a different search.":"Your wardrobe is ready for its first piece. Add something you love."}</div>`;
}
function renderOutfits() {
  const outfits=[...state.outfits].sort((a,b)=>(b.createdAt||0)-(a.createdAt||0)).filter(outfit=>!outfitFavoritesOnly||outfit.favorite);
  document.getElementById("outfit-count").textContent=`${outfits.length} ${outfits.length===1?"look":"looks"}`;
  document.getElementById("outfits-grid").innerHTML=outfits.length?outfits.map(outfit=>`<article class="outfit-card" data-card-outfit="${escapeHTML(outfit.id)}"><div class="outfit-collage">${outfit.itemIds.slice(0,3).map(id=>artMarkup(itemById(id))).join("")}<button class="outfit-heart ${outfit.favorite?"is-favorite":""}" data-favorite-outfit="${escapeHTML(outfit.id)}" aria-label="${outfit.favorite?"Remove from":"Add to"} favorites">${outfit.favorite?"♥":"♡"}</button></div><div class="outfit-info"><div class="outfit-info-top"><strong>${escapeHTML(outfit.name)}</strong><span class="outfit-occasion">${escapeHTML(outfit.occasion||"Personal")}</span></div><p>${escapeHTML(outfit.description||"A look made for you.")}</p><div class="outfit-card-actions"><button class="small-action" data-view-outfit="${escapeHTML(outfit.id)}">View look</button><button class="small-action" data-edit-outfit="${escapeHTML(outfit.id)}">Edit</button><button class="small-action" data-delete-outfit="${escapeHTML(outfit.id)}">Delete</button></div></div></article>`).join(""):`<div class="empty-inline">${state.outfits.length?"No favorite looks yet. Tap the heart on an outfit to save it here.":"Your next great outfit starts with a little inspiration."}</div>`;
}
function dateKey(date) { return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`; }
function renderPlanner() {
  const dates=getWeekDates();
  const start=dates[0],end=dates[6],opts={month:"short",day:"numeric"};
  document.getElementById("week-range").textContent=`${start.toLocaleDateString(undefined,opts)} — ${end.toLocaleDateString(undefined,opts)}`;
  const todayKey=dateKey(new Date());
  document.getElementById("planner-grid").innerHTML=dates.map((date,index)=>{
    const key=dateKey(date),outfit=outfitById(state.plans[key]);
    return `<article class="planner-day ${key===todayKey?"is-today":""}"><div class="planner-day-head"><span>${DAYS[index].slice(0,3)}</span><strong>${date.getDate()}</strong></div><div class="plan-slot">${outfit?`${artMarkup(itemById(outfit.itemIds[0]))}<strong>${escapeHTML(outfit.name)}</strong><small>${escapeHTML(outfit.occasion||"Personal look")}</small>`:`<div class="empty-plan">＋</div>`}</div><select data-plan-day="${key}" aria-label="Choose outfit for ${DAYS[index]}"><option value="">${state.outfits.length?"Choose a look":"No saved looks"}</option>${state.outfits.map(entry=>`<option value="${escapeHTML(entry.id)}" ${outfit?.id===entry.id?"selected":""}>${escapeHTML(entry.name)}</option>`).join("")}</select>${outfit?`<div class="plan-actions"><button data-worn="${key}">✓ Wore it</button><button data-remove-plan="${key}" aria-label="Remove planned outfit">×</button></div>`:""}</article>`;
  }).join("");
}
function renderStatistics() {
  document.getElementById("stat-total-items").textContent=state.items.length;
  document.getElementById("stat-total-outfits").textContent=state.outfits.length;
  const maxCategory=Math.max(1,...CATEGORIES.map(category=>state.items.filter(item=>item.category===category).length));
  document.getElementById("category-stats").innerHTML=CATEGORIES.map(category=>{const count=state.items.filter(item=>item.category===category).length;return `<div class="category-row"><span>${category}</span><div class="bar-track"><div class="bar-fill" style="width:${count/maxCategory*100}%"></div></div><strong>${count}</strong></div>`;}).join("");
  const colors={};state.items.forEach(item=>{const color=item.color||"Other";colors[color]=(colors[color]||0)+1;});
  const topColors=Object.entries(colors).sort((a,b)=>b[1]-a[1]).slice(0,6);
  document.getElementById("color-stats").innerHTML=topColors.length?topColors.map(([color,count])=>`<div class="color-row"><i class="color-dot" style="background:${COLOR_HEX[color]||"#c9c1b6"}"></i><span>${escapeHTML(color)}</span><strong>${count}</strong></div>`).join(""):`<p class="empty-inline">Colors will appear when you add a piece.</p>`;
  const wearCounts={...state.wearLog};
  Object.entries(state.plans).forEach(([key,outfitId])=>{if(outfitId){}});
  const ranked=[...state.items].sort((a,b)=>(wearCounts[b.id]||b.wears||0)-(wearCounts[a.id]||a.wears||0)).slice(0,4);
  document.getElementById("frequent-items").innerHTML=ranked.length?ranked.map(item=>`<div class="frequent-item">${artMarkup(item)}<div><strong>${escapeHTML(item.name)}</strong><small>${wearCounts[item.id]||item.wears||0} wears logged</small></div></div>`).join(""):`<p class="empty-inline">Add pieces to start your style story.</p>`;
}
function renderAll() { renderDashboard();renderWardrobe();renderOutfits();renderPlanner();renderStatistics(); }
function openModal(content) {
  document.getElementById("modal-content").innerHTML=content;
  document.getElementById("modal-backdrop").hidden=false;
  document.body.style.overflow="hidden";
  const first=document.querySelector("#modal-content input, #modal-content select, #modal-content button");
  if(first) first.focus();
}
function closeModal() {
  document.getElementById("modal-backdrop").hidden=true;
  document.getElementById("modal-content").innerHTML="";
  document.body.style.overflow="";
  pendingPhoto="";
}
function itemForm(item=null) {
  pendingPhoto=item?.photo||"";
  const editing=Boolean(item);
  openModal(`<p class="eyebrow">${editing?"A LITTLE UPDATE":"MAKE IT YOURS"}</p><h2 id="modal-title">${editing?"Edit your piece":"Add to your wardrobe"}</h2><p class="modal-intro">${editing?"Every favorite deserves a little care.":"Add a piece you love to your personal closet."}</p><form id="item-form"><div class="form-grid"><div class="form-field full"><label for="item-name">Piece name *</label><input id="item-name" name="name" required maxlength="60" placeholder="e.g. Linen button-down" value="${escapeHTML(item?.name||"")}"></div><div class="form-field"><label for="item-category">Category *</label><select id="item-category" name="category" required>${CATEGORIES.map(category=>`<option ${item?.category===category?"selected":""}>${category}</option>`).join("")}</select></div><div class="form-field"><label for="item-color">Color *</label><select id="item-color" name="color" required>${Object.keys(COLOR_HEX).map(color=>`<option ${item?.color===color?"selected":""}>${color}</option>`).join("")}</select></div><div class="form-field full"><label for="item-description">Description</label><textarea id="item-description" name="description" maxlength="220" placeholder="A detail you'll want to remember...">${escapeHTML(item?.description||"")}</textarea></div><div class="form-field full"><label for="item-photo">Photo <span class="muted">(optional, compressed for local storage)</span></label><input id="item-photo" name="photo" type="file" accept="image/*"><img class="upload-preview" id="photo-preview" src="${item?.photo||""}" alt="Photo preview" ${item?.photo?"":"hidden"}></div></div><div class="form-actions"><button type="button" class="button cancel-button" data-close-modal>Cancel</button><button class="button button-dark" type="submit">${editing?"Save changes":"Add piece"}</button></div></form>`);
  document.getElementById("item-form").addEventListener("submit",event=>saveItemForm(event,item?.id));
  document.getElementById("item-photo").addEventListener("change",handlePhotoChange);
}
async function handlePhotoChange(event) {
  const file=event.target.files?.[0];
  if(!file)return;
  if(!file.type.startsWith("image/")){showToast("Please choose an image file.",true);event.target.value="";return;}
  try {
    pendingPhoto=await compressImage(file);
    const preview=document.getElementById("photo-preview");
    preview.src=pendingPhoto;preview.hidden=false;
  } catch(error) {
    console.error("Could not process image:",error);
    showToast("That image could not be processed. Please try another.",true);
  }
}
function compressImage(file) {
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onerror=()=>reject(reader.error||new Error("Image read failed"));
    reader.onload=()=>{
      const image=new Image();
      image.onerror=()=>reject(new Error("Image decode failed"));
      image.onload=()=>{
        const scale=Math.min(1,720/Math.max(image.width,image.height));
        const canvas=document.createElement("canvas");
        canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale));
        const context=canvas.getContext("2d");
        if(!context){reject(new Error("Canvas is unavailable"));return;}
        context.fillStyle="#fff";context.fillRect(0,0,canvas.width,canvas.height);context.drawImage(image,0,0,canvas.width,canvas.height);
        resolve(canvas.toDataURL("image/jpeg",.72));
      };
      image.src=reader.result;
    };
    reader.readAsDataURL(file);
  });
}
function saveItemForm(event,id) {
  event.preventDefault();
  const form=new FormData(event.currentTarget),name=String(form.get("name")||"").trim(),category=String(form.get("category")||""),color=String(form.get("color")||"");
  if(!name||!CATEGORIES.includes(category)||!COLOR_HEX[color]){showToast("Please complete the required fields.",true);return;}
  const existing=id?itemById(id):null;
  const item={...(existing||{}),id:id||uid(),name,category,color,description:String(form.get("description")||"").trim(),photo:pendingPhoto||"",favorite:existing?.favorite||false,createdAt:existing?.createdAt||Date.now(),wears:existing?.wears||0,tone:existing?.tone||({White:"#edeae3",Pink:"#ead2cc",Blue:"#dce3e6",Beige:"#e7dfd2",Green:"#dce4d8",Brown:"#e2d4c8"}[color]||"#eee8e0")};
  if(!existing)item.kind=({Tops:"shirt",Bottoms:"pants",Dresses:"dress",Jackets:"jacket",Shoes:"shoes",Accessories:"bag"})[category];
  if(existing)state.items=state.items.map(entry=>entry.id===id?item:entry);else state.items.unshift(item);
  if(saveState()){closeModal();renderAll();showToast(existing?"Piece updated. Looking good!":"Added to your wardrobe.");}
}
function confirmDelete(title,message,onConfirm) {
  openModal(`<p class="eyebrow">JUST CHECKING</p><h2 id="modal-title">${escapeHTML(title)}</h2><p class="confirm-copy">${escapeHTML(message)}</p><div class="form-actions"><button class="button cancel-button" data-close-modal>Keep it</button><button class="button button-dark" id="confirm-delete">Delete</button></div>`);
  document.getElementById("confirm-delete").addEventListener("click",()=>{closeModal();onConfirm();});
}
function deleteItem(id) {
  const item=itemById(id);if(!item)return;
  confirmDelete("Remove this piece?",`${item.name} will be removed from your wardrobe and any saved looks or plans it belongs to.`,()=>{
    state.items=state.items.filter(entry=>entry.id!==id);
    state.outfits=state.outfits.map(outfit=>({...outfit,itemIds:outfit.itemIds.filter(itemId=>itemId!==id)})).filter(outfit=>outfit.itemIds.length);
    Object.keys(state.plans).forEach(key=>{if(!outfitById(state.plans[key]))delete state.plans[key];});
    if(saveState()){renderAll();showToast("Piece removed from your wardrobe.");}
  });
}
function outfitForm(outfit=null,initialIds=[]) {
  const editing=Boolean(outfit),selected=outfit?.itemIds||initialIds;
  openModal(`<p class="eyebrow">${editing?"MAKE IT YOURS":"SAVE THE MOMENT"}</p><h2 id="modal-title">${editing?"Edit your look":"Save this outfit"}</h2><p class="modal-intro">${editing?"Update the pieces or details in this look.":"Give your new combination a name to remember."}</p><form id="outfit-form"><div class="form-grid"><div class="form-field full"><label for="outfit-name">Outfit name *</label><input id="outfit-name" name="name" required maxlength="60" value="${escapeHTML(outfit?.name||"")}" placeholder="e.g. Coffee & a little sunshine"></div><div class="form-field"><label for="outfit-occasion">Occasion</label><select id="outfit-occasion" name="occasion">${["Casual","University","Work","Party","Formal","Sport"].map(occasion=>`<option ${outfit?.occasion===occasion||(!outfit&&occasion===currentOccasion)?"selected":""}>${occasion}</option>`).join("")}</select></div><div class="form-field"><label for="outfit-description">A note for later</label><input id="outfit-description" name="description" maxlength="120" value="${escapeHTML(outfit?.description||"")}" placeholder="What makes this look special?"></div><div class="form-field full"><label>Pieces in this look *</label><div class="item-choice-grid">${state.items.map(item=>`<label class="item-choice"><input type="checkbox" name="itemIds" value="${escapeHTML(item.id)}" ${selected.includes(item.id)?"checked":""}>${escapeHTML(item.name)} <span>· ${escapeHTML(item.category)}</span></label>`).join("")||"<p class='empty-inline'>Add wardrobe pieces first.</p>"}</div></div></div><div class="form-actions"><button type="button" class="button cancel-button" data-close-modal>Cancel</button><button class="button button-dark" type="submit">${editing?"Save changes":"Save outfit"}</button></div></form>`);
  document.getElementById("outfit-form").addEventListener("submit",event=>saveOutfitForm(event,outfit?.id));
}
function saveOutfitForm(event,id) {
  event.preventDefault();
  const form=event.currentTarget,data=new FormData(form),name=String(data.get("name")||"").trim(),itemIds=[...form.querySelectorAll('input[name="itemIds"]:checked')].map(input=>input.value);
  if(!name){showToast("Give your outfit a name first.",true);return;}
  if(!itemIds.length){showToast("Choose at least one piece for your outfit.",true);return;}
  const existing=id?outfitById(id):null,outfit={...(existing||{}),id:id||uid("look"),name,occasion:String(data.get("occasion")||"Casual"),description:String(data.get("description")||"").trim(),itemIds,favorite:existing?.favorite||false,createdAt:existing?.createdAt||Date.now()};
  if(existing)state.outfits=state.outfits.map(entry=>entry.id===id?outfit:entry);else state.outfits.unshift(outfit);
  if(saveState()){closeModal();renderAll();showToast(existing?"Outfit updated beautifully.":"Outfit saved to your looks.");}
}
function viewOutfit(id) {
  const outfit=outfitById(id);if(!outfit)return;
  openModal(`<p class="eyebrow">${escapeHTML(outfit.occasion||"PERSONAL LOOK").toUpperCase()}</p><h2 id="modal-title">${escapeHTML(outfit.name)}</h2><p class="modal-intro">${escapeHTML(outfit.description||"A look made for you.")}</p><div class="detail-items">${outfit.itemIds.map(itemId=>{const item=itemById(itemId);return item?`<div>${artMarkup(item)}<strong>${escapeHTML(item.name)}</strong></div>`:"";}).join("")}</div><div class="form-actions"><button class="button cancel-button" data-close-modal>Close</button><button class="button button-dark" data-edit-outfit="${escapeHTML(id)}">Edit look</button></div>`);
}
function deleteOutfit(id) {
  const outfit=outfitById(id);if(!outfit)return;
  confirmDelete("Delete this outfit?",`${outfit.name} will be removed from your saved looks and any days in your planner.`,()=>{
    state.outfits=state.outfits.filter(entry=>entry.id!==id);
    Object.keys(state.plans).forEach(key=>{if(state.plans[key]===id)delete state.plans[key];});
    if(saveState()){renderAll();showToast("Outfit removed.");}
  });
}
function generateOutfit() {
  currentOccasion=document.getElementById("occasion-select").value;
  if(!state.items.length){showToast("Add a few pieces to your wardrobe first.",true);navigate("wardrobe");return;}
  const pool=category=>state.items.filter(item=>item.category===category);
  const pick=category=>{const choices=pool(category);return choices.length?choices[Math.floor(Math.random()*choices.length)]:null;};
  const dress=pick("Dresses"),pieces=[];
  if(dress)pieces.push(dress);else{const top=pick("Tops"),bottom=pick("Bottoms");if(top)pieces.push(top);if(bottom)pieces.push(bottom);}
  const shoes=pick("Shoes"),jacket=pick("Jackets"),accessory=pick("Accessories");
  if(shoes)pieces.push(shoes);
  if(jacket&&Math.random()>.35)pieces.push(jacket);
  if(accessory&&Math.random()>.35)pieces.push(accessory);
  generatedIds=pieces.map(item=>item.id);
  document.getElementById("generated-look").innerHTML=`<div class="generated-header"><div><p class="eyebrow">YOUR LOOK IS READY</p><h2>A little ${escapeHTML(currentOccasion.toLowerCase())} magic</h2></div><span class="generated-occasion">${escapeHTML(currentOccasion)}</span></div><div class="generated-items">${pieces.map(item=>`<div class="generated-item">${artMarkup(item)}<strong>${escapeHTML(item.name)}</strong><small>${escapeHTML(item.category)} · ${escapeHTML(item.color)}</small></div>`).join("")}</div><div class="generated-footer"><p>${pieces.length} pieces, one lovely look.</p><div><button class="button button-outline" id="try-another">↻ &nbsp; Another look</button> <button class="button button-dark" id="save-generated">♡ &nbsp; Save this look</button></div></div>`;
  document.getElementById("try-another").addEventListener("click",generateOutfit);
  document.getElementById("save-generated").addEventListener("click",()=>outfitForm(null,generatedIds));
}
function renderHeader() {
  const now=new Date();
  document.getElementById("today-label").textContent=now.toLocaleDateString(undefined,{weekday:"short",month:"short",day:"numeric"});
  document.getElementById("welcome-date").textContent=now.toLocaleDateString(undefined,{weekday:"long",month:"long",day:"numeric"}).toUpperCase();
}
document.addEventListener("click",event=>{
  const nav=event.target.closest("[data-view]");
  if(nav){event.preventDefault();navigate(nav.dataset.view);return;}
  if(event.target.closest("[data-close-modal]")){closeModal();return;}
  const editItem=event.target.closest("[data-edit-item]");if(editItem){itemForm(itemById(editItem.dataset.editItem));return;}
  const deleteItemButton=event.target.closest("[data-delete-item]");if(deleteItemButton){deleteItem(deleteItemButton.dataset.deleteItem);return;}
  const favoriteItem=event.target.closest("[data-favorite-item]");if(favoriteItem){const item=itemById(favoriteItem.dataset.favoriteItem);if(item){item.favorite=!item.favorite;saveState();renderAll();}return;}
  const favoriteOutfit=event.target.closest("[data-favorite-outfit]");if(favoriteOutfit){const outfit=outfitById(favoriteOutfit.dataset.favoriteOutfit);if(outfit){outfit.favorite=!outfit.favorite;saveState();renderAll();}return;}
  const openOutfit=event.target.closest("[data-open-outfit]");if(openOutfit){viewOutfit(openOutfit.dataset.openOutfit);return;}
  const viewButton=event.target.closest("[data-view-outfit]");if(viewButton){viewOutfit(viewButton.dataset.viewOutfit);return;}
  const editOutfit=event.target.closest("[data-edit-outfit]");if(editOutfit){const outfit=outfitById(editOutfit.dataset.editOutfit);if(outfit)outfitForm(outfit);return;}
  const deleteOutfitButton=event.target.closest("[data-delete-outfit]");if(deleteOutfitButton){deleteOutfit(deleteOutfitButton.dataset.deleteOutfit);return;}
  const removePlan=event.target.closest("[data-remove-plan]");if(removePlan){delete state.plans[removePlan.dataset.removePlan];saveState();renderAll();showToast("Planned look removed.");return;}
  const markWorn=event.target.closest("[data-worn]");if(markWorn){const outfit=outfitById(state.plans[markWorn.dataset.worn]);if(outfit){outfit.itemIds.forEach(id=>{state.wearLog[id]=(state.wearLog[id]||0)+1;const item=itemById(id);if(item)item.wears=(item.wears||0)+1;});saveState();renderAll();showToast("Lovely. Added to your style story.");}return;}
  if(event.target.id==="generate-empty"){generateOutfit();return;}
  if(event.target.id==="restore-samples"){confirmDelete("Restore sample data?", "This replaces your current wardrobe, outfits, planner and wear history with the original sample collection.",()=>{state=freshState();saveState();renderAll();showToast("Your sample wardrobe is restored.");});}
});
document.getElementById("add-item").addEventListener("click",()=>itemForm());
document.getElementById("quick-add").addEventListener("click",()=>itemForm());
document.getElementById("wardrobe-search").addEventListener("input",renderWardrobe);
document.getElementById("category-filter").addEventListener("change",renderWardrobe);
document.getElementById("favorites-filter").addEventListener("click",event=>{wardrobeFavoritesOnly=!wardrobeFavoritesOnly;event.currentTarget.setAttribute("aria-pressed",String(wardrobeFavoritesOnly));renderWardrobe();});
document.getElementById("outfit-favorites-filter").addEventListener("click",event=>{outfitFavoritesOnly=!outfitFavoritesOnly;event.currentTarget.setAttribute("aria-pressed",String(outfitFavoritesOnly));renderOutfits();});
document.getElementById("generate-outfit").addEventListener("click",generateOutfit);
document.getElementById("planner-grid").addEventListener("change",event=>{
  if(!event.target.matches("[data-plan-day]"))return;
  const key=event.target.dataset.planDay;
  if(event.target.value)state.plans[key]=event.target.value;else delete state.plans[key];
  if(saveState()){renderAll();showToast(event.target.value?"Look added to your week.":"Plan cleared.");}
});
document.getElementById("modal-close").addEventListener("click",closeModal);
document.getElementById("modal-backdrop").addEventListener("click",event=>{if(event.target.id==="modal-backdrop")closeModal();});
document.getElementById("menu-toggle").addEventListener("click",event=>{const open=document.getElementById("sidebar").classList.toggle("open");document.getElementById("sidebar-scrim").classList.toggle("active",open);event.currentTarget.setAttribute("aria-expanded",String(open));});
document.getElementById("sidebar-scrim").addEventListener("click",closeMenu);
document.addEventListener("keydown",event=>{if(event.key==="Escape"){closeModal();closeMenu();}});
renderHeader();
renderAll();
