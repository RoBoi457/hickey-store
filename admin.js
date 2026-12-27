const $ = (id) => document.getElementById(id);
let token = "";
let page = 1;
let activeFilters = {};
const money = (n) => new Intl.NumberFormat("en-IN", {style:"currency",currency:"INR",maximumFractionDigits:0}).format(Number(n)||0);
function cell(tag, text, className) { const el=document.createElement(tag); el.textContent=text||""; if(className) el.className=className; return el; }
function queryString(filters, extra={}) { const params=new URLSearchParams({...filters,...extra}); return params.toString(); }
async function request(path, options = {}) {
  const headers = { ...(options.headers || {}), Authorization: "Bearer " + token };
  const response = await fetch(path, { ...options, headers, cache: "no-store" });
  const data = await response.json().catch(() => ({ error: "Unexpected response from the order service." }));
  if (!response.ok) throw new Error(data.error || "Could not load orders.");
  return { response, data };
}
async function fetchArtworkResponse(params) {
  const qs = new URLSearchParams(params);
  const response = await fetch("/api/admin/artwork?" + qs.toString(), { headers: { Authorization: "Bearer " + token }, cache: "no-store" });
  if (!response.ok) {
    const data = await response.clone().json().catch(() => ({}));
    throw new Error(data.error || "Could not load artwork.");
  }
  return response;
}
async function fetchArtworkBlobURL(params) {
  const response = await fetchArtworkResponse(params);
  const blob = await response.blob();
  return URL.createObjectURL(blob);
}
async function downloadArtwork(params, fallbackName) {
  try {
    const qs = new URLSearchParams({ ...params, download: "1" });
    const response = await fetchArtworkResponse(qs);
    const blob = await response.blob();
    const disposition = response.headers.get("Content-Disposition") || "";
    const match = disposition.match(/filename="([^"]+)"/i);
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = match?.[1] || fallbackName || "custom-artwork.jpg";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 5000);
  } catch (error) {
    $("app-error").textContent = error.message || "Could not download artwork.";
  }
}
async function openArtwork(params) {
  const win = window.open("", "_blank");
  try {
    const objectUrl = await fetchArtworkBlobURL(params);
    if (win) { win.location.href = objectUrl; }
    else { await downloadArtwork(params); }
    setTimeout(() => URL.revokeObjectURL(objectUrl), 60000);
  } catch (error) {
    if (win) win.close();
    $("app-error").textContent = error.message || "Could not open artwork.";
  }
}
function artworkThumb(params, name, size, label) {
  const wrap = document.createElement("span");
  wrap.style.cssText = "display:inline-flex;flex-direction:column;gap:4px;align-items:flex-start;";
  const view = document.createElement("button");
  view.type = "button";
  view.title = (name || "Custom artwork") + " — click to view full size";
  view.setAttribute("aria-label", "View " + (name || "custom artwork") + " full size");
  view.style.cssText = "padding:0;border:0;background:none;cursor:zoom-in;line-height:0;";
  const img = document.createElement("img");
  img.alt = name || "Custom artwork";
  img.style.cssText = "width:" + size + "px;height:" + size + "px;object-fit:cover;border-radius:8px;border:1px solid #d8dee9;display:block;background:#eef2f8;";
  view.append(img);
  view.addEventListener("click", () => openArtwork(params));
  const download = document.createElement("button");
  download.type = "button";
  download.textContent = label || "Download";
  download.style.cssText = "border:1px solid #d8dee9;background:#fff;color:#24304d;border-radius:999px;padding:4px 8px;font-size:11px;font-weight:700;cursor:pointer;";
  download.addEventListener("click", () => downloadArtwork(params, name));
  wrap.append(view, download);
  // Load the authenticated preview without embedding dataURLs in list JSON.
  fetchArtworkBlobURL(params).then((url) => {
    img.src = url;
    img.dataset.objectUrl = url;
  }).catch(() => {
    img.alt = (name || "Custom artwork") + " (preview unavailable)";
  });
  return wrap;
}
function drawChart(days) {
  const chart=$("chart"), labels=$("chart-labels"); chart.replaceChildren(); labels.replaceChildren();
  const list=Array.from({length:14},(_,i)=>{const date=new Date();date.setDate(date.getDate()-13+i);const key=date.toISOString().slice(0,10);return {day:key,revenue:0};});
  for(const row of days){const found=list.find(d=>d.day===row.day);if(found)found.revenue=Number(row.revenue)||0;}
  const max=Math.max(1,...list.map(d=>d.revenue));
  for(const d of list){const slot=document.createElement("div");slot.className="bar-slot";const bar=document.createElement("div");bar.className="bar";const height=d.revenue?Math.max(5,d.revenue/max*100):2;bar.style.height=height+"%";slot.dataset.tip=new Date(d.day+"T00:00:00").toLocaleDateString("en-IN",{day:"numeric",month:"short"})+" · "+money(d.revenue);slot.style.setProperty("--bar-height",height+"%");slot.append(bar);chart.append(slot);}
  labels.innerHTML="<span>"+new Date(list[0].day+"T00:00:00").toLocaleDateString("en-IN",{day:"numeric",month:"short"})+"</span><span>"+new Date(list[13].day+"T00:00:00").toLocaleDateString("en-IN",{day:"numeric",month:"short"})+"</span>";
}
function drawOrders(orders,total) {
  const rows=$("rows"); rows.querySelectorAll("img[data-object-url]").forEach((im)=>URL.revokeObjectURL(im.dataset.objectUrl)); rows.replaceChildren(); $("empty").classList.toggle("hidden",orders.length>0);
  for(const order of orders){
    const tr=document.createElement("tr");
    const ref=cell("td",order.order_ref,"ref");ref.append(cell("small",new Date(order.created_at+"Z").toLocaleString("en-IN")));
    const who=cell("td",order.customer_name);if(order.customer_email)who.append(cell("small",order.customer_email));who.append(cell("small",order.phone));who.append(cell("small",order.delivery_address));
    const items=cell("td",order.items);items.style.maxWidth="300px";
    const cats=order.categories||[];
    if(cats.length){
      const badgeRow=document.createElement("div"); badgeRow.style.cssText="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:5px;";
      cats.forEach((c)=>{
        const b=document.createElement("span");
        b.textContent=c==="keychains"?"KEYCHAIN":(c==="custom"?"★ CUSTOM":"STICKER");
        b.style.cssText="padding:2px 8px;border-radius:999px;font-size:9.5px;font-weight:800;letter-spacing:.06em;"+(c==="custom"?"background:#7c3aed;color:#fff;":c==="keychains"?"background:#ffe9f2;color:#b5179e;":"background:#e3f2fd;color:#1565c0;");
        badgeRow.append(b);
      });
      items.prepend(badgeRow);
    }
    const artworkFiles = Array.isArray(order.artwork_files) ? order.artwork_files : [];
    if(artworkFiles.length){
      const strip=document.createElement("div");
      strip.style.cssText="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;align-items:flex-start;";
      const lab=document.createElement("span"); lab.textContent="Custom artwork:"; lab.style.cssText="flex-basis:100%;font-size:11px;font-weight:700;color:var(--red);"; strip.append(lab);
      artworkFiles.slice(0,8).forEach((att,idx)=>{
        const params = { orderRef: order.order_ref, i: String(idx) };
        strip.append(artworkThumb(params, att.name || "Custom artwork", 64, "Download"));
      });
      items.append(strip);
    }
    const amount=cell("td",money(order.amount_rupees));amount.style.fontWeight="800";
    const state=cell("td","","");state.append(cell("span",order.status,"status "+order.status));

    const deliveryCol=cell("td","","");
    if(order.status==="paid"){
      const isDelivered=Boolean(order.delivered);
      const wrap=document.createElement("label");
      wrap.className="delivery-toggle "+(isDelivered?"is-delivered":"is-pending");
      const cb=document.createElement("input");
      cb.type="checkbox";
      cb.checked=isDelivered;
      cb.setAttribute("aria-label","Mark order "+order.order_ref+" as delivered");
      const labelText=document.createElement("span");
      labelText.textContent=isDelivered?"Delivered":"To deliver";
      wrap.append(cb,labelText);
      deliveryCol.append(wrap);
      const timeNote=cell("small",isDelivered&&order.delivered_at?new Date(order.delivered_at).toLocaleString("en-IN"):"");
      if(!timeNote.textContent) timeNote.classList.add("hidden");
      deliveryCol.append(timeNote);
      cb.addEventListener("change",async()=>{
        const nextState=cb.checked;
        wrap.classList.add("saving");
        cb.disabled=true;
        $("app-error").textContent="";
        try{
          const {data}=await request("/api/admin/orders",{
            method:"PATCH",
            headers:{"Content-Type":"application/json"},
            body:JSON.stringify({orderRef:order.order_ref,delivered:nextState})
          });
          order.delivered=data.delivered?1:0;
          order.delivered_at=data.deliveredAt;
          wrap.classList.toggle("is-delivered",data.delivered);
          wrap.classList.toggle("is-pending",!data.delivered);
          labelText.textContent=data.delivered?"Delivered":"To deliver";
          if(data.delivered&&data.deliveredAt){
            timeNote.textContent=new Date(data.deliveredAt).toLocaleString("en-IN");
            timeNote.classList.remove("hidden");
          }else{
            timeNote.textContent="";
            timeNote.classList.add("hidden");
          }
          if($("paid-note")) $("paid-note").textContent=data.deliveredCount+" delivered · "+data.undeliveredCount+" to deliver";
          if(activeFilters.delivery) await load();
        }catch(err){
          cb.checked=!nextState;
          $("app-error").textContent=err.message;
        }finally{
          wrap.classList.remove("saving");
          cb.disabled=false;
        }
      });
    }else{
      const dash=cell("span","—","");dash.style.color="var(--muted)";
      deliveryCol.append(dash);
    }

    const emailCol=cell("td","","");
    if((order.status==="paid" && order.email_sent) || (order.status==="pending" && order.pending_followup_sent)){
      const tag=cell("span","✓ Sent","status");
      tag.style.background="#def6ea";tag.style.color="#14784b";tag.style.fontWeight="700";
      const viewBtn=document.createElement("button");
      viewBtn.textContent="View mail ↗";
      viewBtn.className="button";
      viewBtn.style.padding="4px 9px";viewBtn.style.fontSize="11px";viewBtn.style.marginLeft="8px";viewBtn.style.borderRadius="8px";
      viewBtn.onclick=()=>showEmailModal(order);
      emailCol.append(tag,viewBtn);
    } else if(order.status==="paid") {
      const tag=cell("span","Not sent","status");
      tag.style.background="#fff3d8";tag.style.color="#8b5d00";
      const sendBtn=document.createElement("button");
      sendBtn.textContent="Send mail ✉";
      sendBtn.className="button";
      sendBtn.style.padding="4px 9px";sendBtn.style.fontSize="11px";sendBtn.style.marginLeft="8px";sendBtn.style.borderRadius="8px";
      sendBtn.onclick=async()=>{
        sendBtn.disabled=true;sendBtn.textContent="Sending…";
        try{
          await request("/api/admin/resend-order-email",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({orderRef:order.order_ref})});
          await load();
        }catch(err){alert(err.message);sendBtn.disabled=false;sendBtn.textContent="Send mail ✉";}
      };
      emailCol.append(tag,sendBtn);
    } else if(order.status==="pending") {
      const tag=cell("span","Not sent","status");
      tag.style.background="#fff3d8";tag.style.color="#8b5d00";
      const sendBtn=document.createElement("button");
      sendBtn.textContent="Send mail ✉";
      sendBtn.className="button";
      sendBtn.style.padding="4px 9px";sendBtn.style.fontSize="11px";sendBtn.style.marginLeft="8px";sendBtn.style.borderRadius="8px";
      sendBtn.onclick=async()=>{
        sendBtn.disabled=true;sendBtn.textContent="Sending…";
        try{
          await request("/api/admin/pending-followup",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({orderRef:order.order_ref})});
          await load();
        }catch(err){alert(err.message);sendBtn.disabled=false;sendBtn.textContent="Send mail ✉";}
      };
      emailCol.append(tag,sendBtn);
    } else {
      const tag=cell("span","—","");tag.style.color="var(--muted)";
      emailCol.append(tag);
    }

    const payment=cell("td",order.razorpay_payment_id||"—","");payment.style.fontFamily="ui-monospace,monospace";payment.style.fontSize="11px";payment.style.overflowWrap="anywhere";
    for(const c of [ref,who,items,amount,state,deliveryCol,emailCol,payment])tr.append(c);rows.append(tr);
  }
  $("page-label").textContent=total+" matching orders · page "+page;
  $("prev").disabled=page<=1;$("next").disabled=orders.length<100;
}
function drawCustomers(customers) {
  const rows = $("customer-rows"); rows.replaceChildren();
  $("customers-empty").classList.toggle("hidden", customers.length > 0);
  $("customer-count").textContent = customers.length.toLocaleString("en-IN") + " accounts";
  for (const customer of customers) {
    const tr = document.createElement("tr");
    const email = cell("td", customer.email, "ref");
    const created = cell("td", new Date(customer.created_at + "Z").toLocaleString("en-IN"));
    const orders = cell("td", Number(customer.order_count || 0).toLocaleString("en-IN"));
    const kind = customer.last_nudge_type === "basket" ? "Basket" : "Browse";
    const nudge = cell("td", customer.last_nudged_at ? kind + " · " + new Date(customer.last_nudged_at + "Z").toLocaleString("en-IN") : "—");
    nudge.style.color = customer.last_nudged_at ? "var(--muted)" : "var(--muted)";
    nudge.style.fontSize = "12px";
    const action = cell("td", "");
    const delBtn = document.createElement("button");
    delBtn.type = "button"; delBtn.className = "button"; delBtn.textContent = "Delete";
    delBtn.style.cssText = "padding:6px 12px;font-size:11.5px;color:#c81e3a;border-color:rgba(200,30,58,.35);";
    delBtn.addEventListener("click", async () => {
      if (!confirm("Delete account " + customer.email + "? This removes the account, their sessions and saved basket. Orders are kept.")) return;
      delBtn.disabled = true; delBtn.textContent = "Deleting…";
      try {
        await request("/api/admin/users", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: customer.email }) });
        tr.remove();
      } catch (err) {
        $("customer-error").textContent = err.message;
        delBtn.disabled = false; delBtn.textContent = "Delete";
      }
    });
    action.append(delBtn);
    for (const value of [email, created, orders, nudge, action]) tr.append(value);
    rows.append(tr);
  }
}
function drawDesigns(designs) {
  const rows = $("design-rows");
  if (!rows) return;
  rows.replaceChildren();
  const list = Array.isArray(designs) ? designs : [];
  $("designs-empty").classList.toggle("hidden", list.length > 0);
  const totalUnits = list.reduce((sum, item) => sum + (Number(item.unitsOrdered) || 0), 0);
  if ($("design-total-units")) $("design-total-units").textContent = totalUnits.toLocaleString("en-IN") + " units ordered";
  if ($("units-sold")) $("units-sold").textContent = totalUnits.toLocaleString("en-IN");

  const lowItems = list.filter((item) => item.lowStock);
  const alertBox = $("low-stock-alert");
  const alertList = $("low-stock-list");
  if (alertBox && alertList) {
    alertBox.classList.toggle("hidden", lowItems.length === 0);
    alertList.textContent = lowItems.map((i) => i.name + " (" + i.remaining + " left)").join(" · ");
  }

  for (const item of list) {
    const tr = document.createElement("tr");
    const nameCell = cell("td", item.name, "ref");
    const qtyCell = cell("td", "", "");
    const qtyBadge = cell("span", String(item.unitsOrdered || 0) + " pcs", "status" + (item.unitsOrdered > 0 ? " paid" : ""));
    qtyCell.append(qtyBadge);

    const stockCell = cell("td", "", "");
    const rem = Number.isFinite(item.remaining) ? item.remaining : Math.max(0, 10 - (Number(item.unitsOrdered) || 0));
    const stockBadge = cell("span", item.soldOut ? "Sold out (0/10)" : rem + " / 10 left", "status" + (item.soldOut ? " cancelled" : item.lowStock ? " pending" : " paid"));
    stockCell.append(stockBadge);

    const buyersCell = cell("td", "", "");
    if (Array.isArray(item.buyers) && item.buyers.length > 0) {
      buyersCell.textContent = item.buyers.map((b) => b.name + " (×" + b.quantity + ")").join(", ");
      buyersCell.style.lineHeight = "1.5";
    } else {
      buyersCell.textContent = "—";
      buyersCell.style.color = "var(--muted)";
    }
    tr.append(nameCell, qtyCell, stockCell, buyersCell);
    rows.append(tr);
  }
}
function drawMessages(messages) {
  const rows = $("message-rows"); rows.querySelectorAll("img[data-object-url]").forEach((im)=>URL.revokeObjectURL(im.dataset.objectUrl)); rows.replaceChildren();
  $("messages-empty").classList.toggle("hidden", messages.length > 0);
  $("messages-label").textContent = messages.length + " notes received";
  if ($("msg-count")) $("msg-count").textContent = messages.length;
  for (const msg of messages) {
    const tr = document.createElement("tr");
    const sender = cell("td", msg.name || "Anonymous", "ref");
    sender.append(cell("small", msg.email || "No email provided"));
    const createdDate = msg.created_at ? new Date(msg.created_at.replace(" ", "T") + "Z") : new Date();
    sender.append(cell("small", createdDate.toLocaleString("en-IN")));

    const typeBadge = cell("td", "", "");
    const badge = cell("span", msg.type || "note", "status");
    if (msg.type === "custom") { badge.style.background = "#eef4ff"; badge.style.color = "#1e50bb"; }
    else if (msg.type === "feedback") { badge.style.background = "#fff4e5"; badge.style.color = "#995800"; }
    else { badge.style.background = "#f4f1fb"; badge.style.color = "#6b3ba7"; }
    typeBadge.append(badge);

    const content = cell("td", msg.message, "");
    content.style.whiteSpace = "pre-wrap";
    content.style.lineHeight = "1.5";
    content.style.fontSize = "13px";
    const attachments = Array.isArray(msg.attachment_files) ? msg.attachment_files : [];
    if (attachments.length) {
      const strip = document.createElement("div");
      strip.style.cssText = "display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;align-items:flex-start;";
      const lab = document.createElement("span");
      lab.textContent = "Attached artwork:";
      lab.style.cssText = "flex-basis:100%;font-size:11px;font-weight:700;color:var(--red);";
      strip.append(lab);
      attachments.slice(0, 4).forEach((att, idx) => {
        const params = { messageId: att.messageId || msg.id, i: String(idx) };
        strip.append(artworkThumb(params, att.name || "Customer attachment", 88, "Download"));
      });
      content.append(strip);
    }

    const extra = cell("td", msg.quantity ? "Pieces: " + msg.quantity : "—", "");
    extra.style.color = "var(--muted)";
    extra.style.fontSize = "12px";

    for (const col of [sender, typeBadge, content, extra]) tr.append(col);
    rows.append(tr);
  }
}
async function loadMessages() {
  if (!$("message-rows")) return;
  $("messages-error").textContent = "";
  try {
    const {data} = await request("/api/admin/messages");
    drawMessages(Array.isArray(data.messages) ? data.messages : []);
  } catch (error) {
    $("messages-error").textContent = error.message;
  }
}
async function loadCustomers() {
  if (!$("customer-error")) return;
  $("customer-error").textContent = "";
  try {
    const {data} = await request("/api/admin/customers");
    drawCustomers(Array.isArray(data.customers) ? data.customers : []);
  } catch (error) {
    $("customer-error").textContent = error.message;
  }
}
async function load() {
  checkAutoPendingFollowup();
  $("app").classList.add("loading");$("app-error").textContent="";
  try{
    const {data}=await request("/api/admin/orders?"+queryString(activeFilters,{page}));
    $("revenue").textContent=money(data.summary.revenueRupees);$("paid").textContent=data.summary.paid;if($("paid-note"))$("paid-note").textContent=(data.summary.delivered||0)+" delivered · "+(data.summary.undelivered||0)+" to deliver";
    $("pending").textContent=data.summary.pending;$("total").textContent=data.summary.total;
    drawChart(data.daily);drawDesigns(data.designBreakdown);drawOrders(data.orders,data.totalFiltered);await Promise.all([loadCustomers(), loadMessages()]);
  }catch(error){$("app-error").textContent=error.message;if(error.message==="Admin access required.")lock();}
  finally{$("app").classList.remove("loading");}
}
function applyFilters(){activeFilters={q:$("search").value.trim(),status:$("status-filter").value,delivery:$("delivery-filter").value,category:$("category-filter")?.value||"",from:$("from").value,to:$("to").value};page=1;load();}
let activeDeskTab="overview";
function showDeskSection(tab){
  activeDeskTab=tab;
  document.querySelectorAll("[data-desk-tab]").forEach(b=>b.classList.toggle("is-active",b.dataset.deskTab===tab));
  ["overview","keychains","stickers","inbox","customers"].forEach(name=>{
    const el=document.getElementById("desk-"+name);
    if(el) el.hidden = name!==tab;
  });
  const ordersEl=document.querySelector(".orders");
  const slotKey=document.getElementById("orders-slot-keychains");
  const slotStickers=document.getElementById("orders-slot-stickers");
  if(ordersEl){
    if(tab==="keychains"&&slotKey) slotKey.prepend(ordersEl);
    else if(tab==="stickers"&&slotStickers) slotStickers.prepend(ordersEl);
    else if(tab==="overview"&&slotKey) slotKey.prepend(ordersEl);
  }
  if(tab==="keychains"&&$("category-filter")){ $("category-filter").value="keychains"; applyFilters(); }
  else if(tab==="stickers"&&$("category-filter")){ $("category-filter").value="stickers"; applyFilters(); }
}
document.querySelectorAll("[data-desk-tab]").forEach(b=>b.addEventListener("click",()=>showDeskSection(b.dataset.deskTab)));
$("category-filter")?.addEventListener("change",applyFilters);
function unlock(value){token=value;sessionStorage.setItem("hickey-admin-token",token);$("login").classList.add("hidden");$("app").classList.remove("hidden");load();}
function lock(){token="";sessionStorage.removeItem("hickey-admin-token");$("app").classList.add("hidden");$("login").classList.remove("hidden");$("token").value="";}
$("login-form").addEventListener("submit",async e=>{e.preventDefault();const value=$("token").value.trim();token=value;try{await request("/api/admin/orders?page=1");sessionStorage.setItem("hickey-admin-token",token);$("login").classList.add("hidden");$("app").classList.remove("hidden");load();}catch(error){token="";$("login-error").textContent=error.message;}});
$("apply").addEventListener("click",applyFilters);$("delivery-filter").addEventListener("change",applyFilters);$("search").addEventListener("keydown",e=>{if(e.key==="Enter")applyFilters();});
let autoPendingChecked = false;
async function checkAutoPendingFollowup() {
  if (autoPendingChecked) return;
  autoPendingChecked = true;
  try {
    await request("/api/admin/pending-followup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ auto: true })
    });
  } catch (_) {}
}
$("send-pending-followup")?.addEventListener("click",async()=>{if(!confirm("Send reminder emails to customers with orders pending for more than 24 hours?"))return;const b=$("send-pending-followup");b.disabled=true;b.textContent="Sending…";try{const {data}=await request("/api/admin/pending-followup",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({auto:false})});alert(`Sent ${data.sentCount} pending order reminder(s)`+(data.reconciledPaid?` and confirmed ${data.reconciledPaid} paid order(s)`:``)+"."+(data.errors?.length?` ${data.errors.length} could not be sent.`:""));await load();}catch(error){$("app-error").textContent=error.message;}finally{b.disabled=false;b.textContent="⏳ Pending reminders";}});$("send-nudge")?.addEventListener("click",async()=>{if(!confirm("Send nudge emails to all eligible customers now?"))return;const b=$("send-nudge");b.disabled=true;b.textContent="Sending…";try{const {data}=await request("/api/admin/nudge",{method:"POST"});alert(`Sent ${data.sentCount} emails (${data.cartNudges} with baskets, ${data.browseNudges} without baskets).`+(data.errors?.length?` ${data.errors.length} could not be sent.`:""));}catch(error){$("app-error").textContent=error.message;}finally{b.disabled=false;b.textContent="✉ Send nudge";}});$("refresh").addEventListener("click",load);$("logout").addEventListener("click",lock);
$("prev").addEventListener("click",()=>{if(page>1){page--;load();}});$("next").addEventListener("click",()=>{page++;load();});
$("export").addEventListener("click",async()=>{try{const {response}=await request("/api/admin/orders?"+queryString(activeFilters,{format:"csv"}));const blob=await response.blob();const link=document.createElement("a");link.href=URL.createObjectURL(blob);link.download="hickey-orders.csv";link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);}catch(error){$("app-error").textContent=error.message;}});

