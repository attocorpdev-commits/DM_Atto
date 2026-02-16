// ========== CONFIGURAÇÕES DO SISTEMA ==========

const CONFIG = {
    "app": {
        "nome": "ATTO DM IA",
        "versao": "2.1.0",
        "ambiente": "production",
        "modoDemo": false
    }
};

// Carrega as configurações (síncrono)
function loadConfig() {
    console.log('✅ Configurações carregadas:', CONFIG);
    return CONFIG;
}

// Inicializa configurações
console.log('🚀 Sistema ATTO DM IA carregado');

// Verifica se está em modo demo
function isDemoMode() {
    return CONFIG.app.modoDemo === true;
}

// Bloqueia ação em modo demo
function blockIfDemo(message = 'Esta ação está desabilitada no modo demonstração') {
    if (isDemoMode()) {
        showNotification(message, 'warning');
        return true;
    }
    return false;
}

// Adiciona badge de demo ao sistema
function initDemoMode() {
    if (isDemoMode()) {
        // Adiciona badge visual no navbar
        const navbar = document.querySelector('.navbar-left h1');
        if (navbar) {
            navbar.innerHTML += ' <span style="background: #f59e0b; color: white; padding: 4px 10px; border-radius: 6px; font-size: 12px; font-weight: 600; margin-left: 10px;">DEMO</span>';
        }

        console.log('🎭 Sistema rodando em MODO DEMONSTRAÇÃO');
    }
}