// Simple family tree v2 - names only - vertical classic
const STORAGE_KEY = 'silsilah_apandi_parwanto_v2';
let persons = {}; // id -> {id,name,parents:[],spouse,children:[]}

const sampleA = () => {
  const id1 = 'n1'; const id2 = 'n2';
  return {
    [id1]: {id:id1,name:'Apandi Parwanto',parents:[],spouse:id2,children:[]},
    [id2]: {id:id2,name:'Ayu Aga Putri',parents:[],spouse:id1,children:[]}
  };
};

function load() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if(raw){ try{ persons = JSON.parse(raw) }catch(e){ persons = {}; } }
  if(Object.keys(persons).length===0){ persons = sampleA(); save(); }
}

function save(){ localStorage.setItem(STORAGE_KEY, JSON.stringify(persons)); }

function idGen(){ return 'id'+Math.random().toString(36).slice(2,9); }

function roots(){
  // roots = persons without parents OR those listed as top-level (no parents)
  return Object.values(persons).filter(p => !(p.parents && p.parents.length));
}

function getChildren(pid){
  return Object.values(persons).filter(p => (p.parents||[]).includes(pid));
}

function render(){
  const area = document.getElementById('treeArea');
  area.innerHTML='';
  const rts = roots();
  if(rts.length===0){ area.innerHTML='<div class="note">Belum ada data.</div>'; return; }
  // For each root, render node and descendants
  rts.forEach(root => {
    const rootEl = document.createElement('div'); rootEl.className='root';
    const pair = renderPair(root);
    rootEl.appendChild(pair);
    const down = renderDescendants(root);
    if(down) rootEl.appendChild(down);
    area.appendChild(rootEl);
  });
}

function renderPair(person){
  const wrapper = document.createElement('div'); wrapper.className='pair';
  const card = makeCard(person);
  wrapper.appendChild(card);
  // spouse on right if exists and not already rendered as root
  if(person.spouse && persons[person.spouse]){
    const sp = persons[person.spouse];
    const card2 = makeCard(sp);
    wrapper.appendChild(card2);
  }
  return wrapper;
}

function makeCard(p){
  const c = document.createElement('div'); c.className='card';
  const name = document.createElement('div'); name.className='name'; name.textContent=p.name;
  c.appendChild(name);
  const actions = document.createElement('div'); actions.style.marginTop='8px'; actions.style.fontSize='12px';
  const btnAddChild = mk('button','Tambah Anak'); btnAddChild.onclick = ()=>openModal('child_of', p.id);
  const btnAddParent = mk('button','Tambah Orang Tua'); btnAddParent.onclick = ()=>openModal('parent_of', p.id);
  const btnAddSp = mk('button','Tambah Pasangan'); btnAddSp.onclick = ()=>openModal('spouse_of', p.id);
  const btnEdit = mk('button','Edit'); btnEdit.onclick = ()=>openModal('edit', p.id);
  const btnDel = mk('button','Hapus'); btnDel.onclick = ()=>{ if(confirm('Hapus anggota ini?')){ deletePerson(p.id);} };
  [btnAddChild, btnAddParent, btnAddSp, btnEdit, btnDel].forEach(b=>{ b.className='small-action'; actions.appendChild(b); });
  c.appendChild(actions);
  return c;
}

function mk(tag, text){ const e=document.createElement(tag); e.textContent=text; return e; }

function renderDescendants(person){
  const children = getChildren(person.id);
  if(children.length===0) return null;
  const cont = document.createElement('div'); cont.className='children';
  children.forEach(ch => {
    // render child with its own pair and descendants
    const node = document.createElement('div'); node.className='root'; // reuse style
    node.appendChild(renderPair(ch));
    const sub = renderDescendants(ch);
    if(sub) node.appendChild(sub);
    cont.appendChild(node);
  });
  return cont;
}

/* CRUD helpers */
function addPerson(name){
  const nid = idGen();
  persons[nid] = {id:nid,name:name,parents:[],spouse:'',children:[]};
  return nid;
}

function linkChild(parentId, childId){
  if(!persons[parentId]||!persons[childId]) return;
  persons[childId].parents = persons[childId].parents || [];
  if(!persons[childId].parents.includes(parentId)) persons[childId].parents.push(parentId);
  persons[parentId].children = persons[parentId].children || [];
  if(!persons[parentId].children.includes(childId)) persons[parentId].children.push(childId);
}

