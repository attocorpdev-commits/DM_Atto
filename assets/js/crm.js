// ========== CRM KANBAN FUNCTIONS ==========

let columnCount = 0;

async function loadKanbanColumns() {
    try {
        const userId = sessionStorage.getItem('userId');

        const { data, error } = await supabase
            .from('colunas_kanban')
            .select('*')
            .eq('user_id', userId)
            .order('ordem', { ascending: true });

        if (error) throw error;

        const container = document.getElementById('columnsContainer');
        container.innerHTML = '';
        columnCount = 0;

        if (Array.isArray(data) && data.length > 0) {
            data.forEach((col) => {
                createColumnItem(
                    col.id,
                    col.nome,
                    col.cor || '#667eea',
                    col.ordem,
                    col.status || 'active'
                );
            });
        } else {
            createColumnItem(null, '', '#667eea', 1, 'active');
        }

        initializeColumnDragAndDrop();

    } catch (error) {
        console.error('Erro ao carregar colunas:', error);
        createColumnItem(null, '', '#667eea', 1, 'active');
    }
}

// Adiciona nova coluna
function addNewColumn() {
    const nextOrder = document.querySelectorAll('.column-item').length + 1;
    createColumnItem(null, '', '#667eea', nextOrder, 'active');
}

// Cria item de coluna
function createColumnItem(id, nome = '', cor = '#667eea', ordem = 1, status = 'active') {
    columnCount++;
    const container = document.getElementById('columnsContainer');

    const isActive = status === 'active';
    const statusText = isActive ? 'Ativo' : 'Inativo';
    const statusClass = isActive ? 'active' : 'inactive';

    const newColumn = document.createElement('div');
    newColumn.className = `column-item ${!isActive ? 'inactive' : ''}`;
    newColumn.setAttribute('data-id', id || '');
    newColumn.setAttribute('data-order', ordem);
    newColumn.setAttribute('draggable', 'true');
    newColumn.style.animation = 'fadeIn 0.5s ease-out';
    newColumn.innerHTML = `
        <div class="column-item-header">
            <div style="display: flex; align-items: center; gap: 10px;">
                <div class="drag-handle" title="Arrastar para reordenar"><i class="ph ph-dots-six-vertical"></i></div>
                <span class="column-number">Coluna #${ordem}</span>
                ${id ? `<span class="status-badge ${statusClass}">${statusText}</span>` : ''}
            </div>
            ${!id ? `<button class="btn-remove" onclick="cancelNewColumn(this)"><i class="ph ph-x"></i> Cancelar</button>` : ''}
        </div>
        
        <div class="column-form-group">
            <label>Nome da Coluna</label>
            <input 
                type="text" 
                class="column-name-input" 
                placeholder="Ex: Novos Leads, Em Atendimento, Fechados"
                value="${nome || ''}"
            >
        </div>
        
        <div class="column-form-group">
            <label>Cor da Coluna</label>
            <div style="display: flex; gap: 10px; align-items: center;">
                <input 
                    type="color" 
                    class="column-color-input" 
                    value="${cor}"
                    style="width: 60px; height: 40px; border: 2px solid #e0e0e0; border-radius: 8px; cursor: pointer;"
                >
                <input 
                    type="text" 
                    name="color"
                    class="column-color-text" 
                    value="${cor}"
                    placeholder="#667eea"
                    style="flex: 1;"
                    readonly
                >
            </div>
            <div class="help-text">
                Escolha uma cor para identificar esta coluna no Kanban
            </div>
        </div>
        
        <div class="column-actions">
            <button class="btn-save-column" onclick="saveColumn(this)">
                ${id ? 'Atualizar' : 'Salvar'}
            </button>
            ${id ? `
                <button class="btn-deactivate ${isActive ? '' : 'active'}" onclick="toggleColumn(this)">
                    ${isActive ? 'Desativar' : 'Ativar'}
                </button>
                <button class="btn-delete" onclick="deleteColumn(this)">Deletar</button>
            ` : ''}
        </div>
    `;

    container.appendChild(newColumn);

    // Sincroniza cor entre input color e text
    const colorInput = newColumn.querySelector('.column-color-input');
    const colorText = newColumn.querySelector('.column-color-text');

    colorInput.addEventListener('input', function () {
        colorText.value = this.value;
    });

    //console.log('Coluna criada:', { id, nome, cor, ordem, status });
}

// Inicializa Drag and Drop para reordenar colunas
function initializeColumnDragAndDrop() {
    const container = document.getElementById('columnsContainer');

    if (!container) return;

    let draggedColumn = null;

    // Adiciona eventos aos itens existentes
    const items = container.querySelectorAll('.column-item');
    items.forEach(item => {
        item.addEventListener('dragstart', handleColumnDragStart);
        item.addEventListener('dragend', handleColumnDragEnd);
    });

    container.addEventListener('dragover', handleColumnDragOver);
    container.addEventListener('drop', handleColumnDrop);
}

function handleColumnDragStart(e) {
    draggedColumn = this;
    this.style.opacity = '0.5';
    e.dataTransfer.effectAllowed = 'move';
}

function handleColumnDragEnd(e) {
    this.style.opacity = '1';

    // Remove a classe dragging de todos os itens
    document.querySelectorAll('.column-item').forEach(item => {
        item.classList.remove('dragging');
    });
}

function handleColumnDragOver(e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';

    const afterElement = getColumnAfterElement(e.clientY);
    const container = document.getElementById('columnsContainer');

    if (afterElement == null) {
        container.appendChild(draggedColumn);
    } else {
        container.insertBefore(draggedColumn, afterElement);
    }
}

function handleColumnDrop(e) {
    e.preventDefault();
    updateColumnNumbers();
    saveColumnOrder();
}

