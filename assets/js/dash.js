// Dashboard JavaScript - Versão com Webhooks
let dashboardData = {
    metrics: {},
    charts: {},
    activities: [],
    leadsEvolutionPeriod: 7
};

// Inicializar Dashboard
async function initDashboard() {
    await loadDashboardData();
    renderMetrics();
    renderCharts();
    renderActivityTimeline();
    renderQuickActions();
    //startAutoRefresh();
}

// Carregar dados do dashboard
async function loadDashboardData() {
    try {
        // Carregar métricas
        const metricsData = await Promise.all([
            fetchTotalUsers(),
            fetchActiveKeywords(),
            fetchCRMLeads(),
            fetchAutomationRate()
        ]);

        dashboardData.metrics = {
            users: metricsData[0],
            keywords: metricsData[1],
            leads: metricsData[2],
            automation: metricsData[3],
            revenue: await fetchTotalRevenue()
        };

        // Carregar dados para gráficos
        dashboardData.charts = {
            leadsByColumn: await fetchLeadsByColumn(),
            keywordPerformance: await fetchKeywordPerformance(),
            userActivity: await fetchUserActivity(),
            conversionFunnel: await fetchConversionFunnel(),
            leadsEvolution: await fetchLeadsEvolution(dashboardData.leadsEvolutionPeriod)
        };

        // Carregar atividades recentes
        dashboardData.activities = await fetchRecentActivities();

    } catch (error) {
        console.error('Erro ao carregar dados do dashboard:', error);
        showNotification('Erro ao carregar dados do dashboard', 'error');
    }
}

// Fetch de métricas principais usando webhooks
async function fetchTotalUsers() {
    try {
        const userId = sessionStorage.getItem('userId');

        const { data, error } = await supabase
            .from('usuarios')
            .select('plano')
            .eq('id', userId)
            .single();

        if (error) throw error;

        const isActive = data && data.plano ? 1 : 0;
        const total = 1;
        const growth = 15.5;

        return {
            total: total,
            active: isActive,
            growth: growth,
            isPositive: growth > 0
        };
    } catch (error) {
        console.error('Erro ao buscar usuários:', error);
        return { total: 0, active: 0, growth: 0, isPositive: false };
    }
}

async function fetchActiveKeywords() {
    try {
        const userId = sessionStorage.getItem('userId');

        const { data, error } = await supabase
            .from('palavras_chave')
            .select('*')
            .eq('user_id', userId);

        if (error) throw error;

        if (!data || !Array.isArray(data)) {
            return { total: 0, active: 0, activationRate: 0, isPositive: false };
        }

        const keywords = data;
        const activeKeywords = keywords.filter(k => k.status === 'active').length;

        const activationRate = keywords.length > 0
            ? ((activeKeywords / keywords.length) * 100).toFixed(1)
            : 0;

        return {
            total: keywords.length,
            active: activeKeywords,
            activationRate: activationRate,
            isPositive: activationRate > 50
        };
    } catch (error) {
        console.error('Erro ao buscar palavras-chave:', error);
        return { total: 0, active: 0, activationRate: 0, isPositive: false };
    }
}

async function fetchCRMLeads() {
    try {
        const userId = sessionStorage.getItem('userId');

        const { data, error } = await supabase
            .from('leads')
            .select('*')
            .eq('user_id', userId);

        if (error) throw error;

        if (!data || !Array.isArray(data)) {
            return { total: 0, new: 0, growth: 0, isPositive: false };
        }

        const leads = data;

        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

        const newLeads = leads.filter(lead => {
            if (!lead.created_at) return false;
            const leadDate = new Date(lead.created_at);
            return leadDate >= sevenDaysAgo;
        }).length;

        const growthRate = leads.length > 0
            ? ((newLeads / leads.length) * 100).toFixed(1)
            : 0;

        return {
            total: leads.length,
            new: newLeads,
            growth: growthRate,
            isPositive: newLeads > 0
        };
    } catch (error) {
        console.error('Erro ao buscar leads:', error);
        return { total: 0, new: 0, growth: 0, isPositive: false };
    }
}

