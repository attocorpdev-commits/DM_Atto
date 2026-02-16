/* ========================================
   ATTO DM IA - TOUR GUIADO JAVASCRIPT
   ======================================== */

// Configuração dos passos do tour
const tourSteps = [
    {
        element: '#promptSection .card',
        title: '<i class="ph ph-robot"></i> Configure sua IA de Atendimento',
        description: 'Aqui você define como sua inteligência artificial vai conversar com seus clientes no Instagram. Seja específico sobre o tom, personalidade e informações que ela pode fornecer.',
        hint: 'Dica: Comece com um prompt simples e vá refinando conforme testa as conversas. A prática leva à perfeição!',
        position: 'bottom'
    },
    {
        element: '#keywordsSection .card',
        title: '<i class="ph ph-lightning"></i> Automação por Palavras-Chave',
        description: 'Crie gatilhos inteligentes baseados em palavras específicas. Quando um cliente mencionar "preço", "orçamento" ou "como comprar", a IA responde automaticamente com as informações configuradas.',
        hint: 'Dica: Use sinônimos e variações das mesmas palavras-chave para capturar mais intenções de compra.',
        position: 'bottom'
    },
    {
        element: '#crmSection .crm-tab-content',
        title: '<i class="ph ph-kanban"></i> Seu CRM Completo',
        description: 'Visualize e gerencie todos os seus contatos em um quadro Kanban intuitivo. Arraste os cards entre colunas para mudar o status do lead e nunca perca uma oportunidade de venda.',
        hint: 'Dica: Mova os leads conforme o andamento das conversas e acompanhe o andamento do funil!',
        position: 'bottom'
    },
    {
        element: '#dashboardSection',
        title: '<i class="ph ph-chart-line-up"></i> Dashboard completo para analise de resultados',
        description: 'Visualize no Dashboard de forma organizadas as principais informações como: Palavras-chave ativas, quantidade de leads, faturamento, gráfico de evolução de leads, distribuição de leads e funil de conversão. ',
        hint: 'Dica: Revise seus dados semanalmente para otimizar sua estratégia!',
        position: 'bottom'
    }
];

// Estado do tour
let tourState = {
    active: false,
    currentStep: 0,
    elements: {
        overlay: null,
        spotlight: null,
        tooltip: null,
        welcomeModal: null,
        helpButton: null
    }
};

// ========== FUNÇÕES PRINCIPAIS ==========

/**
 * Inicializa o sistema de tour
 */
function initTourSystem() {
    console.log('🎯 Sistema de Tour Guiado inicializado');

    // Criar botão de ajuda flutuante
    createHelpButton();

    // Verificar se é a primeira visita
    checkFirstVisit();
}

/**
 * Verifica se é a primeira visita do usuário
 */
// function checkFirstVisit() {
//     const tourCompleted = localStorage.getItem('directflow_tour_completed');
//     const userEmail = sessionStorage.getItem('userEmail');

//     if (!tourCompleted && userEmail) {
//         // Aguardar um pouco para garantir que a página carregou completamente
//         setTimeout(() => {
//             showWelcomeModal();
//         }, 3000);
//     }
// }

function checkFirstVisit() {
    const tourCompleted = localStorage.getItem('directflow_tour_completed');
    const userEmail = sessionStorage.getItem('userEmail');

    if (!tourCompleted && userEmail) {
        console.log('🎯 Primeira visita detectada. Aguardando página carregar...');

        // Aguardar carregamento COMPLETO da página (imagens, CSS, tudo)
        if (document.readyState === 'complete') {
            // Página já está completamente carregada
            console.log('✅ Página já carregada. Modal aparecerá em breve...');
            setTimeout(() => {
                showWelcomeModal();
            }, 2000);
        } else {
            // Aguardar evento 'load' (carregamento completo)
            window.addEventListener('load', () => {
                console.log('✅ Página carregada completamente. Modal aparecerá em breve...');
                setTimeout(() => {
                    showWelcomeModal();
                }, 2000);
            });
        }
    }
}

/**
 * Mostra o modal de boas-vindas
 */