function getColumnAfterElement(y) {
    const container = document.getElementById('columnsContainer');
    const draggableElements = [...container.querySelectorAll('.column-item:not([style*="opacity: 0.5"])')];

    return draggableElements.reduce((closest, child) => {
        const box = child.getBoundingClientRect();
        const offset = y - box.top - box.height / 2;

        if (offset < 0 && offset > closest.offset) {
            return { offset: offset, element: child };
        } else {
            return closest;
        }
    }, { offset: Number.NEGATIVE_INFINITY }).element;
}

// Cancela nova coluna
function cancelNewColumn(button) {
    const columnItem = button.closest('.column-item');
    const nameInput = columnItem.querySelector('.column-name-input').value.trim();

    if (nameInput) {
        if (!confirm('Deseja descartar as alterações?')) {
            return;
        }
    }

    columnItem.style.animation = 'fadeOut 0.3s ease-out';
    setTimeout(() => {
        columnItem.remove();
        updateColumnNumbers();
    }, 300);
}

// Atualiza numeração das colunas
function updateColumnNumbers() {
    const columns = document.querySelectorAll('.column-item');
    columnCount = 0;
    columns.forEach((item, index) => {
        columnCount++;
        const numberSpan = item.querySelector('.column-number');
        numberSpan.textContent = `Coluna #${columnCount}`;
        item.setAttribute('data-order', columnCount);
    });
}

// Salva coluna
async function saveColumn(button) {
    if (blockIfDemo()) return;

    const columnItem = button.closest('.column-item');
    const nameInput = columnItem.querySelector('.column-name-input').value.trim();
    const colorInput = columnItem.querySelector('.column-color-input').value;
    const ordem = columnItem.getAttribute('data-order');
    const columnId = columnItem.getAttribute('data-id');
    const userId = sessionStorage.getItem('userId');

    if (!nameInput) {
        showNotification('Por favor, preencha o nome da coluna', 'warning');
        return;
    }

    button.textContent = 'Salvando...';
    button.disabled = true;

    try {
        if (columnId) {
            // Atualizar coluna existente
            const { error } = await supabase
                .from('colunas_kanban')
                .update({
                    nome: nameInput,
                    cor: colorInput,
                    ordem: parseInt(ordem)
                })
                .eq('id', columnId)
                .eq('user_id', userId);

            if (error) throw error;
        } else {
            // Criar nova coluna
            const { error } = await supabase
                .from('colunas_kanban')
                .insert({
                    user_id: userId,
                    nome: nameInput,
                    cor: colorInput,
                    ordem: parseInt(ordem),
                    status: 'active'
                });

            if (error) throw error;
        }

        showNotification('Coluna salva com sucesso!', 'success');
        await loadKanbanColumns();

        // Atualiza o Kanban se estiver visível
        if (document.getElementById('kanbanBoard')) {
            await renderKanbanBoard();
        }

    } catch (error) {
        console.error('Erro ao salvar coluna:', error);
        showNotification('Erro ao conectar com o servidor. Tente novamente.', 'error');
    } finally {
        button.textContent = columnId ? 'Atualizar' : 'Salvar';
        button.disabled = false;
    }
}

// Ativar/Desativar coluna
async function toggleColumn(button) {
    if (blockIfDemo()) return;

    const columnItem = button.closest('.column-item');
    const columnId = columnItem.getAttribute('data-id');
    const userId = sessionStorage.getItem('userId');
    const isActive = !columnItem.classList.contains('inactive');

    const newStatus = isActive ? 'inactive' : 'active';

    button.textContent = isActive ? 'Desativando...' : 'Ativando...';
    button.disabled = true;

    try {
        const { error } = await supabase
            .from('colunas_kanban')
            .update({ status: newStatus })
            .eq('id', columnId)
            .eq('user_id', userId);

        if (error) throw error;

        await loadKanbanColumns();
        showNotification('Status alterado com sucesso!', 'success');

        if (document.getElementById('kanbanBoard')) {
            await renderKanbanBoard();
        }

    } catch (error) {
        console.error('Erro ao alterar status:', error);
        showNotification('Erro ao conectar com o servidor. Tente novamente.', 'error');
    } finally {
        button.disabled = false;
    }
}

// Deletar coluna
async function deleteColumn(button) {
    if (blockIfDemo('Você não pode deletar colunas no modo demonstração')) return;

    if (!confirm('Tem certeza que deseja deletar esta coluna? Todos os cards desta coluna serão perdidos.')) {
        return;
    }

    const columnItem = button.closest('.column-item');
    const columnId = columnItem.getAttribute('data-id');
    const userId = sessionStorage.getItem('userId');

    button.textContent = 'Deletando...';
    button.disabled = true;

    try {
        const { error } = await supabase
            .from('colunas_kanban')
            .delete()
            .eq('id', columnId)
            .eq('user_id', userId);

        if (error) throw error;

        columnItem.style.animation = 'fadeOut 0.3s ease-out';
        setTimeout(() => {
            columnItem.remove();
            updateColumnNumbers();
        }, 300);
        showNotification('Coluna deletada com sucesso!', 'success');

        if (document.getElementById('kanbanBoard')) {
            await renderKanbanBoard();
        }

    } catch (error) {
        console.error('Erro ao deletar coluna:', error);
        showNotification('Erro ao conectar com o servidor. Tente novamente.', 'error');
        button.textContent = 'Deletar';
        button.disabled = false;
    }
}

