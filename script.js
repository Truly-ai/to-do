// ——— storage helpers ———
const STORAGE_KEY = "cuteTodoTasks_v1";
const load = () => JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
const save = (tasks) => localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));

// ——— elements ———
const form = document.getElementById("taskForm");
const titleInput = document.getElementById("taskTitle");
const dateInput = document.getElementById("taskDate");
const groupsEl = document.getElementById("groups");
const clearDoneBtn = document.getElementById("clearDone");
const exportBtn = document.getElementById("exportJson");
const progressFill = document.getElementById("progressFill");
const progressText = document.getElementById("progressText");
const filterButtons = [...document.querySelectorAll(".filters button")];
const celebrate = document.getElementById("celebrate");

let tasks = load();
let filter = "all";

// ——— utilities ———
const todayStr = () => new Date().toISOString().slice(0,10);

function prettyDate(d){
  const dt = new Date(d + "T00:00:00");
  const opts = { weekday: "short", month: "short", day: "numeric" };
  return isNaN(dt) ? "No date" : dt.toLocaleDateString(undefined, opts);
}

function uid(){ return Math.random().toString(36).slice(2,10); }

function celebrateHearts(x, y){
  for(let i=0;i<8;i++){
    const h = document.createElement("div");
    h.className = "heart";
    h.style.left = (x + (Math.random()*40-20)) + "px";
    h.style.top  = (y + (Math.random()*20-10)) + "px";
    h.style.background = Math.random() > .5 ? "var(--accent)" : "var(--accent-2)";
    celebrate.appendChild(h);
    setTimeout(()=> h.remove(), 900);
  }
}

// ——— rendering ———
function getFiltered(){
  const t = todayStr();
  switch(filter){
    case "today": return tasks.filter(k=>k.date===t && !k.deleted);
    case "upcoming": return tasks.filter(k=>k.date && k.date>t && !k.deleted && !k.done);
    case "done": return tasks.filter(k=>k.done && !k.deleted);
    default: return tasks.filter(k=>!k.deleted);
  }
}

function groupByDate(list){
  const map = new Map();
  list.forEach(item=>{
    const key = item.date || "nodate";
    if(!map.has(key)) map.set(key, []);
    map.get(key).push(item);
  });
  // sort dates ascending, with "nodate" last
  const keys = [...map.keys()].sort((a,b)=>{
    if(a==="nodate") return 1;
    if(b==="nodate") return -1;
    return a.localeCompare(b);
  });
  return keys.map(k=>({ key:k, items: map.get(k) }));
}

function updateProgress(){
  const active = tasks.filter(t=>!t.deleted);
  const total = active.length;
  const done = active.filter(t=>t.done).length;
  const pct = total ? Math.round((done/total)*100) : 0;
  progressFill.style.width = pct + "%";
  progressText.textContent = `${done} / ${total} done`;
}

function render(){
  groupsEl.innerHTML = "";
  const filtered = getFiltered();
  const groups = groupByDate(filtered);

  if(groups.length===0){
    groupsEl.innerHTML = `<div class="group"><h3>Nothing here yet ✨</h3>
      <div class="task" style="opacity:.7">Add your first task above.</div></div>`;
    updateProgress();
    return;
  }

  for(const g of groups){
    const group = document.createElement("div");
    group.className = "group";

    const title = document.createElement("h3");
    title.textContent = g.key==="nodate" ? "Someday" : prettyDate(g.key);
    group.appendChild(title);

    // sort: not-done first, then by createdAt
    g.items.sort((a,b)=> (a.done===b.done ? (a.createdAt||0)-(b.createdAt||0) : (a.done?1:-1)));

    for(const item of g.items){
      const row = document.createElement("div");
      row.className = "task" + (item.done ? " done" : "");
      row.dataset.id = item.id;

      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.checked = item.done;
      cb.addEventListener("change", (e)=>{
        item.done = e.target.checked;
        save(tasks);
        render();
        // hearts celebration at cursor
        const { clientX:x, clientY:y } = (e instanceof PointerEvent ? e : {clientX: innerWidth/2, clientY: innerHeight/2});
        if(item.done) celebrateHearts(x, y);
      });

      const span = document.createElement("div");
      span.className = "title";
      span.textContent = item.title;

      const badge = document.createElement("span");
      badge.className = "badge";
      badge.textContent = item.date ? prettyDate(item.date) : "Someday";

      const del = document.createElement("button");
      del.className = "icon-btn";
      del.setAttribute("aria-label","Delete task");
      del.textContent = "🗑️";
      del.addEventListener("click", ()=>{
        item.deleted = true;
        save(tasks);
        render();
      });

      row.append(cb, span, badge, del);
      group.appendChild(row);
    }

    groupsEl.appendChild(group);
  }

  updateProgress();
}

// ——— events ———
form.addEventListener("submit", (e)=>{
  e.preventDefault();
  const title = titleInput.value.trim();
  const date = dateInput.value; // can be ""
  if(!title){ titleInput.focus(); return; }
  tasks.push({
    id: uid(),
    title,
    date: date || "",
    done: false,
    deleted: false,
    createdAt: Date.now()
  });
  save(tasks);
  titleInput.value = "";
  // optional: auto-fill today if empty
  if(!date) dateInput.value = todayStr();
  render();
});

clearDoneBtn.addEventListener("click", ()=>{
  tasks = tasks.filter(t=>!t.done || t.deleted===false).map(t=> (t.done ? {...t, deleted:true} : t));
  save(tasks);
  render();
});

exportBtn.addEventListener("click", ()=>{
  const data = JSON.stringify(tasks.filter(t=>!t.deleted), null, 2);
  const blob = new Blob([data], {type:"application/json"});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "cute_todo_export.json";
  a.click();
  URL.revokeObjectURL(url);
});

filterButtons.forEach(btn=>{
  btn.addEventListener("click", ()=>{
    filterButtons.forEach(b=>b.classList.remove("active"));
    btn.classList.add("active");
    filter = btn.dataset.filter;
    render();
  });
});

// set default date to today for convenience
dateInput.value = todayStr();

// initial render
render();