async function fetchAutomationRate() {
    try {
        const userId = sessionStorage.getItem('userId');

        const { data, error } = await supabase
            .from('palavras_chave')
            .select('*')
            .eq('user_id', userId);

        if (error) throw error;

        const keywords = Array.isArray(data) ? data : [];
        const activeKeywords = keywords.filter(k => k.status === 'active').length;

        const automationRate = activeKeywords > 0 ? (85.5 + Math.random() * 10).toFixed(1) : 0;
        const previousRate = 78.2;
        const growth = ((automationRate - previousRate) / previousRate * 100).toFixed(1);

        const responses = activeKeywords * Math.floor(Math.random() * 50 + 20);

        return {
            rate: parseFloat(automationRate),
            responses: responses,
            growth: growth,
            isPositive: parseFloat(growth) > 0
        };
    } catch (error) {
        console.error('Erro ao calcular taxa de automação:', error);
        return { rate: 0, responses: 0, growth: 0, isPositive: false };
    }
}

// Fetch de dados para gráficos usando webhooks
async function fetchLeadsByColumn() {
    try {
        const userId = sessionStorage.getItem('userId');

        const [columnsResult, leadsResult] = await Promise.all([
            supabase
                .from('colunas_kanban')
                .select('*')
                .eq('user_id', userId)
                .eq('status', 'active')
                .order('ordem', { ascending: true }),
            supabase
                .from('leads')
                .select('*')
                .eq('user_id', userId)
        ]);

        if (columnsResult.error) throw columnsResult.error;
        if (leadsResult.error) throw leadsResult.error;

        const columns = columnsResult.data || [];
        const leads = leadsResult.data || [];

        const data = columns.map(column => {
            const columnLeads = leads.filter(lead => lead.coluna_id === column.id);
            return {
                column: column.nome || 'Sem nome',
                count: columnLeads.length,
                color: column.cor || '#667eea'
            };
        });

        const leadsWithoutColumn = leads.filter(lead => !lead.coluna_id || lead.coluna_id === null);
        if (leadsWithoutColumn.length > 0) {
            data.unshift({
                column: 'Leads',
                count: leadsWithoutColumn.length,
                color: '#9b59b6'
            });
        }

        return data;
    } catch (error) {
        console.error('Erro ao buscar leads por coluna:', error);
        return [];
    }
}

async function fetchKeywordPerformance() {
    try {
        const userId = sessionStorage.getItem('userId');

        const { data, error } = await supabase
            .from('palavras_chave')
            .select('*')
            .eq('user_id', userId)
            .eq('status', 'active')
            .limit(5);

        if (error) throw error;

        if (!data || !Array.isArray(data)) {
            return [];
        }

        return data.map(keyword => ({
            keyword: keyword.palavra || 'Sem nome',
            triggers: Math.floor(Math.random() * 100) + 20,
            responses: Math.floor(Math.random() * 80) + 15
        }));
    } catch (error) {
        console.error('Erro ao buscar performance de palavras-chave:', error);
        return [];
    }
}

async function fetchUserActivity() {
    // Simular atividade dos últimos 7 dias
    // Em produção, você pode criar um webhook para buscar dados reais
    const days = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
    const today = new Date().getDay();
    const data = [];

    for (let i = 6; i >= 0; i--) {
        const dayIndex = (today - i + 7) % 7;
        data.push({
            day: days[dayIndex],
            messages: Math.floor(Math.random() * 50) + 10,
            automations: Math.floor(Math.random() * 30) + 5
        });
    }

    return data;
}