// Inicializa Drag and Drop para reordenar colunas
function initializeDragAndDrop() {
    const container = document.getElementById('columnsContainer');

    let draggedElement = null;

    container.addEventListener('dragstart', function (e) {
        if (e.target.classList.contains('column-item')) {
            draggedElement = e.target;
            e.target.style.opacity = '0.5';
        }
    });

    container.addEventListener('dragend', function (e) {
        if (e.target.classList.contains('column-item')) {
            e.target.style.opacity = '1';
        }
    });

    container.addEventListener('dragover', function (e) {
        e.preventDefault();
        const afterElement = getDragAfterElement(container, e.clientY);
        const currentElement = document.querySelector('.dragging');

        if (afterElement == null) {
            container.appendChild(draggedElement);
        } else {
            container.insertBefore(draggedElement, afterElement);
        }
    });

    container.addEventListener('drop', function (e) {
        e.preventDefault();
        updateColumnNumbers();
        saveColumnOrder();
    });
}

function getDragAfterElement(container, y) {
    const draggableElements = [...container.querySelectorAll('.column-item:not(.dragging)')];

    return draggableElements.reduce((closest, child) => {
        const box = child.getBoundingClientRect();
        const offset = y - box.top - box.height / 2;

        if (offset < 0 && offset > closest.offset) {
            return { offset: offset, element: child };
        } else {
            return closest;
        }
    }, { offset: Number.NEGATIVE_INFINITY }).element;
}

// Salva ordem das colunas
async function saveColumnOrder() {
    const columns = document.querySelectorAll('.column-item');
    const userId = sessionStorage.getItem('userId');
    const updates = [];

    columns.forEach((col, index) => {
        const id = col.getAttribute('data-id');
        if (id) {
            updates.push({
                id: id,
                ordem: index + 1
            });
        }
    });

    if (updates.length === 0) return;

    try {
        // Atualiza cada coluna individualmente
        for (const update of updates) {
            await supabase
                .from('colunas_kanban')
                .update({ ordem: update.ordem })
                .eq('id', update.id)
                .eq('user_id', userId);
        }

        showNotification('Ordem atualizada com sucesso!', 'success');

        // Atualiza o Kanban se estiver visível
        if (document.getElementById('kanbanBoard')) {
            await renderKanbanBoard();
        }

    } catch (error) {
        console.error('Erro ao salvar ordem:', error);
        showNotification('Erro ao salvar ordem', 'error');
    }
}

// ========== VISUALIZAÇÃO DO KANBAN ==========

let kanbanClients = [];

// Carrega os clientes do CRM
async function loadKanbanClients() {
    try {
        const userId = sessionStorage.getItem('userId');

        const { data, error } = await supabase
            .from('leads')
            .select('*')
            .eq('user_id', userId);

        if (error) throw error;

        loadTagsData(); // Carrega tags sem renderizar

        if (Array.isArray(data) && data.length > 0) {
            kanbanClients = data.map(client => ({
                ...client,
                coluna_id: client.coluna_id ? parseInt(client.coluna_id) : null
            }));
            await renderKanbanBoard();
        } else {
            kanbanClients = [];
            await renderKanbanBoard();
        }

    } catch (error) {
        console.error('Erro ao carregar clientes:', error);
        kanbanClients = [];
        await renderKanbanBoard();
    }
}

// Renderiza o quadro Kanban completo
async function renderKanbanBoard() {
    const kanbanBoard = document.getElementById('kanbanBoard');

    if (!kanbanBoard) {
        console.error('❌ Elemento kanbanBoard não encontrado!');
        return;
    }

    // Carrega as colunas primeiro
    const userId = sessionStorage.getItem('userId');
    let columns = [];

    try {
        const { data, error } = await supabase
            .from('colunas_kanban')
            .select('*')
            .eq('user_id', userId)
            .eq('status', 'active')
            .order('ordem', { ascending: true });

        if (error) throw error;

        if (Array.isArray(data) && data.length > 0) {
            columns = data;
        }

    } catch (error) {
        console.error('Erro ao carregar colunas:', error);
    }

    // Se não houver colunas, mostra mensagem
    if (columns.length === 0) {
        kanbanBoard.innerHTML = `
            <div class="kanban-empty">
                <div class="empty-icon"><i class="ph ph-clipboard-text"></i></div>
                <h3>Nenhuma coluna configurada</h3>
                <p>Configure as colunas do Kanban para começar a organizar seus leads</p>
            </div>
        `;
        return;
    }

    // Renderiza as colunas com os cards
    let boardHTML = '<div class="kanban-columns">';

    // ========== COLUNA FIXA: LEADS (coluna_id = null) ==========
    const unassignedClients = kanbanClients.filter(client => !client.coluna_id || client.coluna_id === null);
    //console.log(`📥 Leads não classificados: ${unassignedClients.length}`);

    boardHTML += `
        <div class="kanban-column kanban-column-leads" data-column-id="null" style="border-top: 4px solid #9b59b6">
            <div class="kanban-column-header" style="background: #9b59b615;">
                <div>
                    <!-- <span style="font-size: 18px; margin-right: 8px;">📥</span> -->
                    <h3 style="color: #9b59b6">Leads</h3>
                </div>
                <span class="kanban-count">${unassignedClients.length}</span>
            </div>
            <div class="kanban-cards" ondrop="handleDrop(event)" ondragover="handleDragOver(event)">
                ${renderCards(unassignedClients, null)}
            </div>
        </div>
    `;

    // ========== COLUNAS CONFIGURADAS ==========
    columns.forEach(column => {
        const columnId = parseInt(column.id);

        //console.log(`🔹 Processando coluna: ${column.nome} (ID: ${columnId})`);

        const columnClients = kanbanClients.filter(client => {
            const clientColumnId = parseInt(client.coluna_id);
            return clientColumnId === columnId;
        });

        //console.log(`   ✅ ${columnClients.length} cliente(s) encontrado(s) nesta coluna`);

        boardHTML += `
            <div class="kanban-column" data-column-id="${columnId}" style="border-top: 4px solid ${column.cor}">
                <div class="kanban-column-header" style="background: ${column.cor}15;">
                    <h3 style="color: ${column.cor}">${column.nome}</h3>
                    <span class="kanban-count">${columnClients.length}</span>
                </div>
                <div class="kanban-cards" ondrop="handleDrop(event)" ondragover="handleDragOver(event)">
                    ${renderCards(columnClients, columnId)}
                </div>
            </div>
        `;
    });

    boardHTML += '</div>';
    kanbanBoard.innerHTML = boardHTML;

    //console.log('✅ Kanban renderizado com sucesso!');
}

