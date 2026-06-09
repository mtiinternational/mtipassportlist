// Simple single-file app with optional server mode (Node + SQLite)
const LS_KEY = 'mti_passports_v1'
let useServer = false
const SUPABASE_URL = 'https://ntpjekbsoubujazooaco.supabase.co'
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im50cGpla2Jzb3VidWphem9vYWNvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODA5ODYzOTgsImV4cCI6MjA5NjU2MjM5OH0.EO572-cBPZjlx4I7auF823dvjXDSHCDn-tEVRJRdbq4'
const supabaseClient = (typeof window !== 'undefined' && window.supabase)
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null

function isSupabaseReady(){
  return supabaseClient !== null
}

function getId(){
  if(typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID()
  return 'id-' + Date.now().toString(36) + Math.random().toString(36).slice(2)
}

async function checkServer(){
  try{
    const res = await fetch('/api/ping',{cache:'no-store'})
    if(res.ok) { useServer = true } else { useServer = false }
  }catch(e){ useServer = false }
}

// populate country select with a comprehensive list
const countries = [
"Afghanistan","Albania","Algeria","Andorra","Angola","Antigua and Barbuda","Argentina","Armenia","Australia","Austria","Azerbaijan",
"Bahamas","Bahrain","Bangladesh","Barbados","Belarus","Belgium","Belize","Benin","Bhutan","Bolivia","Bosnia and Herzegovina","Botswana","Brazil","Brunei","Bulgaria","Burkina Faso","Burundi",
"Côte d'Ivoire","Cabo Verde","Cambodia","Cameroon","Canada","Central African Republic","Chad","Chile","China","Colombia","Comoros","Congo (Congo-Brazzaville)","Costa Rica","Croatia","Cuba","Cyprus","Czechia",
"Democratic Republic of the Congo","Denmark","Djibouti","Dominica","Dominican Republic","Ecuador","Egypt","El Salvador","Equatorial Guinea","Eritrea","Estonia","Eswatini","Ethiopia",
"Fiji","Finland","France","Gabon","Gambia","Georgia","Germany","Ghana","Greece","Grenada","Guatemala","Guinea","Guinea-Bissau","Guyana",
"Haiti","Honduras","Hungary","Iceland","India","Indonesia","Iran","Iraq","Ireland","Israel","Italy",
"Jamaica","Japan","Jordan",
"Kazakhstan","Kenya","Kiribati","Kosovo","Kuwait","Kyrgyzstan",
"Laos","Latvia","Lebanon","Lesotho","Liberia","Libya","Liechtenstein","Lithuania","Luxembourg",
"Madagascar","Malawi","Malaysia","Maldives","Mali","Malta","Marshall Islands","Mauritania","Mauritius","Mexico","Micronesia","Moldova","Monaco","Mongolia","Montenegro","Morocco","Mozambique","Myanmar",
"Namibia","Nauru","Nepal","Netherlands","New Zealand","Nicaragua","Niger","Nigeria","North Korea","North Macedonia","Norway",
"Oman",
"Pakistan","Palau","Panama","Papua New Guinea","Paraguay","Peru","Philippines","Poland","Portugal",
"Qatar",
"Romania","Russia","Rwanda",
"Saint Kitts and Nevis","Saint Lucia","Saint Vincent and the Grenadines","Samoa","San Marino","Sao Tome and Principe","Saudi Arabia","Senegal","Serbia","Seychelles","Sierra Leone","Singapore","Slovakia","Slovenia","Solomon Islands","Somalia","South Africa","South Korea","South Sudan","Spain","Sri Lanka","Sudan","Suriname","Sweden","Switzerland","Syria",
"Tajikistan","Tanzania","Thailand","Timor-Leste","Togo","Tonga","Trinidad and Tobago","Tunisia","Turkey","Turkmenistan","Tuvalu",
"Uganda","Ukraine","United Arab Emirates","United Kingdom","United States of America","Uruguay","Uzbekistan",
"Vanuatu","Vatican City","Venezuela","Vietnam",
"Yemen","Zambia","Zimbabwe"
]

function populateCountries(){
  const sel = el('country-name')
  if(!sel) return
  sel.innerHTML = '<option value="">-- select country --</option>' + countries.map(c => `<option>${c}</option>`).join('')
}

const views = {
  home: document.getElementById('home-view'),
  form: document.getElementById('form-view'),
  list: document.getElementById('list-view')
}

const el = id => document.getElementById(id)

let passportForm = null
let srInput = null
let editingIndex = null

async function migrateLocalToSupabase(local){
  if(!isSupabaseReady()) return
  const entries = local.map(item => ({
    ...item,
    id: item.id || getId(),
    updated_at: item.updated_at || new Date().toISOString()
  }))
  const { error } = await supabaseClient.from('passports').upsert(entries, { onConflict: 'id' })
  if(error) console.error('Migration error:', error)
}

async function loadData(){
  try{
    if(isSupabaseReady()){
      const { data, error } = await supabaseClient
        .from('passports')
        .select('*')
        .order('created_at', { ascending: true })

      if(error) throw error
      if(Array.isArray(data) && data.length){
        localStorage.setItem(LS_KEY, JSON.stringify(data))
        return data
      }
    }

    const local = JSON.parse(localStorage.getItem(LS_KEY) || '[]')
    if(Array.isArray(local) && local.length){
      if(isSupabaseReady()) await migrateLocalToSupabase(local)
      return local
    }

    return []
  }catch(e){
    console.error('Supabase load failed:', e)
    try{ return JSON.parse(localStorage.getItem(LS_KEY) || '[]') }catch(e){ return [] }
  }
}

async function saveData(arr){
  localStorage.setItem(LS_KEY, JSON.stringify(arr))
  if(!isSupabaseReady()) return
  try{
    const entries = arr.map(item => ({
      ...item,
      id: item.id || getId(),
      updated_at: item.updated_at || new Date().toISOString()
    }))
    const { error } = await supabaseClient.from('passports').upsert(entries, { onConflict: 'id' })
    if(error) throw error
  }catch(e){
    console.error('Supabase save failed:', e)
  }
}

function setView(name){
  Object.values(views).forEach(v => v.classList.add('hidden'))
  views[name].classList.remove('hidden')
  document.getElementById('page-title').textContent = name==='home' ? 'MTI International — Passport Keeper' : (name==='form' ? (editingIndex===null? 'Add New Passport' : 'Edit Passport') : 'Full Passport List')
  if(name==='home') updateSupabaseStatus()
  if(name==='form') updateSr()
  if(name==='list') renderTable()
}

function updateSupabaseStatus(){
  const statusEl = el('supabase-status')
  if(!statusEl) return
  if(isSupabaseReady()){
    statusEl.textContent = 'Supabase সংযুক্ত হয়েছে'
    statusEl.className = 'status-chip status-online'
  } else {
    statusEl.textContent = 'Supabase সংযুক্ত হয়নি (লোকাল মোড)'
    statusEl.className = 'status-chip status-offline'
  }
}

async function updateSr(){
  const arr = await loadData()
  srInput.value = editingIndex===null ? (arr.length + 1) : (editingIndex+1)
}

function updateVisaPosition(){
  const visaSel = el('visa-type')
  const visaPosEl = el('visa-pos')
  if(!visaSel || !visaPosEl) return
  const total = Math.max(0, visaSel.options.length - 1)
  const idx = visaSel.selectedIndex
  if(idx <= 0){ visaPosEl.textContent = ''; return }
  visaPosEl.textContent = `Position: ${idx} of ${total}`
}

async function startEdit(index){
  const arr = await loadData()
  const item = arr[index]
  if(!item) return alert('Record not found')
  editingIndex = index
  el('name').value = item.name
  el('passport-number').value = item.passportNumber
  el('dob').value = item.dob
  el('issue-date').value = item.issueDate
  el('expiry-date').value = item.expiryDate
  el('visa-type').value = item.visaType
  el('country-name').value = item.country
  el('status').value = item.status || ''
  setView('form')
}

async function deleteEntry(index){
  if(!confirm('Are you sure you want to delete this record?')) return
  const arr = await loadData()
  const item = arr[index]
  if(item && item.id && isSupabaseReady()){
    const { error } = await supabaseClient.from('passports').delete().eq('id', item.id)
    if(error) console.error('Supabase delete failed:', error)
  }
  arr.splice(index,1)
  saveData(arr)
  renderTable()
}


function downloadPDF(arr){
  const { jsPDF } = window.jspdf
  if(!jsPDF){ return alert('PDF library not loaded') }
  // explicit A4 landscape
  const doc = new jsPDF({orientation: 'landscape', unit: 'mm', format: 'a4'})

  const pageW = doc.internal.pageSize.getWidth()
  const pageH = doc.internal.pageSize.getHeight()
  const margin = 8
  const startX = margin
  let y = 18
  const lineHeight = 5
  const cellPadding = 2

  // draw page border
  doc.setLineWidth(0.6)
  doc.rect(6, 6, pageW - 12, pageH - 12)

  // title
  doc.setFontSize(12)
  doc.setFont('helvetica','bold')
  doc.text('MTI International — Passport List', startX, y)
  y += 7
  doc.setFontSize(9)
  doc.setFont('helvetica','normal')
  y += 2

  // prepare table columns
  const availW = pageW - margin*2
  const colWidths = [0.04,0.20,0.15,0.09,0.09,0.09,0.12,0.16,0.06].map(p => Math.floor(p * availW))
  const headers = ['SR','Name','Passport No.','DOB','Issue','Expiry','Visa','Country','Status']

  function addPageAndBorder(){
    doc.addPage()
    doc.setLineWidth(0.6)
    doc.rect(6, 6, pageW - 12, pageH - 12)
    y = 18
  }

  function drawHeader(){
    let x = startX
    doc.setFont('helvetica','bold')
    for(let i=0;i<headers.length;i++){
      const w = colWidths[i]
      doc.rect(x-2, y-6, w, lineHeight + cellPadding*2)
      doc.text(doc.splitTextToSize(headers[i], w - cellPadding*2), x + cellPadding - 2, y)
      x += w
    }
    doc.setFont('helvetica','normal')
    y += lineHeight + cellPadding*2 + 2
  }

  drawHeader()

  for(let i=0;i<arr.length;i++){
    const it = arr[i]
    const cells = [String(i+1), it.name||'', it.passportNumber||'', it.dob||'', it.issueDate||'', it.expiryDate||'', it.visaType||'', it.country||'', it.status||'']
    let rowHeight = lineHeight
    for(let c=0;c<cells.length;c++){
      const lines = doc.splitTextToSize(cells[c], colWidths[c] - cellPadding*2)
      rowHeight = Math.max(rowHeight, lines.length * lineHeight)
    }
    if(y + rowHeight + cellPadding*2 > pageH - margin){
      addPageAndBorder()
      drawHeader()
    }
    let x = startX
    for(let c=0;c<cells.length;c++){
      const w = colWidths[c]
      doc.rect(x-2, y-6, w, rowHeight + cellPadding*2)
      const lines = doc.splitTextToSize(cells[c], w - cellPadding*2)
      doc.text(lines, x + cellPadding - 2, y)
      x += w
    }
    y += rowHeight + cellPadding*2 + 2
  }

  doc.save('passports.pdf')
}

function initApp(){
  passportForm = el('passport-form')
  srInput = el('srno')
  document.getElementById('add-btn').addEventListener('click', () => { editingIndex=null; passportForm.reset(); setView('form') })
  document.getElementById('view-btn').addEventListener('click', () => setView('list'))
  document.getElementById('back-from-form').addEventListener('click', () => { editingIndex=null; passportForm.reset(); setView('home') })
  document.getElementById('view-from-form').addEventListener('click', () => setView('list'))
  document.getElementById('back-from-list').addEventListener('click', () => setView('home'))
  document.getElementById('add-from-list').addEventListener('click', () => { editingIndex=null; passportForm.reset(); setView('form') })
  document.getElementById('cancel-save').addEventListener('click', () => { editingIndex=null; passportForm.reset(); setView('home') })

  document.getElementById('download-pdf-home').addEventListener('click', async () => { const arr = await loadData(); downloadPDF(arr) })
  document.getElementById('download-pdf-list').addEventListener('click', async () => { const arr = await loadData(); downloadPDF(arr) })

  // show visa position when selection changes
  const visaSel = el('visa-type')
  if(visaSel) visaSel.addEventListener('change', updateVisaPosition)

  // table delegation for edit/delete
  document.querySelector('#passport-table tbody').addEventListener('click', e => {
    const btn = e.target.closest('button')
    if(!btn) return
    const idx = Number(btn.dataset.index)
    if(btn.classList.contains('edit-btn')) startEdit(idx)
    if(btn.classList.contains('delete-btn')) deleteEntry(idx)
  })

  passportForm.addEventListener('submit', async e => {
    e.preventDefault()
    // basic validation
    if(!el('name').value.trim()) return alert('Name is required')
    if(!el('passport-number').value.trim()) return alert('Passport Number is required')
    if(!el('visa-type').value) return alert('Visa Type is required')
    if(!el('country-name').value) return alert('Country is required')

    const data = await loadData()
    const entry = {
      name: el('name').value.trim(),
      passportNumber: el('passport-number').value.trim(),
      dob: el('dob').value,
      issueDate: el('issue-date').value,
      expiryDate: el('expiry-date').value,
      visaType: el('visa-type').value,
      status: el('status').value,
      country: el('country-name').value,
      updated_at: new Date().toISOString()
    }

    if(editingIndex!==null){
      const existing = data[editingIndex]
      if(existing && existing.id) entry.id = existing.id
      entry.created_at = existing?.created_at || new Date().toISOString()
      data[editingIndex] = entry
    } else {
      entry.id = getId()
      entry.created_at = new Date().toISOString()
      data.push(entry)
    }

    saveData(data)
    passportForm.reset()
    editingIndex = null
    setView('list')
  })
}

document.addEventListener('DOMContentLoaded', async () => {
  initApp()
  await checkServer()
  populateCountries()
  updateVisaPosition()
  setView('home')
})