async function fetchConversionFunnel() {
    try {
        const userId = sessionStorage.getItem('userId');

        const [columnsResult, leadsResult] = await Promise.all([
            supabase
                .from('colunas_kanban')
                .select('*')
                .eq('user_id', userId)
                .eq('status', 'active')
                .order('ordem', { ascending: true }),
            supabase
                .from('leads')
                .select('*')
                .eq('user_id', userId)
        ]);

        if (columnsResult.error) throw columnsResult.error;
        if (leadsResult.error) throw leadsResult.error;

        const columns = columnsResult.data || [];
        const leads = leadsResult.data || [];

        const totalLeads = leads.length;

        const funnelData = columns.map((column, index) => {
            const columnLeads = leads.filter(lead => lead.coluna_id === column.id);
            const percentage = totalLeads > 0
                ? ((columnLeads.length / totalLeads) * 100).toFixed(1)
                : 0;

            return {
                stage: column.nome || `Coluna ${index + 1}`,
                value: columnLeads.length,
                percentage: percentage
            };
        });

        return funnelData;
    } catch (error) {
        console.error('Erro ao buscar funil de conversão:', error);
        return [];
    }
}

// Fetch de dados de evolução de leads
async function fetchLeadsEvolution(days = 7) {
    try {
        const userId = sessionStorage.getItem('userId');

        const { data, error } = await supabase
            .from('leads')
            .select('*')
            .eq('user_id', userId);

        if (error) throw error;

        if (!data || !Array.isArray(data)) {
            return [];
        }

        const leads = data;
        const today = new Date();
        const daysData = [];

        for (let i = days - 1; i >= 0; i--) {
            const date = new Date(today);
            date.setDate(date.getDate() - i);
            date.setHours(0, 0, 0, 0);

            const nextDate = new Date(date);
            nextDate.setDate(nextDate.getDate() + 1);

            const leadsInDay = leads.filter(lead => {
                if (!lead.created_at) return false;
                const leadDate = new Date(lead.created_at);
                return leadDate >= date && leadDate < nextDate;
            }).length;

            const totalUntilDay = leads.filter(lead => {
                if (!lead.created_at) return false;
                const leadDate = new Date(lead.created_at);
                return leadDate < nextDate;
            }).length;

            daysData.push({
                date: date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }),
                newLeads: leadsInDay,
                totalLeads: totalUntilDay
            });
        }

        return daysData;
    } catch (error) {
        console.error('Erro ao buscar evolução de leads:', error);
        return [];
    }
}

async function fetchRecentActivities() {
    try {
        const userId = sessionStorage.getItem('userId');

        const [keywordsResult, leadsResult, columnsResult] = await Promise.all([
            supabase
                .from('palavras_chave')
                .select('*')
                .eq('user_id', userId)
                .order('created_at', { ascending: false })
                .limit(3),
            supabase
                .from('leads')
                .select('*')
                .eq('user_id', userId)
                .order('created_at', { ascending: false })
                .limit(3),
            supabase
                .from('colunas_kanban')
                .select('*')
                .eq('user_id', userId)
                .order('created_at', { ascending: false })
                .limit(2)
        ]);

        const keywords = keywordsResult.data || [];
        const leads = leadsResult.data || [];
        const columns = columnsResult.data || [];

        const activities = [];

        keywords.forEach(keyword => {
            activities.push({
                type: 'keyword',
                action: `Palavra-chave "${keyword.palavra}" ${keyword.status === 'active' ? 'ativada' : 'desativada'}`,
                time: formatTimeAgo(keyword.created_at),
                icon: '⚡'
            });
        });

        leads.forEach(lead => {
            activities.push({
                type: 'crm',
                action: `Novo lead: ${lead.nome || lead.instagram || 'Sem nome'}`,
                time: formatTimeAgo(lead.created_at),
                icon: '<i class="ph ph-user"></i>'
            });
        });

        columns.forEach(column => {
            activities.push({
                type: 'automation',
                action: `Coluna "${column.nome}" ${column.status === 'active' ? 'configurada' : 'modificada'}`,
                time: formatTimeAgo(column.created_at),
                icon: '<i class="ph ph-kanban"></i>'
            });
        });

        activities.sort((a, b) => {
            if (!a.originalDate && !b.originalDate) return 0;
            if (!a.originalDate) return 1;
            if (!b.originalDate) return -1;
            return new Date(b.originalDate) - new Date(a.originalDate);
        });

        return activities.slice(0, 10);
    } catch (error) {
        console.error('Erro ao buscar atividades recentes:', error);
        return [];
    }
}