// Renderiza os cards de uma coluna
function renderCards(clients) {
    if (clients.length === 0) {
        return '<div class="kanban-empty-column">Nenhum lead nesta coluna</div>';
    }

    let cardsHTML = '';

    clients.forEach(client => {
        const foto = client.foto || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(client.nome) + '&background=667eea&color=fff';
        const followIcon = client.seguidor ? '<i class="ph ph-check"></i>' : '';
        const hasValue = client.valor && parseFloat(client.valor) > 0;
        const valorFormatado = hasValue ? formatarValorBRL(client.valor) : null;
        const clientTag = allTags.find(tag => tag.id == client.tag_id && tag.status === 'active');

        cardsHTML += `
            <div class="kanban-card" ${hasValue ? 'has-value' : ''}" draggable="true" ondragstart="handleDragStart(event)" data-client-id="${client.id}">
                <div class="kanban-card-header">
                    <img src="${foto}" alt="${client.nome}" class="kanban-avatar" onerror="this.src='https://ui-avatars.com/api/?name=${encodeURIComponent(client.nome)}&background=667eea&color=fff'">
                    <div class="kanban-card-info">
                        <div class="kanban-card-name">${client.nome}</div>
                        <div class="kanban-card-instagram">
                            @${client.instagram} ${followIcon ? '<span class="follow-badge" title="Te segue">' + followIcon + '</span>' : ''}
                        </div>
                    </div>
                </div>
                <div class="kanban-card-stats">
                    <div class="kanban-stat">
                        <span class="stat-icon"><i class="ph ph-users"></i></span>
                        <span>${formatNumber(client.qtd_seguidores)} seguidores</span>
                    </div>
                    ${hasValue ? `
                        <div class="kanban-stat-value">
                            <span class="stat-icon"><i class="ph ph-currency-dollar"></i></span>
                            <span>R$ ${valorFormatado}</span>
                        </div>
                    ` : ''}
                    ${clientTag ? `
                        <div class="lead-tag" style="background: ${clientTag.cor};">
                            <i class="ph ph-tag"></i> ${clientTag.tag}
                        </div>
                    ` : ''}
                    <div class="card-field">
                        <label for="automacao-${client.id}" class="field-label">
                            <span><i class="ph ph-robot"></i></span> Automação
                        </label>
                        <select 
                            id="automacao-${client.id}" 
                            class="automacao-select"
                            data-lead-id="${client.id}"
                            onchange="toggleAutomacao('${client.id}', this.value)">
                            <option value="true" ${client.automacao === true || client.automacao === 'true' ? 'selected' : ''}>
                                Ativada
                            </option>
                            <option value="false" ${client.automacao === false || client.automacao === 'false' ? 'selected' : ''}>
                                Desativada
                            </option>
                        </select>
                    </div>
                </div>
                <div class="kanban-card-actions">
                    <button class="btn-card-view" onclick="viewClientDetails(${client.id})">
                        Ver detalhes
                    </button>
                    <button class="btn-send-message" onclick="openSendMessageModal('${client.id}', '${client.id_instagram}', '${client.instagram}', '${client.nome}')">
                        Enviar Mensagem
                    </button>
                </div>
            </div>
        `;
    });

    return cardsHTML;
}

// Formata número (1000 -> 1k)
function formatNumber(num) {
    if (num >= 1000000) {
        return (num / 1000000).toFixed(1) + 'M';
    }
    if (num >= 1000) {
        return (num / 1000).toFixed(1) + 'k';
    }
    return num;
}

/**
 * Ativa/Desativa automação para um lead
 */
async function toggleAutomacao(leadId, automacao) {
    console.log(`🔄 Alterando automação do lead ${leadId} para: ${automacao}`);

    try {
        const userId = sessionStorage.getItem('userId');
        const automacaoBoolean = automacao === 'true';

        const { error } = await supabase
            .from('leads')
            .update({ automacao: automacaoBoolean })
            .eq('id', leadId)
            .eq('user_id', userId);

        if (error) throw error;

        showNotification(
            `✅ Automação ${automacaoBoolean ? 'ativada' : 'desativada'} com sucesso!`,
            'success'
        );
    } catch (error) {
        console.error('Erro ao atualizar automação:', error);
        showNotification(
            `❌ Erro ao atualizar automação: ${error.message || 'Erro de conexão'}`,
            'error'
        );

        // Reverter select em caso de erro
        const select = document.getElementById(`automacao-${leadId}`);
        if (select) {
            select.value = automacao === 'true' ? 'false' : 'true';
        }
    }
}

// ========== DRAG AND DROP DOS CARDS ==========

let draggedCard = null;

function handleDragStart(event) {
    draggedCard = event.target;
    event.dataTransfer.effectAllowed = 'move';
    event.target.style.opacity = '0.5';
}

function handleDragOver(event) {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
}

