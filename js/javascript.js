(function(){
  const form = document.getElementById('todoForm');
  const input = document.getElementById('task');
  const dueInput = document.getElementById('dueDate');
  const tbody = document.getElementById('todos');
  const countEl = document.getElementById('count');

  const filtersEl = document.getElementById('filters');
  const deleteAllBtn = document.getElementById('deleteAllBtn');

  const STORAGE_KEY = 'ToDoListAppData_v1';
  let todos = [];
  let currentFilter = 'all'; // 'all' | 'active' | 'completed' | 'date'

  function save(){ localStorage.setItem(STORAGE_KEY, JSON.stringify(todos)); update(); }
  function load(){ try{ todos = JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }catch(e){ todos=[];} update(); }

  // validation: require both task and due date
  function validateInputs(){
    const taskVal = input ? input.value.trim() : '';
    const dueVal = dueInput ? dueInput.value.trim() : '';
    if(!taskVal || !dueVal){
      alert('Failed input: please fill both Task and Due date.');
      if(!taskVal && input) input.focus();
      else if(!dueVal && dueInput) dueInput.focus();
      return false;
    }
    return true;
  }

  function visibleItems(){
    const arr = todos.map((t,i)=>({ t, i }));
    if(currentFilter === 'active') return arr.filter(obj => !obj.t.done);
    if(currentFilter === 'completed') return arr.filter(obj => obj.t.done);
    if(currentFilter === 'date'){
      return arr.slice().sort((a,b)=>{
        const ta = toTimestamp(a.t.due);
        const tb = toTimestamp(b.t.due);
        if(isNaN(ta) && isNaN(tb)) return 0;
        if(isNaN(ta)) return 1;
        if(isNaN(tb)) return -1;
        return ta - tb;
      });
    }
    return arr;
  }

  // helper: convert various date inputs to timestamp (ms)
  function toTimestamp(d){
    if(!d) return NaN;
    // handle YYYY-MM-DD explicitly to avoid timezone shifts
    const isoDateMatch = String(d).match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if(isoDateMatch){
      const y = Number(isoDateMatch[1]);
      const m = Number(isoDateMatch[2]) - 1;
      const day = Number(isoDateMatch[3]);
      return new Date(y, m, day).getTime();
    }
    const parsed = Date.parse(d);
    return isNaN(parsed) ? NaN : parsed;
  }

  // format date as dd/mm/yyyy
  function formatDate(d){
    if(!d) return '-';
    const isoDateMatch = String(d).match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if(isoDateMatch){
      const day = isoDateMatch[3].padStart(2,'0');
      const month = isoDateMatch[2].padStart(2,'0');
      const year = isoDateMatch[1];
      return `${day}/${month}/${year}`;
    }
    // fallback: try to create Date and format using local date parts
    const ts = toTimestamp(d);
    if(isNaN(ts)) return d;
    const dt = new Date(ts);
    const dd = String(dt.getDate()).padStart(2,'0');
    const mm = String(dt.getMonth() + 1).padStart(2,'0');
    const yyyy = dt.getFullYear();
    return `${dd}/${mm}/${yyyy}`;
  }

  function update(){
    tbody.innerHTML = '';
    const items = visibleItems();

    if(items.length === 0){
      const message = todos.length === 0
        ? 'No tasks yet. Add your first task.'
        : (currentFilter === 'all' ? 'No tasks available.' : (currentFilter === 'date' ? 'No tasks with due dates.' : 'No tasks match the selected filter.'));

      const tr = document.createElement('tr');
      const td = document.createElement('td');
      td.colSpan = 4;
      td.className = 'text-center small-muted py-4';
      td.innerHTML = `<div>${message}</div>`;
      tr.appendChild(td);
      tbody.appendChild(tr);

      const remaining0 = todos.filter(t=>!t.done).length;
      if(countEl) countEl.textContent = `${remaining0} item${remaining0===1?'':'s'} left`;

      if(filtersEl){
        filtersEl.querySelectorAll('[data-filter]').forEach(btn=>{
          const f = btn.getAttribute('data-filter');
          if(f === currentFilter){
            btn.classList.remove('btn-outline-secondary');
            btn.classList.add('btn-primary');
          } else {
            btn.classList.remove('btn-primary');
            btn.classList.add('btn-outline-secondary');
          }
        });
      }

      return;
    }

    items.forEach(({t, i})=>{
      const tr = document.createElement('tr');

      const tdTask = document.createElement('td');
      tdTask.textContent = t.text;
      tr.appendChild(tdTask);

      const tdDue = document.createElement('td');
      tdDue.textContent = formatDate(t.due);
      tr.appendChild(tdDue);

      const tdStatus = document.createElement('td');
      const statusBadge = document.createElement('span');
      statusBadge.className = t.done ? 'badge bg-success' : 'badge bg-secondary';
      statusBadge.textContent = t.done ? 'Completed' : 'Active';
      tdStatus.appendChild(statusBadge);
      tr.appendChild(tdStatus);

      const tdActions = document.createElement('td');

      const toggleCb = document.createElement('input');
      toggleCb.type = 'checkbox';
      toggleCb.checked = !!t.done;
      toggleCb.title = 'Mark done';
      toggleCb.className = 'form-check-input';
      toggleCb.style.marginTop = '0.6rem';

      const editBtn = document.createElement('button');
      editBtn.className = 'btn mx-2 btn-danger';
      editBtn.textContent = 'Edit';

      const delBtn = document.createElement('button');
      delBtn.className = 'btn btn-danger';
      delBtn.textContent = 'Delete';

      tdActions.appendChild(toggleCb);
      tdActions.appendChild(editBtn);
      tdActions.appendChild(delBtn);
      tr.appendChild(tdActions);

      tbody.appendChild(tr);

      toggleCb.addEventListener('change', ()=>{
        todos[i].done = toggleCb.checked;
        save();
      });

      delBtn.addEventListener('click', ()=>{
        todos.splice(i,1);
        save();
      });

      editBtn.addEventListener('click', ()=>{
        const newText = prompt('Edit task', t.text);
        if(newText === null) return;
        const newDue = prompt('Edit due date (YYYY-MM-DD)', t.due || '');
        todos[i].text = newText.trim();
        todos[i].due = newDue ? newDue.trim() : '';
        save();
      });
    });

    const remaining = todos.filter(t=>!t.done).length;
    if(countEl) countEl.textContent = `${remaining} item${remaining===1?'':'s'} left`;

    if(!filtersEl) return;
    filtersEl.querySelectorAll('[data-filter]').forEach(btn=>{
      const f = btn.getAttribute('data-filter');
      if(f === currentFilter){
        btn.classList.remove('btn-outline-secondary');
        btn.classList.add('btn-primary');
      } else {
        btn.classList.remove('btn-primary');
        btn.classList.add('btn-outline-secondary');
      }
    });
  }

  form.addEventListener('submit', (e)=>{
    e.preventDefault();
    // validate inputs before adding
    if(!validateInputs()) return;

    const value = input.value.trim();
    const due = dueInput ? dueInput.value : '';
    todos.unshift({text:value, due: due || '', done:false, id:Date.now()});
    input.value = '';
    if(dueInput) dueInput.value = '';
    save();
  });

  if(filtersEl){
    filtersEl.addEventListener('click', (e)=>{
      const btn = e.target.closest('[data-filter]');
      if(!btn) return;
      currentFilter = btn.getAttribute('data-filter');
      update();
    });
  }

  if(deleteAllBtn){
    deleteAllBtn.addEventListener('click', ()=>{
      if(!todos.length) return;
      if(confirm('Delete all tasks?')){ todos = []; save(); }
    });
  }

  load();
})();