function unlinkParent(parentId, childId){
  if(persons[childId]) persons[childId].parents = (persons[childId].parents||[]).filter(x=>x!==parentId);
  if(persons[parentId]) persons[parentId].children = (persons[parentId].children||[]).filter(x=>x!==childId);
}

function setSpouse(a,b){
  if(!a||!b) return;
  persons[a].spouse = b;
  persons[b].spouse = a;
}

/* delete person */
function deletePerson(id){
  // remove from parents/children/spouse links
  Object.values(persons).forEach(p=>{
    p.parents = (p.parents||[]).filter(x=>x!==id);
    p.children = (p.children||[]).filter(x=>x!==id);
    if(p.spouse===id) p.spouse='';
  });
  delete persons[id];
  save(); render();
}

/* Modal & form */
const modal = document.getElementById('modal');
const form = document.getElementById('personForm');
const personIdInput = document.getElementById('personId');
const nameInput = document.getElementById('name');
const relationType = document.getElementById('relationType');
const relationSelectWrap = document.getElementById('relationSelectWrap');
const relationSelect = document.getElementById('relationSelect');
const modalTitle = document.getElementById('modalTitle');

function openModal(mode, relatedId){
  modal.classList.remove('hidden');
  relationSelectWrap.classList.add('hidden');
  personIdInput.value='';
  nameInput.value='';
  relationType.value='';
  relationSelect.innerHTML='';
  if(mode==='edit'){
    modalTitle.textContent='Edit Anggota';
    const p = persons[relatedId];
    if(!p) return;
    personIdInput.value = p.id;
    nameInput.value = p.name;
  } else {
    modalTitle.textContent='Tambah Anggota';
    if(mode==='child_of' || mode==='parent_of' || mode==='spouse_of'){
      relationType.value = mode;
      // populate select with persons
      Object.values(persons).forEach(pp=>{
        const opt = document.createElement('option'); opt.value=pp.id; opt.textContent=pp.name;
        relationSelect.appendChild(opt);
      });
      if(relatedId){
        // try preselect relatedId
        relationSelect.value = relatedId;
      }
      relationSelectWrap.classList.remove('hidden');
    }
  }
}

document.getElementById('btnCancel').addEventListener('click', ()=>{ modal.classList.add('hidden'); });
document.getElementById('btnAdd').addEventListener('click', ()=>openModal('',''));

form.addEventListener('submit', (e)=>{
  e.preventDefault();
  const id = personIdInput.value.trim();
  const name = nameInput.value.trim();
  const rtype = relationType.value;
  const related = relationSelect.value;
  if(!name){ alert('Nama harus diisi'); return; }
  if(id){ // edit
    persons[id].name = name;
  } else {
    const nid = addPerson(name);
    if(rtype==='child_of' && related){ linkChild(related, nid); }
    if(rtype==='parent_of' && related){ linkChild(nid, related); }
    if(rtype==='spouse_of' && related){ setSpouse(nid, related); }
  }
  save(); render(); modal.classList.add('hidden');
});

document.getElementById('btnExport').addEventListener('click', ()=>{
  const data = JSON.stringify(persons, null, 2);
  const blob = new Blob([data], {type:'application/json'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href=url; a.download='silsilah_apandi_parwanto.json'; a.click();
  URL.revokeObjectURL(url);
});

document.getElementById('fileImport').addEventListener('change', (e)=>{
  const f = e.target.files[0]; if(!f) return;
  const reader = new FileReader();
  reader.onload = ev => {
    try{
      const parsed = JSON.parse(ev.target.result);
      if(typeof parsed==='object'){ persons = parsed; save(); render(); alert('Import berhasil'); }
      else alert('Format file tidak valid');
    }catch(err){ alert('Gagal import: '+err.message); }
  };
  reader.readAsText(f);
  e.target.value = null;
});

document.getElementById('btnReset').addEventListener('click', ()=>{
  if(confirm('Reset data lokal?')){ localStorage.removeItem(STORAGE_KEY); persons={}; load(); render(); }
});

// small styling for action buttons inside cards
const style = document.createElement('style');
style.textContent = '.small-action{margin-right:6px;padding:6px 8px;border-radius:6px;border:1px solid #e6e6e6;background:#f6f6f6;cursor:pointer;font-size:12px}';
document.head.appendChild(style);

load();
render();