async function handleDrop(event) {
    event.preventDefault();

    if (!draggedCard) return;

    const dropZone = event.target.closest('.kanban-cards');
    if (!dropZone) return;

    const column = event.target.closest('.kanban-column');
    const newColumnId = column.getAttribute('data-column-id');
    const clientId = draggedCard.getAttribute('data-client-id');

    draggedCard.style.opacity = '1';

    // Atualiza no banco
    await updateClientColumn(clientId, newColumnId);

    draggedCard = null;
}

// Atualiza a coluna do cliente
async function updateClientColumn(clientId, newColumnId) {
    if (blockIfDemo('Você não pode mover leads no modo demonstração')) return;

    const userId = sessionStorage.getItem('userId');

    // Se newColumnId for "null" (string), converte para null real
    const columnIdValue = newColumnId === "null" ? null : newColumnId;

    try {
        const { error } = await supabase
            .from('leads')
            .update({ coluna_id: columnIdValue })
            .eq('id', clientId)
            .eq('user_id', userId);

        if (error) throw error;

        showNotification('Lead movido com sucesso!', 'success');
        await loadKanbanClients();

    } catch (error) {
        console.error('Erro ao atualizar coluna:', error);
        showNotification('Erro ao conectar com o servidor', 'error');
        await loadKanbanClients();
    }
}

// Ver detalhes do cliente (modal)
async function viewClientDetails(clientId) {
    const client = kanbanClients.find(c => c.id === clientId);

    if (!client) return;

    // Carregar tags ativas
    const activeTags = getActiveTags();

    const foto = client.foto || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(client.nome) + '&background=667eea&color=fff';
    const valorFormatado = client.valor ? formatarValorBRL(client.valor) : '0,00';
    const whatsapp = client.whatsapp ? formatWhatsAppDisplay(client.whatsapp) : '';

    const modalHTML = `
        <div class="client-modal-overlay" onclick="closeClientModal()">
            <div class="client-modal-content" onclick="event.stopPropagation()">
                <div class="client-modal-header">
                    <img src="${foto}" alt="${client.nome}" class="client-modal-avatar" onerror="this.src='https://ui-avatars.com/api/?name=${encodeURIComponent(client.nome)}&background=667eea&color=fff'">
                    <div>
                        <h2>${client.nome}</h2>
                        <a href="https://instagram.com/${client.instagram}" target="_blank" class="client-instagram-link">
                            @${client.instagram} →
                        </a>
                    </div>
                    <button class="btn-close-modal" onclick="closeClientModal()">✕</button>
                </div>
                <div class="client-modal-body">
                    <div class="client-detail-item">
                        <span class="detail-label">ID Instagram:</span>
                        <span class="detail-value">${client.id_instagram}</span>
                    </div>
                    <div class="client-detail-item">
                        <span class="detail-label">Seguidores:</span>
                        <span class="detail-value">${formatNumber(client.qtd_seguidores)}</span>
                    </div>
                    <div class="client-detail-item">
                        <span class="detail-label">Te segue:</span>
                        <span class="detail-value">${client.seguidor ? 'Sim ✓' : 'Não'}</span>
                    </div>
                    
                   
                    
                    <div class="client-detail-item-editable" style="margin-top: 20px">
                        <label class="detail-label">🏷️ Tag:</label>
                        <select id="clientTag" class="detail-select">
                            <option value="">Sem tag</option>
                            ${activeTags.map(tag => `
                                <option value="${tag.id}" ${client.tag_id == tag.id ? 'selected' : ''}>
                                    ${tag.tag}
                                </option>
                            `).join('')}
                        </select>
                        ${activeTags.length === 0 ? `
                            <div class="help-text" style="color: var(--warning); margin-top: 8px;">
                                ⚠️ Nenhuma tag disponível. <a href="#" onclick="showSection('crm'); showCrmTab('tags'); closeClientModal(); return false;" style="color: var(--primary); text-decoration: underline;">Criar tags</a>
                            </div>
                        ` : ''}
                    </div>
                    
                    <div class="client-detail-item-editable">
                        <label class="detail-label">📱 WhatsApp:</label>
                        <div class="whatsapp-input-group">
                            <input 
                                type="text" 
                                id="clientWhatsapp" 
                                class="detail-input" 
                                value="${whatsapp}" 
                                placeholder="(99) 99999-9999"
                                maxlength="15"
                                oninput="formatWhatsApp(this)"
                            >
                            ${whatsapp ? `
                                <button class="btn-whatsapp" onclick="openWhatsApp('${whatsapp}')" title="Abrir WhatsApp Web">
                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                                        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                                    </svg>
                                </button>
                            ` : ''}
                        </div>
                    </div>
                    
                    <div class="client-detail-item-editable">
                        <label class="detail-label">💰 Valor (R$):</label>
                        <input 
                            type="text"
                            id="clientValor" 
                            class="detail-input" 
                            value="${valorFormatado}" 
                            placeholder="0,00"
                            oninput="formatMoeda(this)"
                        >
                    </div>
                    
                    <div class="client-detail-item-editable">
                        <label class="detail-label">📝 Observação:</label>
                        <textarea 
                            id="clientObservacao" 
                            class="detail-textarea" 
                            placeholder="Adicione observações sobre este lead..."
                            rows="4"
                        >${client.observacao || ''}</textarea>
                    </div>
                </div>
                <div class="client-modal-footer">
                    <button class="btn btn-danger" onclick="deleteClient(${client.id}); closeClientModal();">
                        Deletar
                    </button>
                    <button class="btn btn-primary" onclick="saveClientDetails(${client.id})">
                        Salvar
                    </button>
                    <!-- <button class="btn btn-secondary" onclick="closeClientModal()">
                        Fechar
                    </button> -->
                </div>
            </div>
        </div>
    `;

    document.body.insertAdjacentHTML('beforeend', modalHTML);
}

function closeClientModal() {
    const modal = document.querySelector('.client-modal-overlay');
    if (modal) {
        modal.remove();
    }
}

