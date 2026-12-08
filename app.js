/* Student Management Portal - shared script (HTML + CSS + JS + localStorage) */
const KEY = "smp_students";
const PROGRAMS = ["BS Cyber Security", "BS Computer Science", "BS Software Engineering", "BS Artificial Intelligence", "BS Information Technology"];
const STATUSES = ["Active", "Inactive", "Graduated"];

const SEED = [
  { roll: "2620101", name: "Ayesha Siddiqui", email: "ayesha.siddiqui@example.com", phone: "0300-1234567", program: "BS Cyber Security", semester: 1, status: "Active", added: 1790000000000 },
  { roll: "2620114", name: "Hamza Raza", email: "hamza.raza@example.com", phone: "0312-7654321", program: "BS Computer Science", semester: 3, status: "Active", added: 1790100000000 },
  { roll: "2520045", name: "Maryam Tariq", email: "maryam.tariq@example.com", phone: "0333-9988776", program: "BS Software Engineering", semester: 5, status: "Active", added: 1790200000000 },
  { roll: "2420032", name: "Usman Qureshi", email: "usman.qureshi@example.com", phone: "0321-4455667", program: "BS Cyber Security", semester: 7, status: "Inactive", added: 1790300000000 },
  { roll: "2220018", name: "Sana Javed", email: "sana.javed@example.com", phone: "0345-1122334", program: "BS Information Technology", semester: 8, status: "Graduated", added: 1790400000000 },
  { roll: "2620150", name: "Bilal Ahmed", email: "bilal.ahmed@example.com", phone: "0301-5566778", program: "BS Artificial Intelligence", semester: 1, status: "Active", added: 1790500000000 }
];

/* ---------- storage ---------- */
function getStudents() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) { /* fall through to seed */ }
  saveStudents(SEED);
  return SEED.slice();
}
function saveStudents(list) {
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) { alert("Could not save data in this browser."); }
}

/* ---------- helpers ---------- */
function esc(s) {
  return String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
function toast(msg) {
  const t = document.createElement("div");
  t.className = "toast";
  t.setAttribute("role", "status");
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2600);
}
function flash(msg) { sessionStorage.setItem("smp_flash", msg); }
function showFlash() {
  const m = sessionStorage.getItem("smp_flash");
  if (m) { sessionStorage.removeItem("smp_flash"); toast(m); }
}

/* ---------- dashboard ---------- */
function initDashboard() {
  const list = getStudents();
  const count = s => list.filter(x => x.status === s).length;
  document.getElementById("sTotal").textContent = list.length;
  document.getElementById("sActive").textContent = count("Active");
  document.getElementById("sInactive").textContent = count("Inactive");
  document.getElementById("sGrad").textContent = count("Graduated");

  const bars = document.getElementById("programBars");
  const max = Math.max(1, ...PROGRAMS.map(p => list.filter(x => x.program === p).length));
  bars.innerHTML = PROGRAMS.map(p => {
    const n = list.filter(x => x.program === p).length;
    return `<div class="bar-row"><span>${esc(p)}</span><div class="bar"><i style="width:${(n / max) * 100}%"></i></div><b>${n}</b></div>`;
  }).join("");

  const recent = list.slice().sort((a, b) => b.added - a.added).slice(0, 5);
  const ul = document.getElementById("recentList");
  ul.innerHTML = recent.length
    ? recent.map(s => `<li><span>${esc(s.name)}<br><small>${esc(s.program)}, semester ${s.semester}</small></span><small>${esc(s.roll)}</small></li>`).join("")
    : `<li class="empty">No students yet. Add the first record.</li>`;
}

