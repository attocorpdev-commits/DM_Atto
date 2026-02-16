let keywordCount = 0;
let currentSection = 'dashboard';

// Tema
function toggleTheme() {
    const body = document.body;
    const currentTheme = body.getAttribute('data-theme');
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';
    body.setAttribute('data-theme', newTheme);

    const themeIcon = document.getElementById('themeIcon');
    themeIcon.innerHTML = newTheme === 'light' ? '<i class="ph ph-sun"></i>' : '<i class="ph ph-moon"></i>';

    localStorage.setItem('theme', newTheme);
}

// Carregar tema salvo
function loadTheme() {
    const savedTheme = localStorage.getItem('theme') || 'light';
    document.body.setAttribute('data-theme', savedTheme);
    document.getElementById('themeIcon').innerHTML = savedTheme === 'light' ? '<i class="ph ph-sun"></i>' : '<i class="ph ph-moon"></i>';
}

// Toggle Sidebar Mobile
function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    const overlay = document.querySelector('.sidebar-overlay');

    sidebar.classList.toggle('active');
    overlay.classList.toggle('active');
}

async function showSection(section) {
    // Esconde todas as seções
    document.getElementById('promptSection').style.display = 'none';
    document.getElementById('keywordsSection').style.display = 'none';
    document.getElementById('crmSection').style.display = 'none';
    document.getElementById('dashboardSection').style.display = 'none';

    // Remove active de todos os menu items
    document.querySelectorAll('.menu-item').forEach(item => {
        item.classList.remove('active');
    });

    // Adiciona active no item clicado
    //event.currentTarget.classList.add('active');

    // Mostra a seção com loading
    if (section === 'prompt') {
        const promptSection = document.getElementById('promptSection');
        promptSection.style.display = 'block';
        showSectionLoading(promptSection);
        await loadAIPrompt();
        hideSectionLoading(promptSection);

    } else if (section === 'keywords') {
        const keywordsSection = document.getElementById('keywordsSection');
        keywordsSection.style.display = 'block';
        showSectionLoading(keywordsSection);
        await loadKeywords();
        hideSectionLoading(keywordsSection);

    } else if (section === 'crm') {
        const crmSection = document.getElementById('crmSection');
        crmSection.style.display = 'block';
        showSectionLoading(crmSection);
        showCrmTab('kanban');
        await loadKanbanClients();
        hideSectionLoading(crmSection);

    } else if (section === 'dashboard') {
        const dashboardSection = document.getElementById('dashboardSection');
        dashboardSection.style.display = 'block';
        showSectionLoading(dashboardSection);
        await initDashboard();
        hideSectionLoading(dashboardSection);
    }

    // Se houver um evento (clique manual), adiciona active no item clicado
    if (event && event.currentTarget) {
        document.querySelectorAll('.menu-item').forEach(item => {
            item.classList.remove('active');
        });
        event.currentTarget.classList.add('active');
    }

    // Fecha sidebar no mobile
    if (window.innerWidth <= 768) {
        document.getElementById('sidebar').classList.remove('active');
        document.querySelector('.sidebar-overlay').classList.remove('active');
    }
}

function showSectionLoading(section) {
    // Remove loading anterior se existir
    const existingLoading = section.querySelector('.section-loading');
    if (existingLoading) {
        existingLoading.remove();
    }

    const loading = document.createElement('div');
    loading.className = 'section-loading';
    loading.innerHTML = `
        <div class="spinner"></div>
        <div class="loading-text">Carregando dados...</div>
    `;
    section.appendChild(loading);
}

function hideSectionLoading(section) {
    const loading = section.querySelector('.section-loading');
    if (loading) {
        loading.classList.add('hide');
        setTimeout(() => loading.remove(), 300);
    }
}