// Salvar detalhes do cliente (tag, whatsapp, valor e observação)
async function saveClientDetails(clientId) {
    if (blockIfDemo('Você não pode editar leads no modo demonstração')) return;

    const userId = sessionStorage.getItem('userId');
    const tagId = document.getElementById('clientTag').value;
    const whatsapp = document.getElementById('clientWhatsapp').value;
    const valorFormatado = document.getElementById('clientValor').value;
    const observacao = document.getElementById('clientObservacao').value;

    const whatsappLimpo = whatsapp.replace(/\D/g, '');
    const valor = parseValorMoeda(valorFormatado);

    try {
        const { error } = await supabase
            .from('leads')
            .update({
                tag_id: tagId || null,
                whatsapp: whatsappLimpo,
                valor: valor,
                observacao: observacao.trim()
            })
            .eq('id', clientId)
            .eq('user_id', userId);

        if (error) throw error;

        showNotification('Lead atualizado com sucesso!', 'success');

        const client = kanbanClients.find(c => c.id === clientId);
        if (client) {
            client.tag_id = tagId || null;
            client.whatsapp = whatsappLimpo;
            client.valor = valor;
            client.observacao = observacao.trim();
        }

        closeClientModal();
        await loadKanbanClients();

    } catch (error) {
        console.error('Erro ao atualizar lead:', error);
        showNotification('Erro ao atualizar lead: ' + (error.message || 'Erro de conexão'), 'error');
    }
}

// Deletar cliente
async function deleteClient(clientId) {
    if (blockIfDemo('Você não pode deletar leads no modo demonstração')) return;

    if (!confirm('Tem certeza que deseja deletar este lead do CRM?')) {
        return;
    }

    const userId = sessionStorage.getItem('userId');

    try {
        const { error } = await supabase
            .from('leads')
            .delete()
            .eq('id', clientId)
            .eq('user_id', userId);

        if (error) throw error;

        showNotification('Lead deletado com sucesso!', 'success');
        await loadKanbanClients();

    } catch (error) {
        console.error('Erro ao deletar cliente:', error);
        showNotification('Erro ao deletar lead: ' + (error.message || 'Erro de conexão'), 'error');
    }
}

// Formatar WhatsApp com máscara
function formatWhatsApp(input) {
    let value = input.value.replace(/\D/g, ''); // Remove tudo que não é número

    if (value.length <= 10) {
        // Formato: (99) 9999-9999
        value = value.replace(/^(\d{2})(\d{4})(\d{0,4}).*/, '($1) $2-$3');
    } else {
        // Formato: (99) 99999-9999
        value = value.replace(/^(\d{2})(\d{5})(\d{0,4}).*/, '($1) $2-$3');
    }

    input.value = value;
}

// Formatar WhatsApp para exibição
function formatWhatsAppDisplay(numero) {
    // Remove tudo que não é número
    const numeros = numero.replace(/\D/g, '');

    if (!numeros) return '';

    if (numeros.length <= 10) {
        // Formato: (99) 9999-9999
        return numeros.replace(/^(\d{2})(\d{4})(\d{0,4}).*/, '($1) $2-$3');
    } else {
        // Formato: (99) 99999-9999
        return numeros.replace(/^(\d{2})(\d{5})(\d{0,4}).*/, '($1) $2-$3');
    }
}

// Abrir WhatsApp Web
function openWhatsApp(whatsapp) {
    // Remove formatação e garante que tem apenas números
    const numero = whatsapp.replace(/\D/g, '');

    if (!numero) {
        showNotification('WhatsApp inválido', 'error');
        return;
    }

    // Adiciona DDI do Brasil se não tiver
    const numeroBrasil = numero.startsWith('55') ? numero : '55' + numero;

    // Abre WhatsApp Web em nova aba
    window.open(`https://wa.me/${numeroBrasil}`, '_blank');
}

