const STORAGE_KEY = 'inventario_app_items_v1';
let items = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');

const $ = (id) => document.getElementById(id);
const money = (n) => new Intl.NumberFormat('it-IT', { style:'currency', currency:'EUR' }).format(Number(n || 0));
const save = () => localStorage.setItem(STORAGE_KEY, JSON.stringify(items));

function uid(){ return Date.now().toString(36) + Math.random().toString(36).slice(2,8); }
function getForm(){
  return {
    id: $('itemId').value || uid(),
    name: $('name').value.trim(),
    quantity: Number($('quantity').value || 0),
    minStock: Number($('minStock').value || 0),
    category: $('category').value.trim(),
    location: $('location').value.trim(),
    price: Number($('price').value || 0),
    notes: $('notes').value.trim(),
    updatedAt: new Date().toISOString()
  };
}
function fillForm(item){
  $('itemId').value = item.id; $('name').value = item.name; $('quantity').value = item.quantity;
  $('minStock').value = item.minStock; $('category').value = item.category; $('location').value = item.location;
  $('price').value = item.price; $('notes').value = item.notes || '';
  window.scrollTo({top:0, behavior:'smooth'});
}
function resetForm(){ $('itemForm').reset(); $('itemId').value = ''; }
function escapeHtml(str){ return String(str || '').replace(/[&<>'"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c])); }

function render(){
  const q = $('search').value.toLowerCase();
  const filter = $('stockFilter').value;
  const filtered = items.filter(item => {
    const text = `${item.name} ${item.category} ${item.location} ${item.notes}`.toLowerCase();
    const isLow = item.minStock > 0 && item.quantity <= item.minStock;
    return text.includes(q) && (filter === 'all' || isLow);
  });

  $('totalItems').textContent = items.length;
  $('totalQty').textContent = items.reduce((s,i)=>s+Number(i.quantity||0),0);
  $('lowStock').textContent = items.filter(i => i.minStock > 0 && i.quantity <= i.minStock).length;

  $('emptyState').style.display = filtered.length ? 'none' : 'block';
  $('itemsTable').innerHTML = filtered.map(item => {
    const isLow = item.minStock > 0 && item.quantity <= item.minStock;
    return `<tr class="${isLow ? 'low' : ''}">
      <td><strong>${escapeHtml(item.name)}</strong>${isLow ? '<div class="badge">Sotto scorta</div>' : ''}${item.notes ? `<div class="notes">${escapeHtml(item.notes)}</div>` : ''}</td>
      <td>${item.quantity}</td><td>${item.minStock || '-'}</td>
      <td>${escapeHtml(item.category) || '-'}</td><td>${escapeHtml(item.location) || '-'}</td>
      <td>${money(item.price)}</td><td>${money(item.price * item.quantity)}</td>
      <td><div class="row-actions"><button onclick="editItem('${item.id}')">Modifica</button><button class="danger" onclick="deleteItem('${item.id}')">Elimina</button></div></td>
    </tr>`;
  }).join('');
}

window.editItem = (id) => { const item = items.find(i => i.id === id); if(item) fillForm(item); };
window.deleteItem = (id) => { if(confirm('Eliminare questo articolo?')) { items = items.filter(i => i.id !== id); save(); render(); } };

$('itemForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const item = getForm();
  if(!item.name) return alert('Inserisci il nome articolo');
  const index = items.findIndex(i => i.id === item.id);
  if(index >= 0) items[index] = item; else items.unshift(item);
  save(); resetForm(); render();
});
$('resetForm').addEventListener('click', resetForm);
$('search').addEventListener('input', render);
$('stockFilter').addEventListener('change', render);
$('clearAll').addEventListener('click', () => { if(confirm('Svuotare tutto l’inventario?')) { items = []; save(); render(); } });

$('exportCsv').addEventListener('click', () => {
  const headers = ['Nome','Quantita','Scorta minima','Categoria','Posizione','Prezzo unitario','Note','Aggiornato'];
  const rows = items.map(i => [i.name,i.quantity,i.minStock,i.category,i.location,i.price,i.notes,i.updatedAt]);
  const csv = [headers, ...rows].map(r => r.map(v => `"${String(v ?? '').replaceAll('"','""')}"`).join(',')).join('\n');
  const blob = new Blob([csv], {type:'text/csv;charset=utf-8;'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = 'inventario.csv'; a.click(); URL.revokeObjectURL(url);
});

$('importCsv').addEventListener('change', async (e) => {
  const file = e.target.files[0]; if(!file) return;
  const text = await file.text();
  const lines = text.split(/\r?\n/).filter(Boolean).slice(1);
  const imported = lines.map(line => {
    const cols = line.match(/("(?:""|[^"])*"|[^,]+)/g)?.map(x => x.replace(/^"|"$/g,'').replaceAll('""','"')) || [];
    return { id: uid(), name: cols[0] || '', quantity: Number(cols[1]||0), minStock: Number(cols[2]||0), category: cols[3]||'', location: cols[4]||'', price: Number(cols[5]||0), notes: cols[6]||'', updatedAt: new Date().toISOString() };
  }).filter(i => i.name);
  items = [...imported, ...items]; save(); render(); e.target.value = '';
});

render();