async function loadUserPlan() {
    try {
        const userId = sessionStorage.getItem('userId');

        const { data, error } = await supabase
            .from('usuarios')
            .select('plano')
            .eq('id', userId)
            .single();

        if (error) throw error;

        if (data && data.plano) {
            const planoFormatado = data.plano.trim().charAt(0).toUpperCase() + data.plano.trim().slice(1);
            document.getElementById('userPlan').textContent = planoFormatado;

            const sidebarPlan = document.getElementById('sidebarPlan');
            if (sidebarPlan) {
                sidebarPlan.textContent = planoFormatado;
            }
        } else {
            document.getElementById('userPlan').textContent = 'Gratuito';

            const sidebarPlan = document.getElementById('sidebarPlan');
            if (sidebarPlan) {
                sidebarPlan.textContent = 'Gratuito';
            }
        }

    } catch (error) {
        console.error('Erro ao carregar plano:', error);
        document.getElementById('userPlan').textContent = 'Gratuito';

        const sidebarPlan = document.getElementById('sidebarPlan');
        if (sidebarPlan) {
            sidebarPlan.textContent = 'Gratuito';
        }
    }
}

window.onload = async function () {
    const isLoggedIn = sessionStorage.getItem('isLoggedIn');
    const userEmail = sessionStorage.getItem('userEmail');

    if (!isLoggedIn || !userEmail) {
        window.location.href = 'index.html';
        return;
    }

    // Inicializa modo demo
    initDemoMode();

    // Carregar tema
    loadTheme();

    // Define email no dropdown
    document.getElementById('dropdownEmail').textContent = userEmail;

    // Define inicial do avatar
    const initial = userEmail.charAt(0).toUpperCase();
    document.getElementById('userAvatar').textContent = initial;

    try {
        // Carrega apenas o plano do usuário
        await loadUserPlan();

        // Carrega o dashboard inicialmente
        const dashboardSection = document.getElementById('dashboardSection');
        showSectionLoading(dashboardSection);
        await initDashboard();
        hideSectionLoading(dashboardSection);

    } catch (error) {
        console.error('Erro ao carregar dados:', error);
    } finally {
        setTimeout(() => {
            const loadingOverlay = document.getElementById('loadingOverlay');
            loadingOverlay.classList.add('hide');

            setTimeout(() => {
                loadingOverlay.remove();
            }, 300);
        }, 500);
    }
};

async function logout() {
    await supabase.auth.signOut();
    sessionStorage.clear();
    window.location.href = 'index.html';
}

async function loadAIPrompt() {
    try {
        const userId = sessionStorage.getItem('userId');

        const { data, error } = await supabase
            .from('usuarios')
            .select('prompt_ia')
            .eq('id', userId)
            .single();

        if (error) throw error;

        if (data && data.prompt_ia) {
            document.getElementById('aiPrompt').value = data.prompt_ia;
        }

    } catch (error) {
        console.error('Erro ao carregar prompt:', error);
    }
}

async function saveAIPrompt() {
    if (blockIfDemo()) return;
    const prompt = document.getElementById('aiPrompt').value;
    const userId = sessionStorage.getItem('userId');
    const btnSave = event.target;

    if (!prompt.trim()) {
        showNotification('Por favor, preencha o prompt da IA', 'warning');
        return;
    }

    btnSave.textContent = 'Salvando...';
    btnSave.disabled = true;

    try {
        const { error } = await supabase
            .from('usuarios')
            .update({ prompt_ia: prompt.trim() })
            .eq('id', userId);

        if (error) throw error;

        showNotification('Configurações salvas com sucesso!', 'success');

    } catch (error) {
        console.error('Erro ao salvar prompt:', error);
        showNotification('Erro ao conectar com o servidor. Tente novamente.', 'error');
    } finally {
        btnSave.textContent = 'Salvar Prompt da IA';
        btnSave.disabled = false;
    }
}

// ====== FUNÇÕES DE PALAVRAS-CHAVE ======

async function loadKeywords() {
    try {
        const userId = sessionStorage.getItem('userId');

        const { data, error } = await supabase
            .from('palavras_chave')
            .select('*')
            .eq('user_id', userId)
            .order('created_at', { ascending: true });

        if (error) throw error;

        const container = document.getElementById('keywordsContainer');
        if (!container) {
            console.error('Container de palavras-chave não encontrado');
            return;
        }

        container.innerHTML = '';
        keywordCount = 0;

        if (data && Array.isArray(data) && data.length > 0) {
            data.forEach((kw) => {
                createKeywordItem(
                    kw.id,
                    kw.palavra,
                    kw.mensagem,
                    kw.status || 'active',
                    kw.comentario || ''
                );
            });
        } else {
            createKeywordItem(null, '', '', 'active', '');
        }

    } catch (error) {
        console.error('Erro ao carregar palavras-chave:', error);
        const container = document.getElementById('keywordsContainer');
        if (container) {
            container.innerHTML = '';
            createKeywordItem(null, '', '', 'active', '');
        }
    }
}

