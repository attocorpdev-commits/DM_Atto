// ========== CONFIGURAÇÃO DO SUPABASE ==========

// Inicializa o cliente Supabase
const SUPABASE_URL = 'https://fcoeomxfqukknlguktge.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZjb2VvbXhmcXVra25sZ3VrdGdlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzEyMjIzOTEsImV4cCI6MjA4Njc5ODM5MX0.U0D6bMBs4QSoPlraL9etaJCx4rkUUoVvoKUEFZsjFgw';

window.supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

console.log('✅ Supabase inicializado com sucesso');

// ========== FUNÇÕES AUXILIARES DE AUTENTICAÇÃO ==========

/**
 * Obtém o usuário atualmente autenticado
 */
async function getCurrentUser() {
    const { data: { user }, error } = await supabase.auth.getUser();

    if (error) {
        console.error('Erro ao obter usuário:', error);
        return null;
    }

    return user;
}

/**
 * Obtém o ID do usuário autenticado
 */
async function getCurrentUserId() {
    const user = await getCurrentUser();
    return user ? user.id : null;
}

/**
 * Verifica se o usuário está autenticado
 */
async function isAuthenticated() {
    const user = await getCurrentUser();
    return user !== null;
}

/**
 * Faz logout do usuário
 */
async function signOut() {
    const { error } = await supabase.auth.signOut();

    if (error) {
        console.error('Erro ao fazer logout:', error);
        return false;
    }

    sessionStorage.clear();
    return true;
}

console.log('🚀 Funções de autenticação carregadas');