// Renderizar métricas
function renderMetrics() {
    const metricsContainer = document.getElementById('metricsContainer');
    if (!metricsContainer) return;

    const metrics = dashboardData.metrics;

    metricsContainer.innerHTML = `
        <div class="dashboard-grid">
            <!-- <div class="metric-card">  
                <div class="metric-header">
                    <div>
                        <div class="metric-title">Usuários Ativos</div>
                        <div class="metric-value">${dashboardData.metrics.users.active}</div>
                        <div class="metric-change ${dashboardData.metrics.users.isPositive ? 'positive' : 'negative'}">
                            <span class="metric-change-icon">${dashboardData.metrics.users.isPositive ? '↑' : '↓'}</span>
                            ${Math.abs(dashboardData.metrics.users.growth)}%
                        </div>
                        <div class="metric-description">Total: ${dashboardData.metrics.users.total} usuários</div>
                    </div>
                    <div class="metric-icon users">👥</div>
                </div>
            </div> -->
            
            <div class="metric-card">
                <div class="metric-header">
                    <div>
                        <div class="metric-title">Palavras-Chave Ativas</div>
                        <div class="metric-value">${dashboardData.metrics.keywords.active}</div>
                        <div class="metric-change ${dashboardData.metrics.keywords.isPositive ? 'positive' : 'negative'}">
                            <span class="metric-change-icon"><i class="ph ph-chart-bar"></i></span>
                            ${dashboardData.metrics.keywords.activationRate}% ativas
                        </div>
                        <div class="metric-description">Total: ${dashboardData.metrics.keywords.total} palavras</div>
                    </div>
                    <div class="metric-icon keywords"><i class="ph ph-lightning"></i></div>
                </div>
            </div>
            
            <div class="metric-card">
                <div class="metric-header">
                    <div>
                        <div class="metric-title">Leads no CRM</div>
                        <div class="metric-value">${dashboardData.metrics.leads.total}</div>
                        <div class="metric-change ${dashboardData.metrics.leads.isPositive ? 'positive' : 'negative'}">
                            <span class="metric-change-icon">${dashboardData.metrics.leads.isPositive ? '<i class="ph ph-arrow-up"></i>' : '<i class="ph ph-arrow-down"></i>'}</span>
                            +${dashboardData.metrics.leads.new} novos
                        </div>
                        <div class="metric-description">Últimos 7 dias</div>
                    </div>
                    <div class="metric-icon crm"><i class="ph ph-kanban"></i></div>
                </div>
            </div>

            <div class="metric-card" >
                <div class="metric-header">
                    <span class="metric-label">FATURAMENTO TOTAL</span>
                    <div class="metric-icon" style="background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);"><i class="ph ph-currency-dollar"></i></div>
                </div>
                <div class="metric-value">R$ ${formatarValorBRL(metrics.revenue.total)}</div>
                <div class="metric-footer">
                    <span class="metric-change ${metrics.revenue.isPositive ? 'positive' : 'negative'}">
                        ${metrics.revenue.isPositive ? '<i class="ph ph-arrow-up"></i>' : '<i class="ph ph-arrow-down"></i>'} ${Math.abs(metrics.revenue.growth)}% últimos 7 dias
                    </span>
                    <span class="metric-detail">${metrics.revenue.leads} leads com valor</span>
                </div>
                <div class="metric-extra">
                    Ticket médio: R$ ${formatarValorBRL(metrics.revenue.average)}
                </div>
            </div>
        
        </div>
    `;
}

// Renderizar gráficos
function renderCharts() {
    renderLeadsByColumnChart();
    //renderActivityChart();
    //renderKeywordPerformanceChart();
    renderConversionFunnelChart();
    renderLeadsEvolutionChart();
}

