let cards = JSON.parse(localStorage.getItem('kanban-cards') || '[]');
let cardId = parseInt(localStorage.getItem('kanban-next-id') || '1');

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function saveData() {
    localStorage.setItem('kanban-cards', JSON.stringify(cards));
    localStorage.setItem('kanban-next-id', cardId.toString());
}

let currentStatus = '';

function addCard(status) {
    currentStatus = status;
    document.getElementById('modal').classList.add('show');
    setTimeout(() => document.getElementById('cardTitle').focus(), 100);
    updateCharCounters();
    updateSaveButton();
}

function closeModal() {
    document.getElementById('modal').classList.remove('show');
    document.getElementById('cardTitle').value = '';
    document.getElementById('cardDescription').value = '';
    updateCharCounters();
    updateSaveButton();
}

function updateCharCounters() {
    const title = document.getElementById('cardTitle').value;
    const desc = document.getElementById('cardDescription').value;
    
    const titleCounter = document.getElementById('titleCounter');
    const descCounter = document.getElementById('descCounter');
    
    titleCounter.textContent = title.length;
    descCounter.textContent = desc.length;
    
    titleCounter.parentElement.classList.toggle('warning', title.length > 80);
    descCounter.parentElement.classList.toggle('warning', desc.length > 400);
}

function updateSaveButton() {
    const title = document.getElementById('cardTitle').value.trim();
    const saveBtn = document.getElementById('saveBtn');
    saveBtn.disabled = !title;
}

function saveCard() {
    const title = document.getElementById('cardTitle').value.trim();
    const description = document.getElementById('cardDescription').value.trim();
    if (!title) return;
    
    const card = { id: cardId++, title, description, status: currentStatus };
    cards.push(card);
    saveData();
    renderCards();
    closeModal();
    
    // Анимация появления
    setTimeout(() => {
        const newCard = document.querySelector(`[data-id="${card.id}"]`);
        if (newCard) {
            newCard.style.transform = 'scale(0) translateY(20px)';
            newCard.style.opacity = '0';
            setTimeout(() => {
                newCard.style.transition = 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)';
                newCard.style.transform = 'scale(1) translateY(0)';
                newCard.style.opacity = '1';
            }, 10);
        }
    }, 10);
}

function deleteCard(id) {
    cards = cards.filter(c => c.id !== id);
    saveData();
    renderCards();
}

function renderCards() {
    const colors = ['#e2e8f0', '#fbb6ce', '#bee3f8', '#c6f6d5', '#fed7c3'];
    
    ['todo', 'progress', 'done'].forEach(status => {
        const container = document.getElementById(status);
        container.innerHTML = '';
        
        cards.filter(c => c.status === status).forEach((card, index) => {
            const div = document.createElement('div');
            div.className = 'card';
            div.draggable = true;
            div.dataset.id = card.id;
            div.style.borderLeftColor = colors[card.id % colors.length];
            div.innerHTML = `
                <button class="delete-btn" onclick="deleteCard(${card.id})">×</button>
                <div class="card-title" onclick="viewCard(${card.id})">${escapeHtml(card.title)}</div>
            `;
            div.onclick = e => {
                if (!e.target.classList.contains('delete-btn')) viewCard(card.id);
            };
            container.appendChild(div);
        });
    });
    
    setupDragDrop();
}

function setupDragDrop() {
    document.querySelectorAll('.card').forEach(card => {
        card.ondragstart = e => {
            e.dataTransfer.setData('text/plain', card.dataset.id);
            card.classList.add('dragging');
        };
        card.ondragend = () => card.classList.remove('dragging');
    });
    
    document.querySelectorAll('.cards').forEach(container => {
        container.ondragover = e => {
            e.preventDefault();
            container.parentElement.classList.add('drag-over');
        };
        container.ondragleave = () => container.parentElement.classList.remove('drag-over');
        container.ondrop = e => {
            e.preventDefault();
            const cardId = parseInt(e.dataTransfer.getData('text/plain'));
            const newStatus = container.id;
            
            const card = cards.find(c => c.id === cardId);
            if (card) {
                card.status = newStatus;
                saveData();
                renderCards();
            }
            container.parentElement.classList.remove('drag-over');
        };
    });
}

document.getElementById('search').oninput = e => {
    const query = e.target.value.toLowerCase();
    document.querySelectorAll('.card').forEach(card => {
        const text = card.textContent.toLowerCase();
        card.classList.toggle('hidden', query && !text.includes(query));
    });
};

let currentViewCard = null;

function viewCard(id) {
    const card = cards.find(c => c.id === id);
    if (!card) return;
    
    currentViewCard = card;
    document.getElementById('viewTitle').textContent = card.title;
    const descEl = document.getElementById('viewDescription');
    descEl.textContent = card.description || '';
    
    // Обновляем статус
    const statusEl = document.getElementById('cardStatus');
    const statusMap = {
        'todo': { text: 'К выполнению', class: 'status-todo' },
        'progress': { text: 'В работе', class: 'status-progress' },
        'done': { text: 'Выполнено', class: 'status-done' }
    };
    const status = statusMap[card.status];
    statusEl.textContent = status.text;
    statusEl.className = `card-status ${status.class}`;
    
    // Обновляем кнопки
    ['moveToTodo', 'moveToProgress', 'moveToDone'].forEach(id => {
        document.getElementById(id).classList.remove('current');
    });
    
    const currentBtn = {
        'todo': 'moveToTodo',
        'progress': 'moveToProgress', 
        'done': 'moveToDone'
    }[card.status];
    document.getElementById(currentBtn).classList.add('current');
    
    document.getElementById('viewModal').classList.add('show');
}

function closeViewModal() {
    document.getElementById('viewModal').classList.remove('show');
    currentViewCard = null;
}

function moveCard(newStatus) {
    if (!currentViewCard || currentViewCard.status === newStatus) return;
    
    currentViewCard.status = newStatus;
    saveData();
    renderCards();
    closeViewModal();
}

// Обработчики для счетчиков символов
document.getElementById('cardTitle').oninput = () => {
    updateCharCounters();
    updateSaveButton();
};
document.getElementById('cardDescription').oninput = updateCharCounters;

// Закрытие модальных окон
document.getElementById('modal').onclick = e => {
    if (e.target.classList.contains('modal-backdrop')) closeModal();
};
document.getElementById('viewModal').onclick = e => {
    if (e.target.classList.contains('modal-backdrop')) closeViewModal();
};

// Закрытие по Escape
document.onkeydown = e => {
    if (e.key === 'Escape') {
        closeModal();
        closeViewModal();
    }
    if (e.key === 'Enter' && e.ctrlKey && document.getElementById('modal').classList.contains('show')) {
        saveCard();
    }
};

renderCards();