// Formatar campo de moeda (R$)
function formatMoeda(input) {
    let value = input.value;

    // Remove tudo que não é número
    value = value.replace(/\D/g, '');

    if (value === '') {
        input.value = '';
        return;
    }

    // Converte para número
    const numero = parseInt(value);

    // Formata como moeda brasileira
    const formatado = (numero / 100).toLocaleString('pt-BR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });

    input.value = formatado;
}

// Formatar valor para exibição em BRL
function formatarValorBRL(valor) {
    if (!valor) return '0,00';

    const numero = parseFloat(valor);

    // Formata com 2 casas decimais
    const partes = numero.toFixed(2).split('.');
    const reais = partes[0];
    const centavos = partes[1];

    // Adiciona pontos de milhar
    const reaisFormatado = reais.replace(/\B(?=(\d{3})+(?!\d))/g, '.');

    return reaisFormatado + ',' + centavos;
}

// Converte valor formatado para número
function parseValorMoeda(valorFormatado) {
    if (!valorFormatado) return 0;

    // Remove pontos e substitui vírgula por ponto
    const numero = valorFormatado.replace(/\./g, '').replace(',', '.');
    return parseFloat(numero) || 0;
}

// Inicializa o Kanban quando carregar a seção CRM
function initializeKanban() {
    loadKanbanClients();
}

// ========== NAVEGAÇÃO ENTRE ABAS DO CRM ==========

async function showCrmTab(tab) {
    // Remove active de todas as abas
    document.querySelectorAll('.crm-tab').forEach(btn => {
        btn.classList.remove('active');
    });

    // Esconde todos os conteúdos
    document.querySelectorAll('.crm-tab-content').forEach(content => {
        content.style.display = 'none';
    });

    // Ativa a aba selecionada
    event.currentTarget.classList.add('active');

    if (tab === 'kanban') {
        document.getElementById('kanbanTab').style.display = 'block';
        await loadKanbanClients(); // Mudei de initializeKanban() para loadKanbanClients()
    } else if (tab === 'config') {
        document.getElementById('configTab').style.display = 'block';
        await loadKanbanColumns();
    } else if (tab === 'tags') {
        document.getElementById('tagsTab').style.display = 'block';
        await loadTags();
    }
}

// ========== ENVIAR MENSAGEM ==========

let currentLeadData = null;

function openSendMessageModal(leadId, id_instagram, instagram, nome) {
    currentLeadData = {
        id: leadId,
        id_instagram: id_instagram,
        instagram: instagram,
        nome: nome || 'Não informado'
    };

    document.getElementById('modalLeadName').textContent = `Enviar mensagem para ${currentLeadData.nome}`;
    document.getElementById('modalLeadNameFull').textContent = currentLeadData.nome;
    document.getElementById('modalLeadInstagram').textContent = `@${instagram}`;
    document.getElementById('messageText').value = '';

    document.getElementById('sendMessageModal').classList.add('show');
}

function closeSendMessageModal() {
    document.getElementById('sendMessageModal').classList.remove('show');
    currentLeadData = null;
}

// Handler do formulário
document.getElementById('sendMessageForm')?.addEventListener('submit', async function (e) {
    e.preventDefault();

    if (blockIfDemo('Você não pode enviar mensagens no modo demonstração')) return;

    const messageText = document.getElementById('messageText').value.trim();
    const btnSubmit = e.target.querySelector('.btn-confirm');

    if (!messageText) {
        showNotification('Por favor, digite uma mensagem', 'warning');
        return;
    }

    if (!currentLeadData || !currentLeadData.id) {
        showNotification('Erro: ID do Instagram não encontrado', 'error');
        return;
    }

    btnSubmit.innerHTML = '<span>⏳</span> Enviando...';
    btnSubmit.disabled = true;

    try {
        const data = await callWebhook('enviarMensagem', {
            mensagem: messageText,
            lead_id: currentLeadData.id,
            id_instagram: currentLeadData.id_instagram,
            email: sessionStorage.getItem('userEmail')
        });

        if (data.retorno === true) {
            showNotification('Mensagem enviada com sucesso! ✅', 'success');
            closeSendMessageModal();
        } else {
            showNotification(data.mensage || 'Erro ao enviar mensagem', 'error');
        }

    } catch (error) {
        console.error('Erro ao enviar mensagem:', error);
        showNotification('Erro ao conectar com o servidor', 'error');
    } finally {
        btnSubmit.innerHTML = '<span>📤</span> Enviar Mensagem';
        btnSubmit.disabled = false;
    }
});

// Fechar modal ao clicar fora
document.addEventListener('click', function (event) {
    const modal = document.getElementById('sendMessageModal');
    if (event.target === modal) {
        closeSendMessageModal();
    }
});

// ========== TAGS FUNCTIONS ==========

let tagCount = 0;
let allTags = [];

// Carregar tags
async function loadTags() {
    try {
        const userId = sessionStorage.getItem('userId');

        const { data, error } = await supabase
            .from('tags')
            .select('*')
            .eq('user_id', userId)
            .order('created_at', { ascending: true });

        if (error) throw error;

        console.log('Tags recebidas:', data);

        const container = document.getElementById('tagsContainer');
        if (!container) {
            console.error('Container de tags não encontrado');
            return;
        }

        container.innerHTML = '';
        tagCount = 0;

        // Armazena tags globalmente
        allTags = Array.isArray(data) ? data : [];

        if (allTags.length > 0) {
            allTags.forEach((tag) => {
                createTagItem(
                    tag.id,
                    tag.tag,
                    tag.cor || '#667eea',
                    tag.status || 'active'
                );
            });
        } else {
            createTagItem(null, '', '#667eea', 'active');
        }

        console.log('Total de tags criadas:', tagCount);

    } catch (error) {
        console.error('Erro ao carregar tags:', error);
        createTagItem(null, '', '#667eea', 'active');
    }
}

// Adiciona nova tag
function addNewTag() {
    createTagItem(null, '', '#667eea', 'active');
}

// Cria item de tag
function createTagItem(id, nome = '', cor = '#667eea', status = 'active') {
    tagCount++;
    const container = document.getElementById('tagsContainer');

    const isActive = status === 'active';
    const statusText = isActive ? 'Ativo' : 'Inativo';
    const statusClass = isActive ? 'active' : 'inactive';

    const newTag = document.createElement('div');
    newTag.className = `tag-item ${!isActive ? 'inactive' : ''}`;
    newTag.setAttribute('data-id', id || '');
    newTag.style.animation = 'fadeIn 0.5s ease-out';
    newTag.innerHTML = `
        <div class="tag-item-header">
            <div style="display: flex; align-items: center; gap: 10px;">
                <span class="tag-badge" style="background: ${cor};">🏷️</span>
                <span class="tag-label">${nome || 'Nova Tag'}</span>
                ${id ? `<span class="status-badge ${statusClass}">${statusText}</span>` : ''}
            </div>
            ${!id ? `<button class="btn-remove" onclick="cancelNewTag(this)">✕ Cancelar</button>` : ''}
        </div>
        
        <div class="tag-form-group">
            <label>Nome da Tag</label>
            <input 
                type="text" 
                class="tag-name-input" 
                placeholder="Ex: Quente, Frio, Urgente, VIP"
                value="${nome || ''}"
                maxlength="30"
            >
        </div>
        
        <div class="tag-form-group">
            <label>Cor da Tag</label>
            <div style="display: flex; gap: 10px; align-items: center;">
                <input 
                    type="color" 
                    class="tag-color-input" 
                    value="${cor}"
                    style="width: 60px; height: 40px; border: 2px solid #e0e0e0; border-radius: 8px; cursor: pointer;"
                >
                <input 
                    type="text"
                    name="color" 
                    class="tag-color-text" 
                    value="${cor}"
                    placeholder="#667eea"
                    style="flex: 1;"
                    readonly
                >
            </div>
        </div>
        
        <div class="tag-actions">
            <button class="btn-save-tag" onclick="saveTag(this)">
                ${id ? 'Atualizar' : 'Salvar'}
            </button>
            ${id ? `
                <button class="btn-deactivate ${isActive ? '' : 'active'}" onclick="toggleTag(this)">
                    ${isActive ? 'Desativar' : 'Ativar'}
                </button>
                <button class="btn-delete" onclick="deleteTag(this)">Deletar</button>
            ` : ''}
        </div>
    `;

    container.appendChild(newTag);

    // Sincroniza cor entre input color e text
    const colorInput = newTag.querySelector('.tag-color-input');
    const colorText = newTag.querySelector('.tag-color-text');

    colorInput.addEventListener('input', function () {
        colorText.value = this.value;
    });

    console.log('Tag criada:', { id, nome, cor, status });
}

// Cancela nova tag
function cancelNewTag(button) {
    const tagItem = button.closest('.tag-item');
    const nameInput = tagItem.querySelector('.tag-name-input').value.trim();

    if (nameInput) {
        if (!confirm('Deseja descartar as alterações?')) {
            return;
        }
    }

    tagItem.style.animation = 'fadeOut 0.3s ease-out';
    setTimeout(() => {
        tagItem.remove();
    }, 300);
}

// Salvar tag
async function saveTag(button) {
    if (blockIfDemo()) return;

    const tagItem = button.closest('.tag-item');
    const tagId = tagItem.getAttribute('data-id');
    const nome = tagItem.querySelector('.tag-name-input').value.trim();
    const cor = tagItem.querySelector('.tag-color-input').value;
    const userId = sessionStorage.getItem('userId');

    if (!nome) {
        showNotification('Por favor, preencha o nome da tag', 'warning');
        return;
    }

    button.textContent = tagId ? 'Atualizando...' : 'Salvando...';
    button.disabled = true;

    try {
        if (tagId) {
            const { error } = await supabase
                .from('tags')
                .update({
                    tag: nome,
                    cor: cor
                })
                .eq('id', tagId)
                .eq('user_id', userId);

            if (error) throw error;
        } else {
            const { error } = await supabase
                .from('tags')
                .insert({
                    user_id: userId,
                    tag: nome,
                    cor: cor,
                    status: 'active'
                });

            if (error) throw error;
        }

        showNotification('Tag salva com sucesso!', 'success');
        await loadTags();

    } catch (error) {
        console.error('Erro ao salvar tag:', error);
        showNotification('Erro ao conectar com o servidor. Tente novamente.', 'error');
    } finally {
        button.textContent = tagId ? 'Atualizar' : 'Salvar';
        button.disabled = false;
    }
}

// Ativar/Desativar tag
async function toggleTag(button) {
    if (blockIfDemo()) return;

    const tagItem = button.closest('.tag-item');
    const tagId = tagItem.getAttribute('data-id');
    const userId = sessionStorage.getItem('userId');
    const isActive = !tagItem.classList.contains('inactive');

    const newStatus = isActive ? 'inactive' : 'active';

    button.textContent = isActive ? 'Desativando...' : 'Ativando...';
    button.disabled = true;

    try {
        const { error } = await supabase
            .from('tags')
            .update({ status: newStatus })
            .eq('id', tagId)
            .eq('user_id', userId);

        if (error) throw error;

        await loadTags();
        showNotification('Tag atualizada com sucesso!', 'success');

    } catch (error) {
        console.error('Erro ao alterar status:', error);
        showNotification('Erro ao conectar com o servidor. Tente novamente.', 'error');
    } finally {
        button.disabled = false;
    }
}

// Deletar tag
async function deleteTag(button) {
    if (blockIfDemo('Você não pode deletar tags no modo demonstração')) return;

    if (!confirm('Tem certeza que deseja deletar esta tag?')) {
        return;
    }

    const tagItem = button.closest('.tag-item');
    const tagId = tagItem.getAttribute('data-id');
    const userId = sessionStorage.getItem('userId');

    button.textContent = 'Deletando...';
    button.disabled = true;

    try {
        const { error } = await supabase
            .from('tags')
            .delete()
            .eq('id', tagId)
            .eq('user_id', userId);

        if (error) throw error;

        tagItem.style.animation = 'fadeOut 0.3s ease-out';
        setTimeout(() => {
            tagItem.remove();
        }, 300);
        showNotification('Tag deletada com sucesso!', 'success');

    } catch (error) {
        console.error('Erro ao deletar tag:', error);
        showNotification('Erro ao conectar com o servidor. Tente novamente.', 'error');
        button.textContent = 'Deletar';
        button.disabled = false;
    }
}

// Obter tags ativas para dropdown
function getActiveTags() {
    return allTags.filter(tag => tag.status === 'active');
}

// Carregar tags sem renderizar (para usar no Kanban)
async function loadTagsData() {
    try {
        const userId = sessionStorage.getItem('userId');

        const { data, error } = await supabase
            .from('tags')
            .select('*')
            .eq('user_id', userId);

        if (error) throw error;

        console.log('Tags carregadas para Kanban:', data);

        // Armazena tags globalmente
        allTags = Array.isArray(data) ? data : [];

        return allTags;

    } catch (error) {
        console.error('Erro ao carregar tags:', error);
        allTags = [];
        return [];
    }
}