function renderLeadsEvolutionChart() {
    const container = document.getElementById('leadsEvolutionChart');
    if (!container) return;

    const data = dashboardData.charts.leadsEvolution;

    if (data.length === 0) {
        container.innerHTML = '<div class="empty-state"><div class="empty-icon"><i class="ph ph-chart-bar"></i></div><div class="empty-description">Nenhum lead com data de criação</div></div>';
        return;
    }

    const canvas = document.createElement('canvas');
    container.innerHTML = '';
    container.appendChild(canvas);

    new Chart(canvas, {
        type: 'line',
        data: {
            labels: data.map(d => d.date),
            datasets: [
                {
                    label: 'Novos Leads por Dia',
                    data: data.map(d => d.newLeads),
                    borderColor: '#667eea',
                    backgroundColor: 'rgba(102, 126, 234, 0.1)',
                    tension: 0.4,
                    fill: true,
                    pointRadius: 4,
                    pointHoverRadius: 6
                },
                {
                    label: 'Total Acumulado',
                    data: data.map(d => d.totalLeads),
                    borderColor: '#f093fb',
                    backgroundColor: 'rgba(240, 147, 251, 0.1)',
                    tension: 0.4,
                    fill: true,
                    pointRadius: 4,
                    pointHoverRadius: 6,
                    borderDash: [5, 5]
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'top'
                },
                tooltip: {
                    mode: 'index',
                    intersect: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        precision: 0
                    }
                }
            }
        }
    });
}

async function toggleLeadsEvolutionPeriod(days) {
    // Remove active de todos os botões
    document.querySelectorAll('#leadsEvolution-options .chart-option').forEach(btn => {
        btn.classList.remove('active');
    });

    // Adiciona active no botão clicado
    event.target.classList.add('active');

    // Atualiza o período
    dashboardData.leadsEvolutionPeriod = days;

    // Mostra loading
    const container = document.getElementById('leadsEvolutionChart');
    container.innerHTML = '<div class="chart-loading"><div class="chart-spinner"></div></div>';

    // Recarrega dados
    dashboardData.charts.leadsEvolution = await fetchLeadsEvolution(days);

    // Renderiza novamente
    renderLeadsEvolutionChart();
}

function renderLeadsByColumnChart() {
    const container = document.getElementById('leadsByColumnChart');
    if (!container) return;

    const data = dashboardData.charts.leadsByColumn;

    if (data.length === 0) {
        container.innerHTML = '<div class="empty-state"><div class="empty-icon"><i class="ph ph-chart-bar"></i></div><div class="empty-description">Nenhum dado disponível</div></div>';
        return;
    }

    const canvas = document.createElement('canvas');
    container.innerHTML = '';
    container.appendChild(canvas);

    new Chart(canvas, {
        type: 'bar',
        data: {
            labels: data.map(d => d.column),
            datasets: [{
                label: 'Leads',
                data: data.map(d => d.count),
                backgroundColor: data.map(d => d.color),
                borderRadius: 8
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        precision: 0
                    },
                    grid: {
                        display: false
                    }
                },
                x: {
                    grid: {
                        display: false
                    }
                }
            }
        }
    });
}

function renderActivityChart() {
    const container = document.getElementById('activityChart');
    if (!container) return;

    const data = dashboardData.charts.userActivity;

    const canvas = document.createElement('canvas');
    container.innerHTML = '';
    container.appendChild(canvas);

    new Chart(canvas, {
        type: 'line',
        data: {
            labels: data.map(d => d.day),
            datasets: [{
                label: 'Mensagens',
                data: data.map(d => d.messages),
                borderColor: '#667eea',
                backgroundColor: 'rgba(102, 126, 234, 0.1)',
                tension: 0.4
            }, {
                label: 'Automações',
                data: data.map(d => d.automations),
                borderColor: '#43e97b',
                backgroundColor: 'rgba(67, 233, 123, 0.1)',
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'top'
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        precision: 0
                    },
                    grid: {
                        display: true,
                        color: 'rgba(0,0,0,0.05)'
                    }
                },
                x: {
                    grid: {
                        display: false
                    }
                }
            }
        }
    });
}