function showWelcomeModal() {
    const modal = document.createElement('div');
    modal.className = 'tour-welcome-modal';
    modal.id = 'tourWelcomeModal';

    modal.innerHTML = `
        <div class="tour-welcome-content">
            <div class="tour-welcome-header">
                <div class="tour-welcome-icon"><i class="ph ph-hand-waving"></i></div>
                <h2>Bem-vindo ao ATTO DM IA!</h2>
                <p>Que tal fazer um tour rápido para conhecer a plataforma?</p>
            </div>
            <div class="tour-welcome-body">
                <div class="tour-welcome-feature">
                    <div class="tour-welcome-feature-icon"><i class="ph ph-robot"></i></div>
                    <div class="tour-welcome-feature-text">
                        <h3>IA Personalizada</h3>
                        <p>Configure sua inteligência artificial para atender no estilo da sua marca</p>
                    </div>
                </div>
                <div class="tour-welcome-feature">
                    <div class="tour-welcome-feature-icon"><i class="ph ph-lightning"></i></div>
                    <div class="tour-welcome-feature-text">
                        <h3>Automação Inteligente</h3>
                        <p>Respostas automáticas baseadas em palavras-chave específicas</p>
                    </div>
                </div>
                <div class="tour-welcome-feature">
                    <div class="tour-welcome-feature-icon"><i class="ph ph-kanban"></i></div>
                    <div class="tour-welcome-feature-text">
                        <h3>CRM Completo</h3>
                        <p>Gerencie todos os seus leads visualmente em um quadro Kanban</p>
                    </div>
                </div>
            </div>
            <div class="tour-welcome-footer">
                <button class="tour-welcome-btn tour-welcome-btn-skip" onclick="closeWelcomeModal(false)">
                    Pular Tour
                </button>
                <button class="tour-welcome-btn tour-welcome-btn-start" onclick="closeWelcomeModal(true)">
                    Começar Tour <i class="ph ph-rocket-launch"></i>
                </button>
            </div>
        </div>
    `;

    document.body.appendChild(modal);
    tourState.elements.welcomeModal = modal;
}

/**
 * Fecha o modal de boas-vindas
 */
function closeWelcomeModal(startTour) {
    const modal = document.getElementById('tourWelcomeModal');
    if (modal) {
        modal.style.animation = 'fadeOut 0.3s ease';
        setTimeout(() => {
            modal.remove();
            tourState.elements.welcomeModal = null;

            if (startTour) {
                startGuidedTour();
            } else {
                localStorage.setItem('directflow_tour_completed', 'true');
                showNotification('Você pode iniciar o tour a qualquer momento clicando no botão de ajuda', 'info');
            }
        }, 300);
    }
}

/**
 * Inicia o tour guiado
 */
function startGuidedTour() {
    console.log('🚀 Iniciando tour guiado...');

    tourState.active = true;
    tourState.currentStep = 0;

    // Ocultar botão de ajuda durante o tour
    if (tourState.elements.helpButton) {
        tourState.elements.helpButton.style.display = 'none';
    }

    // Criar elementos do tour
    createTourOverlay();
    showStep(tourState.currentStep);
}

/**
 * Cria o overlay e spotlight
 */
function createTourOverlay() {
    // Overlay escuro
    const overlay = document.createElement('div');
    overlay.className = 'tour-overlay';
    overlay.id = 'tourOverlay';
    document.body.appendChild(overlay);
    tourState.elements.overlay = overlay;

    // Spotlight (área iluminada)
    // const spotlight = document.createElement('div');
    // spotlight.className = 'tour-spotlight';
    // spotlight.id = 'tourSpotlight';
    // document.body.appendChild(spotlight);
    // tourState.elements.spotlight = spotlight;
}

/**
 * Mostra um passo específico do tour
 */
// function showStep(stepIndex) {
//     if (stepIndex < 0 || stepIndex >= tourSteps.length) {
//         console.error('❌ Índice de passo inválido:', stepIndex);
//         return;
//     }

//     const step = tourSteps[stepIndex];

//     // Garantir que a seção correta está visível
//     prepareStepSection(step);

//     // Aguardar um pouco para a seção ficar visível
//     setTimeout(() => {
//         const element = document.querySelector(step.element);

//         if (!element) {
//             console.error('❌ Elemento não encontrado:', step.element);
//             return;
//         }

//         positionSpotlight(element);
//         createTooltip(stepIndex, element, step);
//     }, 300);
// }


/**
 * Mostra um passo específico do tour
 */