function addNewKeyword() {
    createKeywordItem(null, '', '', 'active');
}

function cancelNewKeyword(button) {
    const keywordItem = button.closest('.keyword-item');
    const keywordInput = keywordItem.querySelector('.keyword-input').value.trim();
    const messageInput = keywordItem.querySelector('.message-input').value.trim();
    const comentarioInput = keywordItem.querySelector('.comentario-input').value.trim();

    if (keywordInput || messageInput || comentarioInput) {
        if (!confirm('Deseja descartar as alterações?')) {
            return;
        }
    }

    keywordItem.style.animation = 'fadeOut 0.3s ease-out';
    setTimeout(() => {
        keywordItem.remove();
        updateKeywordNumbers();
    }, 300);
}

function updateKeywordNumbers() {
    const keywords = document.querySelectorAll('.keyword-item');
    keywordCount = 0;
    keywords.forEach((item, index) => {
        keywordCount++;
        const numberSpan = item.querySelector('.keyword-number');
        numberSpan.textContent = `Palavra-chave #${keywordCount}`;
    });
}

function createKeywordItem(id, keyword = '', message = '', status = 'active', comentario = '') {
    keywordCount++;
    const container = document.getElementById('keywordsContainer');

    const isActive = status === 'active';
    const statusText = isActive ? 'Ativo' : 'Inativo';
    const statusClass = isActive ? 'active' : 'inactive';

    const newKeyword = document.createElement('div');
    newKeyword.className = `keyword-item ${!isActive ? 'inactive' : ''}`;
    newKeyword.setAttribute('data-id', id || '');
    newKeyword.style.animation = 'fadeIn 0.5s ease-out';
    newKeyword.innerHTML = `
        <div class="keyword-item-header">
            <div>
                <span class="keyword-number">Palavra-chave #${keywordCount}</span>
                ${id ? `<span class="status-badge ${statusClass}">${statusText}</span>` : ''}
            </div>
            ${!id ? `<button class="btn-remove" onclick="cancelNewKeyword(this)">✕ Cancelar</button>` : ''}
        </div>
        
        <div class="form-group">
            <label>Palavra-chave</label>
            <input 
                type="text" 
                class="keyword-input" 
                placeholder="Ex: preço, orçamento, catalogo"
                value="${keyword || ''}"
            >
            <div class="help-text">
                Quando o cliente enviar esta palavra, a mensagem abaixo será enviada automaticamente
            </div>
        </div>

        <div class="form-group">
            <label>Mensagem do Comentário</label>
            <textarea 
                class="comentario-input" 
                placeholder="Ex: Obrigado pelo comentário, acabei de mandar um Direct para você!"
                style="min-height: 80px;"
            >${comentario || ''}</textarea>
            <div class="help-text">
                Esta mensagem será enviada como comentário na publicação
            </div>
        </div>
        
        <div class="form-group">
            <label>Mensagem Automática Direct</label>
            <textarea 
                class="message-input" 
                placeholder="Ex: Olá! Nossos preços variam de R$ 50 a R$ 200. Qual produto te interessa?"
            >${message || ''}</textarea>
        </div>        
        
        <div class="keyword-actions">
            <button class="btn btn-primary btn-save-keyword" onclick="saveKeyword(this)">
                ${id ? 'Atualizar' : 'Salvar'}
            </button>
            ${id ? `
                <button class="btn btn-warning ${isActive ? '' : 'btn-success'}" onclick="toggleKeyword(this)">
                    ${isActive ? 'Desativar' : 'Ativar'}
                </button>
                <button class="btn btn-danger" onclick="deleteKeyword(this)">Deletar</button>
            ` : ''}
        </div>
    `;

    container.appendChild(newKeyword);
    //console.log('Card criado:', { id, keyword, message, comentario, status });
}