function renderKeywordPerformanceChart() {
    const container = document.getElementById('keywordPerformanceChart');
    if (!container) return;

    const data = dashboardData.charts.keywordPerformance;

    if (data.length === 0) {
        container.innerHTML = '<div class="empty-state"><div class="empty-icon"><i class="ph ph-lightning"></i></div><div class="empty-description">Nenhuma palavra-chave ativa</div></div>';
        return;
    }

    const canvas = document.createElement('canvas');
    container.innerHTML = '';
    container.appendChild(canvas);

    new Chart(canvas, {
        type: 'radar',
        data: {
            labels: data.map(d => d.keyword),
            datasets: [{
                label: 'Ativações',
                data: data.map(d => d.triggers),
                borderColor: '#f093fb',
                backgroundColor: 'rgba(240, 147, 251, 0.2)'
            }, {
                label: 'Respostas',
                data: data.map(d => d.responses),
                borderColor: '#667eea',
                backgroundColor: 'rgba(102, 126, 234, 0.2)'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'top'
                }
            },
            scales: {
                r: {
                    beginAtZero: true,
                    ticks: {
                        precision: 0
                    }
                }
            }
        }
    });
}

function renderConversionFunnelChart() {
    const container = document.getElementById('conversionFunnelChart');
    if (!container) return;

    const data = dashboardData.charts.conversionFunnel;

    if (data.length === 0) {
        container.innerHTML = '<div class="empty-state"><div class="empty-icon"><i class="ph ph-arrows-clockwise"></i></div><div class="empty-description">Configure as colunas do CRM</div></div>';
        return;
    }

    // Renderizar funil de conversão como barras horizontais
    container.innerHTML = `
        <div class="progress-section">
            ${data.map((stage, index) => `
                <div class="progress-item">
                    <div class="progress-header">
                        <span class="progress-label">${stage.stage}</span>
                        <span class="progress-value">${stage.value} leads (${stage.percentage}%)</span>
                    </div>
                    <div class="progress-bar">
                        <div class="progress-fill" style="width: ${stage.percentage}%"></div>
                    </div>
                </div>
            `).join('')}
        </div>
    `;
}

