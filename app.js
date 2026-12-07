const state = { jobs: [], query: "", city: "" };
const jobsEl = document.querySelector("#jobs");
const searchEl = document.querySelector("#search");
const cityEl = document.querySelector("#city");
const countEl = document.querySelector("#result-count");
const totalEl = document.querySelector("#total-count");
const emptyEl = document.querySelector("#empty");

function normalizeCity(value) {
  const city = String(value || "").trim();
  const aliases = { bangalore: "Bengaluru", gurgaon: "Gurugram", delhi: "New Delhi", "navi mumbai": "Mumbai" };
  return aliases[city.toLowerCase()] || city.replace(/\b\w/g, c => c.toUpperCase());
}
function isFresher(job) {
  const exp = String(job.experience || "").toLowerCase();

  if (exp.includes("fresher") || exp.includes("intern")) return true;

  const numbers = exp.match(/\d+/g);
  if (!numbers) return false;

  const values = numbers.map(Number);

  // For ranges, the maximum experience must be 1 year or less.
  return Math.max(...values) <= 1;
}
function dedupe(jobs) {
  const seen = new Set();
  return jobs.filter(job => {
    const key = [job.company, job.title, normalizeCity(job.city)].map(v => String(v || "").trim().toLowerCase()).join("|");
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
function render() {
  const filtered = state.jobs.filter(job => {
    const matchesQuery = !state.query || job.title.toLowerCase().includes(state.query);
    const matchesCity = !state.city || normalizeCity(job.city) === state.city;
    return matchesQuery && matchesCity;
  }).sort((a,b) => String(b.posted_on).localeCompare(String(a.posted_on)));
  countEl.textContent = `${filtered.length} ${filtered.length === 1 ? "role" : "roles"} found`;
  jobsEl.innerHTML = filtered.map(job => `
    <article class="job-card">
      <div>
        <h3 class="job-title">${escapeHtml(job.title)}</h3>
        <div class="company">${escapeHtml(job.company)}</div>
        <div class="meta"><span class="pill city">${escapeHtml(normalizeCity(job.city))}</span><span class="pill">${escapeHtml(job.experience)}</span><span class="pill">Posted ${escapeHtml(job.posted_on)}</span></div>
      </div>
      <div class="job-side"><span class="posted">EARLY CAREER</span><a class="apply" href="${safeUrl(job.url)}" target="_blank" rel="noopener noreferrer">View role ↗</a></div>
    </article>`).join("");
  emptyEl.hidden = filtered.length > 0;
  jobsEl.hidden = filtered.length === 0;
}
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function safeUrl(value) {
  try { const url = new URL(value); return ["https:","http:"].includes(url.protocol) ? escapeHtml(url.href) : "#"; }
  catch { return "#"; }
}
searchEl.addEventListener("input", event => { state.query = event.target.value.trim().toLowerCase(); render(); });
cityEl.addEventListener("change", event => { state.city = event.target.value; render(); });
document.querySelector("#clear").addEventListener("click", () => {
  state.query = ""; state.city = ""; searchEl.value = ""; cityEl.value = ""; render();
});
fetch("./data/jobs.json").then(response => {
  if (!response.ok) throw new Error("Could not load the job data.");
  return response.json();
}).then(data => {
  state.jobs = dedupe(data.filter(isFresher).map(job => ({...job, city: normalizeCity(job.city)})));
  totalEl.textContent = state.jobs.length;
  [...new Set(state.jobs.map(job => job.city))].sort().forEach(city => {
    const option = document.createElement("option"); option.value = city; option.textContent = city; cityEl.append(option);
  });
  render();
}).catch(() => {
  countEl.textContent = "Job feed unavailable";
  emptyEl.hidden = false;
  emptyEl.querySelector("h3").textContent = "We couldn't load the feed";
  emptyEl.querySelector("p").textContent = "Please run this page from a local server or try again later.";
});