async function saveKeyword(button) {
    if (blockIfDemo()) return;
    const keywordItem = button.closest('.keyword-item');
    const keywordInput = keywordItem.querySelector('.keyword-input').value.trim();
    const messageInput = keywordItem.querySelector('.message-input').value.trim();
    const comentarioInput = keywordItem.querySelector('.comentario-input').value.trim();
    const keywordId = keywordItem.getAttribute('data-id');
    const userId = sessionStorage.getItem('userId');

    if (!keywordInput || !messageInput) {
        showNotification('Por favor, preencha a palavra-chave e a mensagem', 'warning');
        return;
    }

    button.textContent = 'Salvando...';
    button.disabled = true;

    try {
        if (keywordId) {
            // Atualizar palavra-chave existente
            const { error } = await supabase
                .from('palavras_chave')
                .update({
                    palavra: keywordInput,
                    mensagem: messageInput,
                    comentario: comentarioInput
                })
                .eq('id', keywordId)
                .eq('user_id', userId);

            if (error) throw error;
        } else {
            // Criar nova palavra-chave
            const { error } = await supabase
                .from('palavras_chave')
                .insert({
                    user_id: userId,
                    palavra: keywordInput,
                    mensagem: messageInput,
                    comentario: comentarioInput,
                    status: 'active'
                });

            if (error) throw error;
        }

        showNotification('Configurações salvas com sucesso!', 'success');
        await loadKeywords();

    } catch (error) {
        console.error('Erro ao salvar palavra-chave:', error);
        showNotification('Erro ao conectar com o servidor. Tente novamente.', 'error');
    } finally {
        button.textContent = keywordId ? 'Atualizar' : 'Salvar';
        button.disabled = false;
    }
}

async function toggleKeyword(button) {
    if (blockIfDemo()) return;
    const keywordItem = button.closest('.keyword-item');
    const keywordId = keywordItem.getAttribute('data-id');
    const userId = sessionStorage.getItem('userId');
    const isActive = !keywordItem.classList.contains('inactive');

    const newStatus = isActive ? 'inactive' : 'active';

    button.textContent = isActive ? 'Desativando...' : 'Ativando...';
    button.disabled = true;

    try {
        const { error } = await supabase
            .from('palavras_chave')
            .update({ status: newStatus })
            .eq('id', keywordId)
            .eq('user_id', userId);

        if (error) throw error;

        await loadKeywords();
        showNotification('Configurações salvas com sucesso!', 'success');

    } catch (error) {
        console.error('Erro ao alterar status:', error);
        showNotification('Erro ao conectar com o servidor. Tente novamente.', 'error');
    } finally {
        button.disabled = false;
    }
}

async function deleteKeyword(button) {
    if (blockIfDemo('Você não pode deletar palavras-chave no modo demonstração')) return;

    if (!confirm('Tem certeza que deseja deletar esta palavra-chave?')) {
        return;
    }

    const keywordItem = button.closest('.keyword-item');
    const keywordId = keywordItem.getAttribute('data-id');
    const userId = sessionStorage.getItem('userId');

    button.textContent = 'Deletando...';
    button.disabled = true;

    try {
        const { error } = await supabase
            .from('palavras_chave')
            .delete()
            .eq('id', keywordId)
            .eq('user_id', userId);

        if (error) throw error;

        keywordItem.style.animation = 'fadeOut 0.3s ease-out';
        setTimeout(() => {
            keywordItem.remove();
        }, 300);
        showNotification('Configurações salvas com sucesso!', 'success');

    } catch (error) {
        console.error('Erro ao deletar palavra-chave:', error);
        showNotification('Erro ao conectar com o servidor. Tente novamente.', 'error');
        button.textContent = 'Deletar';
        button.disabled = false;
    }
}

function showSuccessMessage() {
    showNotification('Configurações salvas com sucesso!', 'success');
}

// Animação de fadeOut
const style = document.createElement('style');
style.textContent = `
            @keyframes fadeOut {
                from {
                opacity: 1;
            transform: translateX(0);
            }
            to {
                opacity: 0;
            transform: translateX(-20px);
            }
        }
            `;
document.head.appendChild(style);