function showStep(stepIndex) {
    if (stepIndex < 0 || stepIndex >= tourSteps.length) {
        console.error('❌ Índice de passo inválido:', stepIndex);
        return;
    }

    const step = tourSteps[stepIndex];
    console.log(`⏳ Preparando passo ${stepIndex + 1}...`);

    // Garantir que a seção correta está visível
    prepareStepSection(step);

    // Aguardar seção carregar e elemento estar disponível
    waitForElement(step.element, (element) => {
        console.log(`✅ Elemento do passo ${stepIndex + 1} carregado`);

        // Aguardar um pouco mais para garantir renderização completa
        setTimeout(() => {
            positionSpotlight(element);
            createTooltip(stepIndex, element, step);
        }, 300);
    }, 5000); // Timeout de 5 segundos
}

/**
 * Aguarda elemento estar disponível no DOM
 */
function waitForElement(selector, callback, timeout = 5000) {
    const startTime = Date.now();

    const checkElement = () => {
        const element = document.querySelector(selector);

        if (element) {
            // Elemento encontrado!
            callback(element);
        } else if (Date.now() - startTime < timeout) {
            // Ainda dentro do timeout, tenta novamente
            setTimeout(checkElement, 100);
        } else {
            // Timeout atingido
            console.error(`❌ Timeout: Elemento "${selector}" não foi encontrado em ${timeout}ms`);
            showNotification('Erro ao carregar etapa do tour. Tentando próxima...', 'error');

            // Tentar próximo passo automaticamente
            if (tourState.currentStep < tourSteps.length - 1) {
                nextStep();
            } else {
                skipTour();
            }
        }
    };

    checkElement();
}


/**
 * Prepara a seção para o passo (muda de aba se necessário)
 */
function prepareStepSection(step) {
    // Se o passo é sobre dashboard, mostrar seção de dashboard
    if (step.element.includes('dashboardSection')) {
        showSection('dashboard');
    }
    // Se o passo é sobre keywords, mostrar seção de keywords
    else if (step.element.includes('keywordsSection')) {
        showSection('keywords');
    }
    // Se o passo é sobre CRM, mostrar seção de CRM
    else if (step.element.includes('crmSection')) {
        showSection('crm');
    }
    // Se o passo é sobre Prompt, mostrar seção de Prompt
    else if (step.element.includes('promptSection')) {
        showSection('prompt');
    }
    // Caso contrário, mostrar dashboard (padrão)
    else {
        showSection('dashboard');
    }
}

/**
 * Posiciona o spotlight no elemento
 */