function showEmailModal(order) {
  $("modal-email-title").textContent = "Email sent for " + order.order_ref;
  $("modal-email-recipient").textContent = (order.customer_name ? order.customer_name + " <" : "") + (order.customer_email || "No email") + (order.customer_name ? ">" : "");
  if (order.status === "pending" && order.pending_followup_sent) {
    $("modal-email-time").textContent = order.pending_followup_sent_at ? new Date(order.pending_followup_sent_at.replace(" ", "T") + "Z").toLocaleString("en-IN") : "Sent";
    $("modal-email-content").textContent = [
      "Subject: Your Hickey order is still waiting!\n",
      "Hey " + (order.customer_name || "there") + ",\n",
      "Looks like you left a little Hickey behind!\n",
      "You recently started placing an order on Hickey, but it seems your payment didn't go through or wasn't completed.\n",
      "No worries, it happens! Whether you got distracted or ran into a payment hiccup, your order is still waiting for you.\n",
      "Still thinking about it? Your Hickey picks are just one step away!\n",
      "[Complete Your Order] (https://gethickey.in/)\n",
      "If you've already completed the payment, you can safely ignore this email.\n",
      "Need a hand? We're just an email away at support@gethickey.in.\n",
      "Happy shopping!\n",
      "Team Hickey\ngethickey.in"
    ].join("\n");
    $("email-modal").classList.remove("hidden");
    return;
  }
  $("modal-email-time").textContent = order.email_sent_at ? new Date(order.email_sent_at).toLocaleString("en-IN") : "Recorded upon capture";
  
  const body = order.email_body || [
    "Subject: Your Hickey is on the Way!\n",
    "Good news, " + (order.customer_name || "there") + "!\n",
    "Your Hickey order is officially in, and we're getting everything ready for you!\n",
    "We're excited to have you here. Your little piece of happiness is now on its way to becoming yours.\n",
    "Order ID: " + order.order_ref + "\n",
    "We'll keep you updated at every step of the journey.\n",
    "Thank you for choosing Hickey!\n",
    "With love,",
    "Team Hickey\n",
    "Customer Support: Chaitanya Agarwal: +91 87073 12125 | Harjaap Singh: +91 70153 38429 | Naman Navlani: +91 87707 94490 | Prabhu Agrawal: +91 89564 42297 | Rohan Ranjit: +91 86608 50435 | support.hickey@gmail.com"
  ].join("\n");
  
  $("modal-email-content").textContent = body;
  $("email-modal").classList.remove("hidden");
}
$("close-email-modal")?.addEventListener("click", () => $("email-modal").classList.add("hidden"));
$("email-modal")?.addEventListener("click", (e) => { if (e.target === $("email-modal")) $("email-modal").classList.add("hidden"); });


function initTheme() {
  const savedTheme = localStorage.getItem("hickey-admin-theme") || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  setTheme(savedTheme);
}
function setTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  localStorage.setItem("hickey-admin-theme", theme);
  const isDark = theme === "dark";
  document.querySelectorAll("#theme-toggle, .theme-toggle-btn").forEach(btn => {
    btn.textContent = isDark ? "☀️ Light" : "🌙 Dark";
  });
}
function toggleTheme() {
  const current = document.documentElement.getAttribute("data-theme") || "light";
  setTheme(current === "dark" ? "light" : "dark");
}
document.querySelectorAll("#theme-toggle, .theme-toggle-btn").forEach(btn => btn.addEventListener("click", toggleTheme));
initTheme();

const saved=sessionStorage.getItem("hickey-admin-token");if(saved)unlock(saved);