function showNotification(message, type = 'info') {
    const existingNotifications = document.querySelectorAll('.notification');
    existingNotifications.forEach(n => n.remove());

    const icons = {
        error: '<i class="ph ph-x-circle"></i>',
        success: '<i class="ph ph-check-circle"></i>',
        warning: '<i class="ph ph-warning"></i>',
        info: '<i class="ph ph-info"></i>'
    };

    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <span class="notification-icon">${icons[type]}</span>
        <span>${message}</span>
        <button class="notification-close" onclick="this.parentElement.remove()"><i class="ph ph-x"></i></button>
    `;

    document.body.appendChild(notification);

    setTimeout(() => {
        if (notification.parentElement) {
            notification.remove();
        }
    }, 3000);
}

// Fecha dropdown ao clicar fora
document.addEventListener('click', function (event) {
    const userMenu = document.querySelector('.user-menu');
    const dropdown = document.getElementById('userDropdown');

    if (userMenu && !userMenu.contains(event.target)) {
        dropdown.classList.remove('show');
    }

    const modal = document.getElementById('changePasswordModal');
    if (event.target === modal) {
        closeChangePasswordModal();
    }
});

function toggleUserDropdown() {
    const dropdown = document.getElementById('userDropdown');
    dropdown.classList.toggle('show');
}

function openChangePasswordModal() {
    document.getElementById('changePasswordModal').classList.add('show');
    document.getElementById('userDropdown').classList.remove('show');
    document.getElementById('changePasswordForm').reset();
    document.getElementById('strengthBar').className = 'strength-bar-fill';
    document.getElementById('strengthText').textContent = '';
}

function closeChangePasswordModal() {
    document.getElementById('changePasswordModal').classList.remove('show');
}

function togglePasswordVisibility(inputId, button) {
    const input = document.getElementById(inputId);
    if (input.type === 'password') {
        input.type = 'text';
        button.innerHTML = '<i class="ph ph-eye-slash"></i>';
    } else {
        input.type = 'password';
        button.innerHTML = '<i class="ph ph-eye"></i>';
    }
}

function checkPasswordStrength() {
    const password = document.getElementById('newPassword').value;
    const strengthBar = document.getElementById('strengthBar');
    const strengthText = document.getElementById('strengthText');

    let strength = 0;

    if (password.length >= 8) strength++;
    if (password.length >= 12) strength++;
    if (/[a-z]/.test(password) && /[A-Z]/.test(password)) strength++;
    if (/[0-9]/.test(password)) strength++;
    if (/[^a-zA-Z0-9]/.test(password)) strength++;

    strengthBar.className = 'strength-bar-fill';

    if (strength <= 2) {
        strengthBar.classList.add('strength-weak');
        strengthText.textContent = 'Senha fraca';
        strengthText.style.color = 'var(--danger)';
    } else if (strength <= 3) {
        strengthBar.classList.add('strength-medium');
        strengthText.textContent = 'Senha média';
        strengthText.style.color = 'var(--warning)';
    } else {
        strengthBar.classList.add('strength-strong');
        strengthText.textContent = 'Senha forte';
        strengthText.style.color = 'var(--success)';
    }
}

document.getElementById('changePasswordForm').addEventListener('submit', async function (e) {
    e.preventDefault();

    if (blockIfDemo('Você não pode alterar a senha no modo demonstração')) return;

    const newPassword = document.getElementById('newPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    const btnSubmit = e.target.querySelector('.btn-confirm');

    if (newPassword.length < 6) {
        showNotification('A senha deve ter no mínimo 6 caracteres', 'warning');
        return;
    }

    if (newPassword !== confirmPassword) {
        showNotification('As senhas não coincidem', 'error');
        return;
    }

    btnSubmit.textContent = 'Alterando...';
    btnSubmit.disabled = true;

    try {
        const { error } = await supabase.auth.updateUser({
            password: newPassword
        });

        if (error) throw error;

        showNotification('Senha alterada com sucesso!', 'success');
        closeChangePasswordModal();

    } catch (error) {
        console.error('Erro ao alterar senha:', error);
        showNotification('Erro ao conectar com o servidor. Tente novamente.', 'error');
    } finally {
        btnSubmit.textContent = 'Alterar Senha';
        btnSubmit.disabled = false;
    }
});