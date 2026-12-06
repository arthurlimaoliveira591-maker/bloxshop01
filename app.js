const $=s=>document.querySelector(s);
let products=[], category="Todos", currentUser=null;
const api="/.netlify/functions/listings";
function esc(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function brl(v){return Number(v).toLocaleString("pt-BR",{style:"currency",currency:"BRL"})}
function toast(t){const e=$("#toast");e.textContent=t;e.classList.add("show");setTimeout(()=>e.classList.remove("show"),2600)}
function show(html){$("#modalBody").innerHTML=html;$("#backdrop").classList.remove("hidden")}
function close(){$("#backdrop").classList.add("hidden")}
async function load(){
 try{const r=await fetch(api);const d=await r.json();if(!r.ok)throw Error(d.error||"Erro");products=d.listings||[];render()}
 catch(e){$("#grid").innerHTML='<div class="empty">Não foi possível carregar os anúncios. Confira se o site foi publicado com as funções Netlify.</div>'}
}
function render(){
 const q=$("#search").value.trim().toLowerCase();
 const found=products.filter(p=>(category==="Todos"||p.category===category)&&(`${p.title} ${p.description} ${p.category}`).toLowerCase().includes(q));
 $("#grid").innerHTML=found.length?found.map(p=>`<article class="product"><div class="art"><span class="tag">${esc(p.category)}</span>${esc(p.emoji||"✨")}</div><div class="info"><h3>${esc(p.title)}</h3><p>${esc(p.description)}</p><div class="bottom"><span class="price">${brl(p.price)}</span><button class="smallbtn" data-view="${esc(p.id)}">Ver detalhes</button></div></div></article>`).join(""):'<div class="empty">Nenhum anúncio encontrado.</div>';
}
function account(){
 if(!window.netlifyIdentity){toast("O login não carregou. Verifique o Netlify Identity.");return}
 if(currentUser){myAccount();return}
 window.netlifyIdentity.open("login");
}
async function myAccount(){
 const mine=products.filter(p=>p.ownerId===currentUser.id);
 show(`<h2>Minha conta</h2><p>${esc(currentUser.email)}</p><div class="notice">Seus anúncios publicados ficam disponíveis para todos no catálogo.</div><h3 style="margin:20px 0 8px">Meus anúncios (${mine.length})</h3><div class="mylist">${mine.length?mine.map(p=>`<div class="myitem"><div><b>${esc(p.title)}</b><small>${brl(p.price)}</small></div><button class="smallbtn" data-delete="${esc(p.id)}">Excluir</button></div>`).join(""):"<p>Você ainda não publicou anúncios.</p>"}</div><button class="btn outline" id="logout" style="width:100%;margin-top:18px">Sair da conta</button>`);
}
function announce(){
 if(!currentUser){account();toast("Entre ou crie sua conta para anunciar.");return}
 show(`<h2>Criar anúncio</h2><p>Publique um produto digital criativo e permitido.</p><form class="form" id="listingForm">
 <label>Nome do produto<input name="title" maxlength="65" required placeholder="Ex.: Pack de wallpapers"></label>
 <label>Categoria<select name="category"><option>Artes</option><option>Wallpapers</option><option>Design</option><option>Outros</option></select></label>
 <label>Preço (R$)<input name="price" type="number" min="1" max="9999" step=".01" required placeholder="15,00"></label>
 <label>Descrição<textarea name="description" maxlength="350" minlength="8" required placeholder="Descreva o produto..."></textarea></label>
 <label>Ícone<select name="emoji"><option>✨</option><option>🎨</option><option>🌌</option><option>🪄</option><option>🎮</option><option>📦</option></select></label>
 <button class="btn primary">Publicar anúncio</button></form><div class="notice">Não anuncie contas, senhas, acessos, itens obtidos por fraude ou produtos que violem regras de plataformas.</div>`);
 $("#listingForm").onsubmit=async e=>{
  e.preventDefault();const f=new FormData(e.target);const payload=Object.fromEntries(f.entries());payload.price=Number(payload.price);
  const token=currentUser?.token?.access_token;
  try{const r=await fetch(api,{method:"POST",headers:{"content-type":"application/json","authorization":`Bearer ${token}`},body:JSON.stringify(payload)});const d=await r.json();if(!r.ok)throw Error(d.error||"Não foi possível publicar.");close();toast("Anúncio publicado!");await load()}
  catch(err){toast(err.message)}
 };
}
$("#accountBtn").onclick=account;$("#announceBtn").onclick=announce;$("#heroAnnounce").onclick=announce;$("#bannerAnnounce").onclick=announce;$("#close").onclick=close;
$("#backdrop").addEventListener("click",e=>{if(e.target.id==="backdrop")close()});
$("#search").addEventListener("input",render);
document.querySelectorAll(".filter").forEach(b=>b.onclick=()=>{document.querySelectorAll(".filter").forEach(x=>x.classList.remove("active"));b.classList.add("active");category=b.dataset.cat;render()});
$("#grid").addEventListener("click",e=>{const b=e.target.closest("[data-view]");if(!b)return;const p=products.find(x=>x.id===b.dataset.view);if(!p)return;show(`<div class="art" style="border-radius:12px;margin-bottom:18px">${esc(p.emoji||"✨")}</div><div class="eyebrow">${esc(p.category)}</div><h2>${esc(p.title)}</h2><p>${esc(p.description)}</p><div class="bottom"><span>Vendedor</span><b>${esc(p.seller||"Vendedor")}</b></div><div class="bottom"><span>Preço</span><span class="price">${brl(p.price)}</span></div><div class="notice">Entre em contato com o vendedor pelo canal que ele disponibilizar. Pagamentos e entrega automática ainda não estão integrados.</div>`);});
$("#modalBody").addEventListener("click",async e=>{
 if(e.target.id==="logout"){window.netlifyIdentity.logout();close();return}
 const b=e.target.closest("[data-delete]");if(!b)return;
 try{const token=currentUser?.token?.access_token;const r=await fetch(`${api}?id=${encodeURIComponent(b.dataset.delete)}`,{method:"DELETE",headers:{"authorization":`Bearer ${token}`}});const d=await r.json();if(!r.ok)throw Error(d.error);toast("Anúncio excluído.");await load();myAccount()}catch(err){toast(err.message)}
});
if(window.netlifyIdentity){
 window.netlifyIdentity.on("init",u=>{currentUser=u;$("#accountBtn").textContent=u?"Minha conta":"Entrar"});
 window.netlifyIdentity.on("login",u=>{currentUser=u;$("#accountBtn").textContent="Minha conta";window.netlifyIdentity.close();toast("Login realizado!");load()});
 window.netlifyIdentity.on("logout",()=>{currentUser=null;$("#accountBtn").textContent="Entrar";toast("Você saiu da conta.")});
 window.netlifyIdentity.init();
}
load();