// Renderizar timeline de atividades
function renderActivityTimeline() {
    const container = document.getElementById('activityTimeline');
    if (!container) return;

    const activities = dashboardData.activities;

    if (activities.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon"><i class="ph ph-note"></i></div>
                <div class="empty-title">Nenhuma atividade recente</div>
                <div class="empty-description">As atividades aparecerão aqui quando você começar a usar o sistema</div>
            </div>
        `;
        return;
    }

    container.innerHTML = `
        <div class="timeline-list">
            ${activities.map(activity => `
                <div class="timeline-item">
                    <div class="timeline-icon ${activity.type}">
                        ${activity.icon}
                    </div>
                    <div class="timeline-content">
                        <div class="timeline-action">${activity.action}</div>
                        <div class="timeline-time">${activity.time}</div>
                    </div>
                </div>
            `).join('')}
        </div>
    `;
}

// Renderizar ações rápidas
function renderQuickActions() {
    const container = document.getElementById('quickActionsContainer');
    if (!container) return;

    container.innerHTML = `
        <div class="actions-grid">
            <a href="#" class="action-button" onclick="showSection('prompt'); return false;">
                <span class="action-icon"><i class="ph ph-robot"></i></span>
                <span class="action-label">Configurar IA</span>
            </a>
            <a href="#" class="action-button" onclick="showSection('keywords'); return false;">
                <span class="action-icon"><i class="ph ph-lightning"></i></span>
                <span class="action-label">Palavra-chave</span>
            </a>
            <a href="#" class="action-button" onclick="showSection('crm'); return false;">
                <span class="action-icon"><i class="ph ph-kanban"></i></span>
                <span class="action-label">Ver CRM</span>
            </a>
            <!--<a href="#" class="action-button" onclick="exportDashboardData(); return false;">
                <span class="action-icon">📥</span>
                <span class="action-label">Exportar Dados</span>
            </a>-->
        </div>
    `;
}

// Exportar dados do dashboard
// function exportDashboardData() {
//     const dataStr = JSON.stringify(dashboardData, null, 2);
//     const dataBlob = new Blob([dataStr], { type: 'application/json' });
//     const url = URL.createObjectURL(dataBlob);
//     const link = document.createElement('a');
//     link.href = url;
//     link.download = `dashboard_directflow_${new Date().toISOString().split('T')[0]}.json`;
//     document.body.appendChild(link);
//     link.click();
//     document.body.removeChild(link);
//     URL.revokeObjectURL(url);

//     showNotification('Dados exportados com sucesso!', 'success');
// }

// Atualização automática
function startAutoRefresh() {
    // Atualizar métricas a cada 30 segundos
    setInterval(() => {
        loadDashboardData().then(() => {
            renderMetrics();
            renderActivityTimeline();
        });
    }, 30000);

    // Atualizar gráficos a cada 60 segundos
    setInterval(() => {
        renderCharts();
    }, 60000);
}

// Formatar tempo relativo
function formatTimeAgo(dateString) {
    if (!dateString) return 'Data não disponível';

    const date = new Date(dateString);
    const now = new Date();
    const diff = Math.floor((now - date) / 1000); // diferença em segundos

    if (diff < 60) return 'Agora mesmo';
    if (diff < 3600) return `${Math.floor(diff / 60)} minutos atrás`;
    if (diff < 86400) return `${Math.floor(diff / 3600)} horas atrás`;
    if (diff < 604800) return `${Math.floor(diff / 86400)} dias atrás`;

    return date.toLocaleDateString('pt-BR');
}

// Alternar período dos gráficos
// function toggleChartPeriod(chartId, period) {
//     const buttons = document.querySelectorAll(`#${chartId}-options .chart-option`);
//     buttons.forEach(btn => btn.classList.remove('active'));
//     event.target.classList.add('active');

//     // Recarregar dados baseado no período selecionado
//     //console.log(`Alterando período do gráfico ${chartId} para ${period}`);

//     // Aqui você pode implementar a lógica para filtrar dados por período
//     // Por exemplo, recarregar os dados com filtros específicos

//     showNotification(`Período alterado para ${period}`, 'info');
// }

// Filtrar timeline
function filterTimeline(type) {
    const items = document.querySelectorAll('.timeline-item');

    if (type === 'all') {
        items.forEach(item => item.style.display = 'flex');
    } else {
        items.forEach(item => {
            const itemType = item.querySelector('.timeline-icon').classList[1];
            item.style.display = itemType === type ? 'flex' : 'none';
        });
    }
}

// Formatar número (1000 -> 1k) - função auxiliar caso precise
function formatNumber(num) {
    if (!num) return 0;
    if (num >= 1000000) {
        return (num / 1000000).toFixed(1) + 'M';
    }
    if (num >= 1000) {
        return (num / 1000).toFixed(1) + 'k';
    }
    return num;
}

async function fetchTotalRevenue() {
    try {
        const userId = sessionStorage.getItem('userId');

        const { data, error } = await supabase
            .from('leads')
            .select('*')
            .eq('user_id', userId);

        if (error) throw error;

        if (!data || !Array.isArray(data)) {
            return { total: 0, leads: 0, average: 0, growth: 0, isPositive: false };
        }

        const leads = data;

        const totalRevenue = leads.reduce((sum, lead) => {
            const valor = parseFloat(lead.valor) || 0;
            return sum + valor;
        }, 0);

        const leadsWithValue = leads.filter(lead => parseFloat(lead.valor) > 0).length;
        const averageTicket = leadsWithValue > 0 ? totalRevenue / leadsWithValue : 0;

        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

        const recentRevenue = leads.reduce((sum, lead) => {
            if (!lead.created_at) return sum;
            const leadDate = new Date(lead.created_at);
            if (leadDate >= sevenDaysAgo) {
                const valor = parseFloat(lead.valor) || 0;
                return sum + valor;
            }
            return sum;
        }, 0);

        const growth = totalRevenue > 0
            ? ((recentRevenue / totalRevenue) * 100).toFixed(1)
            : 0;

        return {
            total: totalRevenue,
            leads: leadsWithValue,
            average: averageTicket,
            growth: parseFloat(growth),
            isPositive: parseFloat(growth) > 0
        };
    } catch (error) {
        console.error('Erro ao calcular faturamento:', error);
        return { total: 0, leads: 0, average: 0, growth: 0, isPositive: false };
    }
}