function positionSpotlight(element) {
    const spotlight = tourState.elements.spotlight;
    if (!spotlight) return;

    const rect = element.getBoundingClientRect();
    const padding = 10;

    spotlight.style.top = (rect.top - padding + window.scrollY) + 'px';
    spotlight.style.left = (rect.left - padding) + 'px';
    spotlight.style.width = (rect.width + padding * 2) + 'px';
    spotlight.style.height = (rect.height + padding * 2) + 'px';

    // Scroll suave para o elemento
    element.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

/**
 * Cria o tooltip explicativo
 */
function createTooltip(stepIndex, element, stepData) {
    // Remove tooltip anterior
    const oldTooltip = document.getElementById('tourTooltip');
    if (oldTooltip) oldTooltip.remove();

    const tooltip = document.createElement('div');
    tooltip.className = 'tour-tooltip';
    tooltip.id = 'tourTooltip';

    tooltip.innerHTML = `
        <div class="tour-tooltip-header">
            <span class="tour-step-counter">Passo ${stepIndex + 1} de ${tourSteps.length}</span>
        </div>
        <div class="tour-tooltip-body">
            <div class="tour-tooltip-title">${stepData.title}</div>
            <div class="tour-tooltip-description">${stepData.description}</div>
            ${stepData.hint ? `
                <div class="tour-hint">
                    <span class="tour-hint-icon"><i class="ph ph-lightbulb"></i></span>
                    <span>${stepData.hint}</span>
                </div>
            ` : ''}
        </div>
        <div class="tour-tooltip-footer">
            <div class="tour-progress">
                ${tourSteps.map((_, i) => `
                    <div class="tour-progress-dot ${i === stepIndex ? 'active' : ''}"></div>
                `).join('')}
            </div>
            <div class="tour-buttons">
                ${stepIndex > 0 ? '<button class="tour-btn tour-btn-prev" onclick="previousStep()">← Anterior</button>' : ''}
                <button class="tour-btn tour-btn-skip" onclick="skipTour()">Pular</button>
                ${stepIndex < tourSteps.length - 1
            ? '<button class="tour-btn tour-btn-next" onclick="nextStep()">Próximo →</button>'
            : '<button class="tour-btn tour-btn-finish" onclick="finishTour()">Finalizar</button>'
        }
            </div>
        </div>
    `;

    document.body.appendChild(tooltip);
    tourState.elements.tooltip = tooltip;

    // Posicionar tooltip
    setTimeout(() => {
        positionTooltip(tooltip, element, stepData.position);
    }, 10);
}

/**
 * Posiciona o tooltip em relação ao elemento
 */
function positionTooltip(tooltip, element, position) {
    // SEMPRE CENTRALIZAR O TOOLTIP NA TELA
    tooltip.style.position = 'fixed';
    tooltip.style.top = '50%';
    tooltip.style.left = '50%';
    tooltip.style.transform = 'translate(-50%, -50%)';
    tooltip.style.maxWidth = '500px';
    tooltip.style.width = '90%';

    // Garantir que está visível acima de tudo
    tooltip.style.zIndex = '1000000';
}

/**
 * Avança para o próximo passo
 */
function nextStep() {
    if (tourState.currentStep < tourSteps.length - 1) {
        tourState.currentStep++;
        showStep(tourState.currentStep);
    }
}

/**
 * Volta ao passo anterior
 */
function previousStep() {
    if (tourState.currentStep > 0) {
        tourState.currentStep--;
        showStep(tourState.currentStep);
    }
}

/**
 * Pula o tour
 */
function skipTour() {
    if (confirm('Tem certeza que deseja pular o tour?\n\nVocê pode iniciá-lo novamente a qualquer momento clicando no botão de ajuda no canto inferior direito.')) {
        endTour(false);
    }
}

/**
 * Finaliza o tour com celebração
 */
function finishTour() {
    // Criar confetes
    createConfetti();

    // Aguardar um pouco para mostrar confetes
    setTimeout(() => {
        showNotification('Parabéns! Você concluiu o tour!\n\nAgora você está pronto para automatizar seu atendimento no Instagram com IA!', 'success');
        endTour(true);
    }, 800);
}

/**
 * Encerra o tour
 */
function endTour(completed = false) {
    tourState.active = false;

    // Remover elementos do tour
    if (tourState.elements.overlay) {
        tourState.elements.overlay.remove();
        tourState.elements.overlay = null;
    }

    if (tourState.elements.spotlight) {
        tourState.elements.spotlight.remove();
        tourState.elements.spotlight = null;
    }

    if (tourState.elements.tooltip) {
        tourState.elements.tooltip.remove();
        tourState.elements.tooltip = null;
    }

    // Mostrar botão de ajuda novamente
    if (tourState.elements.helpButton) {
        tourState.elements.helpButton.style.display = 'flex';
    }

    // Salvar que o tour foi completado
    if (completed) {
        localStorage.setItem('directflow_tour_completed', 'true');
    }
}

/**
 * Cria confetes de celebração
 */
function createConfetti() {
    const colors = ['#667eea', '#764ba2', '#28a745', '#ffc107', '#dc3545', '#17a2b8'];
    const confettiCount = 60;

    for (let i = 0; i < confettiCount; i++) {
        setTimeout(() => {
            const confetti = document.createElement('div');
            confetti.className = 'confetti';
            confetti.style.left = Math.random() * window.innerWidth + 'px';
            confetti.style.top = '-10px';
            confetti.style.background = colors[Math.floor(Math.random() * colors.length)];
            confetti.style.animation = `confetti-fall ${2 + Math.random() * 2}s ease-out forwards`;
            confetti.style.animationDelay = Math.random() * 0.3 + 's';
            confetti.style.width = (5 + Math.random() * 10) + 'px';
            confetti.style.height = (5 + Math.random() * 10) + 'px';

            document.body.appendChild(confetti);

            setTimeout(() => confetti.remove(), 4000);
        }, i * 20);
    }
}

/**
 * Cria botão de ajuda flutuante
 */
function createHelpButton() {
    const button = document.createElement('button');
    button.className = 'tour-help-button';
    button.innerHTML = '<i class="ph ph-question"></i>';
    button.title = 'Iniciar Tour Guiado';
    button.onclick = restartTour;

    document.body.appendChild(button);
    tourState.elements.helpButton = button;
}

/**
 * Reinicia o tour
 */
function restartTour() {
    console.log('🔄 Reiniciando tour...');
    localStorage.removeItem('directflow_tour_completed');
    showWelcomeModal();
}

// ========== ATALHOS DE TECLADO ==========

document.addEventListener('keydown', (e) => {
    // Ctrl + Shift + T para desenvolvedores testarem
    if (e.ctrlKey && e.shiftKey && e.key === 'T') {
        e.preventDefault();
        restartTour();
    }

    // Durante o tour, permitir navegação com setas
    if (tourState.active) {
        if (e.key === 'ArrowRight' || e.key === 'Enter') {
            e.preventDefault();
            if (tourState.currentStep < tourSteps.length - 1) {
                nextStep();
            } else {
                finishTour();
            }
        } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            if (tourState.currentStep > 0) {
                previousStep();
            }
        } else if (e.key === 'Escape') {
            e.preventDefault();
            skipTour();
        }
    }
});