/* ---------- students page ---------- */
function initStudents() {
  const body = document.getElementById("tbody");
  const q = document.getElementById("q");
  const fStatus = document.getElementById("fStatus");
  const fProgram = document.getElementById("fProgram");
  const info = document.getElementById("info");
  const dlg = document.getElementById("confirmBox");
  let pendingRoll = null;

  fProgram.innerHTML += PROGRAMS.map(p => `<option>${esc(p)}</option>`).join("");

  function render() {
    const all = getStudents();
    const term = q.value.trim().toLowerCase();
    const rows = all.filter(s =>
      (!term || s.name.toLowerCase().includes(term) || s.roll.includes(term) || s.email.toLowerCase().includes(term)) &&
      (!fStatus.value || s.status === fStatus.value) &&
      (!fProgram.value || s.program === fProgram.value)
    );
    info.textContent = `Showing ${rows.length} of ${all.length} students`;
    body.innerHTML = rows.length ? rows.map(s => `
      <tr>
        <td>${esc(s.roll)}</td>
        <td>${esc(s.name)}<br><small>${esc(s.email)}</small></td>
        <td>${esc(s.program)}</td>
        <td>${s.semester}</td>
        <td><span class="tag ${s.status}">${s.status}</span></td>
        <td class="actions">
          <a class="btn small plain" href="add-student.html?id=${encodeURIComponent(s.roll)}">Edit</a>
          <button class="linkbtn" data-del="${esc(s.roll)}">Delete</button>
        </td>
      </tr>`).join("")
      : `<tr><td colspan="6" class="empty">No student matches these filters.</td></tr>`;
  }

  body.addEventListener("click", e => {
    const roll = e.target.dataset.del;
    if (!roll) return;
    const s = getStudents().find(x => x.roll === roll);
    pendingRoll = roll;
    document.getElementById("confirmText").textContent = `This removes ${s.name} (${s.roll}) from the records.`;
    dlg.showModal();
  });
  document.getElementById("cancelDel").addEventListener("click", () => dlg.close());
  document.getElementById("okDel").addEventListener("click", () => {
    saveStudents(getStudents().filter(x => x.roll !== pendingRoll));
    dlg.close();
    render();
    toast("Student deleted");
  });
  [q, fStatus, fProgram].forEach(el => el.addEventListener("input", render));
  render();
}

/* ---------- add / edit page ---------- */
function initForm() {
  const form = document.getElementById("studentForm");
  const editId = new URLSearchParams(location.search).get("id");
  const list = getStudents();
  const editing = editId ? list.find(s => s.roll === editId) : null;

  document.getElementById("program").innerHTML = PROGRAMS.map(p => `<option>${esc(p)}</option>`).join("");
  document.getElementById("status").innerHTML = STATUSES.map(p => `<option>${p}</option>`).join("");

  if (editing) {
    document.getElementById("formTitle").textContent = "Edit student";
    document.getElementById("formSub").textContent = "Update the details and save.";
    document.getElementById("saveBtn").textContent = "Save changes";
    ["roll", "name", "email", "phone", "program", "semester", "status"].forEach(id => form[id].value = editing[id]);
    form.roll.readOnly = true;
  }

  const rules = {
    roll: v => !/^\d{7}$/.test(v) ? "Registration ID must be exactly 7 digits." :
      (!editing && list.some(s => s.roll === v) ? "This registration ID already exists." : ""),
    name: v => !/^[A-Za-z][A-Za-z .'-]{2,}$/.test(v) ? "Enter a full name using letters only (at least 3 characters)." : "",
    email: v => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? "Enter a valid email address, like name@example.com." : "",
    phone: v => !/^03\d{2}-\d{7}$/.test(v) ? "Use the format 03XX-XXXXXXX." : "",
    semester: v => !(Number(v) >= 1 && Number(v) <= 8) ? "Semester must be between 1 and 8." : ""
  };

  function check(id) {
    const field = form[id].closest(".field");
    const msg = rules[id](form[id].value.trim());
    field.classList.toggle("bad", !!msg);
    field.querySelector(".err").textContent = msg;
    return !msg;
  }
  Object.keys(rules).forEach(id => form[id].addEventListener("blur", () => check(id)));

  form.addEventListener("submit", e => {
    e.preventDefault();
    const ok = Object.keys(rules).map(check).every(Boolean);
    if (!ok) { form.querySelector(".bad input, .bad select").focus(); return; }

    const data = {
      roll: form.roll.value.trim(),
      name: form.name.value.trim(),
      email: form.email.value.trim(),
      phone: form.phone.value.trim(),
      program: form.program.value,
      semester: Number(form.semester.value),
      status: form.status.value
    };
    if (editing) {
      const i = list.findIndex(s => s.roll === editId);
      list[i] = { ...list[i], ...data };
      flash("Changes saved");
    } else {
      list.push({ ...data, added: Date.now() });
      flash("Student added");
    }
    saveStudents(list);
    location.href = "students.html";
  });
}

/* ---------- start ---------- */
document.addEventListener("DOMContentLoaded", () => {
  showFlash();
  const page = document.body.dataset.page;
  if (page === "dashboard") initDashboard();
  if (page === "students") initStudents();
  if (page === "form") initForm();
});
