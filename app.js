/* ============================================
   Taskflow — Application Logic
   Modern ES6+ task manager with localStorage
   ============================================ */

(() => {
  'use strict';

  // --- Storage Key ---
  const STORAGE_KEY = 'taskflow_tasks';
  const THEME_KEY = 'taskflow_theme';

  // --- State ---
  let tasks = [];
  let deleteTargetId = null;
  let dragSourceId = null;

  // --- DOM References ---
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  const dom = {
    themeToggle:    $('#themeToggle'),
    addTaskBtn:     $('#addTaskBtn'),
    taskForm:       $('#taskForm'),
    formTitle:      $('#formTitle'),
    editTaskId:     $('#editTaskId'),
    taskTitle:      $('#taskTitle'),
    taskDescription:$('#taskDescription'),
    taskCategory:   $('#taskCategory'),
    taskPriority:   $('#taskPriority'),
    taskDueDate:    $('#taskDueDate'),
    cancelBtn:      $('#cancelBtn'),
    submitBtn:      $('#submitBtn'),
    searchInput:    $('#searchInput'),
    filterCategory: $('#filterCategory'),
    filterPriority: $('#filterPriority'),
    filterStatus:   $('#filterStatus'),
    sortBy:         $('#sortBy'),
    taskList:       $('#taskList'),
    emptyState:     $('#emptyState'),
    emptyTitle:     $('#emptyTitle'),
    emptyMessage:   $('#emptyMessage'),
    deleteModal:    $('#deleteModal'),
    cancelDelete:   $('#cancelDelete'),
    confirmDelete:  $('#confirmDelete'),
    statTotal:      $('#statTotal'),
    statCompleted:  $('#statCompleted'),
    statPending:    $('#statPending'),
    statOverdue:    $('#statOverdue'),
    catWork:        $('#catWork'),
    catPersonal:    $('#catPersonal'),
    catSchool:      $('#catSchool'),
    catHealth:      $('#catHealth'),
    catOther:       $('#catOther'),
  };

  // --- Helpers ---

  /** Generate a unique ID */
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  /** Get today's date string (YYYY-MM-DD) in local time */
  const todayStr = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  /** Check if a task is overdue */
  const isOverdue = (task) => {
    if (!task.dueDate || task.completed) return false;
    return task.dueDate < todayStr();
  };

  /** Format a date string for display */
  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    const [y, m, d] = dateStr.split('-').map(Number);
    const date = new Date(y, m - 1, d);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  /** Priority sort value (higher = more urgent) */
  const priorityValue = (p) => ({ high: 3, medium: 2, low: 1 }[p] || 0);

  /** Escape HTML to prevent XSS */
  const escapeHtml = (str) => {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  };

  // --- Persistence ---

  const saveTasks = () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  };

  const loadTasks = () => {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      tasks = data ? JSON.parse(data) : [];
    } catch {
      tasks = [];
    }
  };

  // --- Theme ---

  const initTheme = () => {
    const saved = localStorage.getItem(THEME_KEY);
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const theme = saved || (prefersDark ? 'dark' : 'light');
    document.documentElement.setAttribute('data-theme', theme);
  };

  const toggleTheme = () => {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem(THEME_KEY, next);
  };

  // --- Statistics ---

  const updateStats = () => {
    const total = tasks.length;
    const completed = tasks.filter(t => t.completed).length;
    const overdue = tasks.filter(t => isOverdue(t)).length;
    const pending = total - completed;

    dom.statTotal.textContent = total;
    dom.statCompleted.textContent = completed;
    dom.statPending.textContent = pending;
    dom.statOverdue.textContent = overdue;

    // Category counts
    const cats = { work: 0, personal: 0, school: 0, health: 0, other: 0 };
    tasks.forEach(t => { cats[t.category] = (cats[t.category] || 0) + 1; });
    dom.catWork.textContent = cats.work;
    dom.catPersonal.textContent = cats.personal;
    dom.catSchool.textContent = cats.school;
    dom.catHealth.textContent = cats.health;
    dom.catOther.textContent = cats.other;
  };

  // --- Filtering & Sorting ---

  const getFilteredTasks = () => {
    const search = dom.searchInput.value.toLowerCase().trim();
    const category = dom.filterCategory.value;
    const priority = dom.filterPriority.value;
    const status = dom.filterStatus.value;
    const sort = dom.sortBy.value;

    let filtered = [...tasks];

    // Search
    if (search) {
      filtered = filtered.filter(t =>
        t.title.toLowerCase().includes(search) ||
        t.description.toLowerCase().includes(search)
      );
    }

    // Category filter
    if (category !== 'all') {
      filtered = filtered.filter(t => t.category === category);
    }

    // Priority filter
    if (priority !== 'all') {
      filtered = filtered.filter(t => t.priority === priority);
    }

    // Status filter
    if (status === 'active') {
      filtered = filtered.filter(t => !t.completed);
    } else if (status === 'completed') {
      filtered = filtered.filter(t => t.completed);
    } else if (status === 'overdue') {
      filtered = filtered.filter(t => isOverdue(t));
    }

    // Sort
    filtered.sort((a, b) => {
      switch (sort) {
        case 'created-desc': return b.createdAt - a.createdAt;
        case 'created-asc': return a.createdAt - b.createdAt;
        case 'due-asc': {
          if (!a.dueDate && !b.dueDate) return 0;
          if (!a.dueDate) return 1;
          if (!b.dueDate) return -1;
          return a.dueDate.localeCompare(b.dueDate);
        }
        case 'due-desc': {
          if (!a.dueDate && !b.dueDate) return 0;
          if (!a.dueDate) return 1;
          if (!b.dueDate) return -1;
          return b.dueDate.localeCompare(a.dueDate);
        }
        case 'priority-desc': return priorityValue(b.priority) - priorityValue(a.priority);
        case 'priority-asc': return priorityValue(a.priority) - priorityValue(b.priority);
        default: return 0;
      }
    });

    return filtered;
  };

  // --- Rendering ---

  const calendarIcon = `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>`;

  const editIcon = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>`;

  const trashIcon = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>`;

  const renderTask = (task) => {
    const overdue = isOverdue(task);
    const classes = [
      'task-card',
      task.completed ? 'completed' : '',
      overdue ? 'overdue' : '',
    ].filter(Boolean).join(' ');

    const dueDateHtml = task.dueDate
      ? `<span class="due-date ${overdue ? 'overdue' : ''}">${calendarIcon} ${formatDate(task.dueDate)}</span>`
      : '';

    return `
      <div class="${classes}" data-id="${task.id}" draggable="true">
        <div class="task-card-header">
          <input
            type="checkbox"
            class="task-checkbox"
            ${task.completed ? 'checked' : ''}
            aria-label="Mark ${escapeHtml(task.title)} as ${task.completed ? 'incomplete' : 'complete'}"
          >
          <div class="task-content">
            <div class="task-title">${escapeHtml(task.title)}</div>
            ${task.description ? `<div class="task-description">${escapeHtml(task.description)}</div>` : ''}
            <div class="task-meta">
              <span class="badge badge-${task.category}">${task.category}</span>
              <span class="priority-dot priority-${task.priority}" title="${task.priority} priority"></span>
              <span class="priority-label">${task.priority.charAt(0).toUpperCase() + task.priority.slice(1)}</span>
              ${dueDateHtml}
            </div>
          </div>
          <div class="task-actions">
            <button class="btn-icon edit-btn" title="Edit task" aria-label="Edit task">${editIcon}</button>
            <button class="btn-icon danger delete-btn" title="Delete task" aria-label="Delete task">${trashIcon}</button>
          </div>
        </div>
      </div>
    `;
  };

  const render = () => {
    const filtered = getFilteredTasks();
    updateStats();

    if (tasks.length === 0) {
      dom.taskList.innerHTML = '';
      dom.emptyState.hidden = false;
      dom.emptyTitle.textContent = 'No tasks yet';
      dom.emptyMessage.textContent = 'Click "New Task" to get started and stay on top of your to-dos.';
      return;
    }

    if (filtered.length === 0) {
      dom.taskList.innerHTML = '';
      dom.emptyState.hidden = false;
      dom.emptyTitle.textContent = 'No matching tasks';
      dom.emptyMessage.textContent = 'Try adjusting your search or filters.';
      return;
    }

    dom.emptyState.hidden = true;
    dom.taskList.innerHTML = filtered.map(renderTask).join('');

    // Re-attach drag listeners
    attachDragListeners();
  };

  // --- CRUD Operations ---

  const addTask = (data) => {
    const task = {
      id: uid(),
      title: data.title.trim(),
      description: data.description.trim(),
      category: data.category,
      priority: data.priority,
      dueDate: data.dueDate || null,
      completed: false,
      createdAt: Date.now(),
    };
    tasks.unshift(task);
    saveTasks();
    render();
  };

  const updateTask = (id, data) => {
    const task = tasks.find(t => t.id === id);
    if (!task) return;
    Object.assign(task, {
      title: data.title.trim(),
      description: data.description.trim(),
      category: data.category,
      priority: data.priority,
      dueDate: data.dueDate || null,
    });
    saveTasks();
    render();
  };

  const deleteTask = (id) => {
    const card = dom.taskList.querySelector(`[data-id="${id}"]`);
    if (card) {
      card.classList.add('removing');
      card.addEventListener('animationend', () => {
        tasks = tasks.filter(t => t.id !== id);
        saveTasks();
        render();
      }, { once: true });
    } else {
      tasks = tasks.filter(t => t.id !== id);
      saveTasks();
      render();
    }
  };

  const toggleComplete = (id) => {
    const task = tasks.find(t => t.id === id);
    if (!task) return;
    task.completed = !task.completed;
    saveTasks();
    render();
  };

  // --- Form Management ---

  const showForm = (editTask = null) => {
    dom.addTaskBtn.hidden = true;
    dom.taskForm.hidden = false;

    if (editTask) {
      dom.formTitle.textContent = 'Edit Task';
      dom.submitBtn.textContent = 'Save Changes';
      dom.editTaskId.value = editTask.id;
      dom.taskTitle.value = editTask.title;
      dom.taskDescription.value = editTask.description;
      dom.taskCategory.value = editTask.category;
      dom.taskPriority.value = editTask.priority;
      dom.taskDueDate.value = editTask.dueDate || '';
    } else {
      dom.formTitle.textContent = 'Add New Task';
      dom.submitBtn.textContent = 'Add Task';
      dom.editTaskId.value = '';
      dom.taskForm.reset();
      dom.taskPriority.value = 'medium';
    }

    dom.taskTitle.focus();
  };

  const hideForm = () => {
    dom.taskForm.hidden = true;
    dom.addTaskBtn.hidden = false;
    dom.editTaskId.value = '';
  };

  // --- Inline Editing ---

  const startInlineEdit = (id) => {
    const task = tasks.find(t => t.id === id);
    if (!task) return;

    const card = dom.taskList.querySelector(`[data-id="${id}"]`);
    if (!card) return;

    const titleEl = card.querySelector('.task-title');
    const descEl = card.querySelector('.task-description');

    // Replace title with input
    const titleInput = document.createElement('input');
    titleInput.type = 'text';
    titleInput.className = 'edit-input';
    titleInput.value = task.title;
    titleInput.maxLength = 120;
    titleEl.replaceWith(titleInput);

    // Replace or create description textarea
    const descTextarea = document.createElement('textarea');
    descTextarea.className = 'edit-textarea';
    descTextarea.value = task.description;
    descTextarea.rows = 2;
    descTextarea.maxLength = 500;
    descTextarea.placeholder = 'Add a description...';

    if (descEl) {
      descEl.replaceWith(descTextarea);
    } else {
      const content = card.querySelector('.task-content');
      const meta = card.querySelector('.task-meta');
      content.insertBefore(descTextarea, meta);
    }

    titleInput.focus();
    titleInput.select();

    // Save on Enter or blur
    const saveEdit = () => {
      const newTitle = titleInput.value.trim();
      if (!newTitle) {
        render(); // Revert if empty
        return;
      }
      task.title = newTitle;
      task.description = descTextarea.value.trim();
      saveTasks();
      render();
    };

    const handleKeydown = (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        saveEdit();
      }
      if (e.key === 'Escape') {
        render(); // Revert
      }
    };

    titleInput.addEventListener('keydown', handleKeydown);
    descTextarea.addEventListener('keydown', handleKeydown);

    // Save when both lose focus
    let blurTimeout;
    const handleBlur = () => {
      blurTimeout = setTimeout(() => {
        // Check if focus moved to the other edit field
        if (document.activeElement === titleInput || document.activeElement === descTextarea) return;
        saveEdit();
      }, 150);
    };

    const handleFocus = () => clearTimeout(blurTimeout);

    titleInput.addEventListener('blur', handleBlur);
    descTextarea.addEventListener('blur', handleBlur);
    titleInput.addEventListener('focus', handleFocus);
    descTextarea.addEventListener('focus', handleFocus);
  };

  // --- Drag & Drop ---

  const attachDragListeners = () => {
    const cards = dom.taskList.querySelectorAll('.task-card');

    cards.forEach(card => {
      card.addEventListener('dragstart', (e) => {
        dragSourceId = card.dataset.id;
        card.classList.add('dragging');
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', card.dataset.id);
      });

      card.addEventListener('dragend', () => {
        card.classList.remove('dragging');
        cards.forEach(c => c.classList.remove('drag-over'));
        dragSourceId = null;
      });

      card.addEventListener('dragover', (e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        card.classList.add('drag-over');
      });

      card.addEventListener('dragleave', () => {
        card.classList.remove('drag-over');
      });

      card.addEventListener('drop', (e) => {
        e.preventDefault();
        card.classList.remove('drag-over');

        const fromId = dragSourceId;
        const toId = card.dataset.id;
        if (!fromId || fromId === toId) return;

        const fromIdx = tasks.findIndex(t => t.id === fromId);
        const toIdx = tasks.findIndex(t => t.id === toId);
        if (fromIdx < 0 || toIdx < 0) return;

        // Move the task in the array
        const [moved] = tasks.splice(fromIdx, 1);
        tasks.splice(toIdx, 0, moved);
        saveTasks();
        render();
      });
    });
  };

  // --- Delete Modal ---

  const showDeleteModal = (id) => {
    deleteTargetId = id;
    dom.deleteModal.hidden = false;
  };

  const hideDeleteModal = () => {
    deleteTargetId = null;
    dom.deleteModal.hidden = true;
  };

  // --- Event Listeners ---

  const init = () => {
    // Load data
    loadTasks();
    initTheme();
    render();

    // Theme toggle
    dom.themeToggle.addEventListener('click', toggleTheme);

    // Add task button
    dom.addTaskBtn.addEventListener('click', () => showForm());

    // Cancel form
    dom.cancelBtn.addEventListener('click', hideForm);

    // Form submit
    dom.taskForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const data = {
        title: dom.taskTitle.value,
        description: dom.taskDescription.value,
        category: dom.taskCategory.value,
        priority: dom.taskPriority.value,
        dueDate: dom.taskDueDate.value,
      };

      const editId = dom.editTaskId.value;
      if (editId) {
        updateTask(editId, data);
      } else {
        addTask(data);
      }

      hideForm();
    });

    // Search & filters — debounced rendering
    let searchTimeout;
    dom.searchInput.addEventListener('input', () => {
      clearTimeout(searchTimeout);
      searchTimeout = setTimeout(render, 200);
    });

    dom.filterCategory.addEventListener('change', render);
    dom.filterPriority.addEventListener('change', render);
    dom.filterStatus.addEventListener('change', render);
    dom.sortBy.addEventListener('change', render);

    // Task list delegation (checkbox, edit, delete)
    dom.taskList.addEventListener('click', (e) => {
      const card = e.target.closest('.task-card');
      if (!card) return;
      const id = card.dataset.id;

      // Checkbox toggle
      if (e.target.classList.contains('task-checkbox')) {
        toggleComplete(id);
        return;
      }

      // Edit button
      if (e.target.closest('.edit-btn')) {
        startInlineEdit(id);
        return;
      }

      // Delete button
      if (e.target.closest('.delete-btn')) {
        showDeleteModal(id);
        return;
      }
    });

    // Delete modal
    dom.cancelDelete.addEventListener('click', hideDeleteModal);
    dom.confirmDelete.addEventListener('click', () => {
      if (deleteTargetId) {
        deleteTask(deleteTargetId);
        hideDeleteModal();
      }
    });

    // Close modal on overlay click
    dom.deleteModal.addEventListener('click', (e) => {
      if (e.target === dom.deleteModal) hideDeleteModal();
    });

    // Keyboard: Escape closes modal or form
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (!dom.deleteModal.hidden) hideDeleteModal();
        else if (!dom.taskForm.hidden) hideForm();
      }
    });
  };

  // --- Boot ---
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