// ========== REDIMENSIONAMENTO ==========

let resizeTimeout;
window.addEventListener('resize', () => {
    if (tourState.active && tourState.elements.tooltip) {
        clearTimeout(resizeTimeout);
        resizeTimeout = setTimeout(() => {
            const step = tourSteps[tourState.currentStep];
            const element = document.querySelector(step.element);
            if (element) {
                positionSpotlight(element);
                positionTooltip(tourState.elements.tooltip, element, step.position);
            }
        }, 250);
    }
});

// // ========== INICIALIZAÇÃO ==========

// // Aguardar o DOM carregar
// if (document.readyState === 'loading') {
//     document.addEventListener('DOMContentLoaded', initTourSystem);
// } else {
//     initTourSystem();
// }

// console.log('✅ Tour Guiado do ATTO DM IA carregado com sucesso!');

// ========== INICIALIZAÇÃO ==========

/**
 * Aguarda o carregamento COMPLETO da página
 * - DOMContentLoaded: HTML carregado
 * - window.load: Imagens, CSS, scripts carregados
 * - Loading overlay: Animação de loading finalizada
 */
function waitForPageLoad() {
    console.log('⏳ Aguardando carregamento completo da página...');

    // Aguardar o evento 'load' (página completamente carregada)
    if (document.readyState === 'complete') {
        // Página já carregada
        initAfterLoad();
    } else {
        // Aguardar carregamento completo
        window.addEventListener('load', initAfterLoad);
    }
}

/**
 * Inicializa o tour após carregamento completo
 */
function initAfterLoad() {
    console.log('✅ Página completamente carregada');

    // Aguardar o loading overlay desaparecer (se existir)
    const loadingOverlay = document.getElementById('loadingOverlay');

    if (loadingOverlay) {
        // Verificar se loading está visível
        const isLoadingVisible = loadingOverlay.style.display !== 'none' &&
            !loadingOverlay.classList.contains('hidden');

        if (isLoadingVisible) {
            console.log('⏳ Aguardando loading overlay desaparecer...');

            // Aguardar até o loading desaparecer
            const checkLoading = setInterval(() => {
                const isStillVisible = loadingOverlay.style.display !== 'none' &&
                    !loadingOverlay.classList.contains('hidden');

                if (!isStillVisible) {
                    clearInterval(checkLoading);
                    console.log('✅ Loading overlay removido');
                    // Aguardar mais um pouco para garantir
                    setTimeout(() => {
                        initTourSystem();
                    }, 500);
                }
            }, 100);

            // Timeout de segurança (10 segundos)
            setTimeout(() => {
                clearInterval(checkLoading);
                console.log('⚠️ Timeout: Iniciando tour mesmo com loading');
                initTourSystem();
            }, 10000);
        } else {
            // Loading já não está visível
            setTimeout(() => {
                initTourSystem();
            }, 500);
        }
    } else {
        // Não existe loading overlay, iniciar direto
        setTimeout(() => {
            initTourSystem();
        }, 500);
    }
}

// Iniciar processo de carregamento
waitForPageLoad();

console.log('✅ Tour Guiado do ATTO DM IA carregado com sucesso!');