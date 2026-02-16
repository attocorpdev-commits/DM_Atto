// ========== LOGIN SCRIPT ==========

document.getElementById('loginForm')?.addEventListener('submit', async function (e) {
    e.preventDefault();

    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const errorMessage = document.getElementById('errorMessage');
    const btnLogin = document.querySelector('.btn-login');

    btnLogin.textContent = 'Entrando...';
    btnLogin.disabled = true;
    errorMessage.style.display = 'none';

    try {
        // Autenticação com Supabase
        const { data, error } = await supabase.auth.signInWithPassword({
            email: email,
            password: password
        });

        if (error) {
            console.error('Erro ao fazer login:', error);
            errorMessage.textContent = error.message === 'Invalid login credentials'
                ? 'E-mail ou senha incorretos'
                : 'Erro ao fazer login. Tente novamente.';
            errorMessage.style.display = 'block';
            btnLogin.textContent = 'Entrar';
            btnLogin.disabled = false;
            return;
        }

        if (data.user) {
            // Salva informações da sessão
            sessionStorage.setItem('userEmail', email);
            sessionStorage.setItem('isLoggedIn', 'true');
            sessionStorage.setItem('userId', data.user.id);

            // Cria registro do usuário na tabela usuarios se não existir
            const { data: existingUser } = await supabase
                .from('usuarios')
                .select('id')
                .eq('id', data.user.id)
                .single();

            if (!existingUser) {
                await supabase.from('usuarios').insert({
                    id: data.user.id,
                    email: email,
                    plano: 'gratuito'
                });
            }

            window.location.href = 'painel.html';
        }

    } catch (error) {
        console.error('Erro ao fazer login:', error);
        errorMessage.textContent = 'Erro ao conectar com o servidor. Verifique sua conexão.';
        errorMessage.style.display = 'block';
        btnLogin.textContent = 'Entrar';
        btnLogin.disabled = false;
    }
});

function openResetModal(event) {
    event.preventDefault();
    document.getElementById('resetModal').classList.add('show');
    document.getElementById('resetEmail').value = '';
    document.getElementById('successModal').style.display = 'none';
}

function closeResetModal() {
    document.getElementById('resetModal').classList.remove('show');
}

async function resetPassword() {
    const email = document.getElementById('resetEmail').value.trim();
    const btnConfirm = event.target;
    const successModal = document.getElementById('successModal');

    if (!email) {
        showNotification('Por favor, informe seu e-mail', 'warning');
        return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        showNotification('Por favor, informe um e-mail válido', 'warning');
        return;
    }

    btnConfirm.textContent = 'Enviando...';
    btnConfirm.disabled = true;

    try {
        // Envia email de recuperação de senha via Supabase
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
            redirectTo: window.location.origin + '/index.html'
        });

        if (error) {
            console.error('Erro ao resetar senha:', error);
            showNotification('Erro ao enviar e-mail. Verifique se o e-mail está cadastrado.', 'error');
        } else {
            successModal.style.display = 'block';
            document.getElementById('resetEmail').value = '';

            setTimeout(() => {
                closeResetModal();
            }, 3000);
        }

    } catch (error) {
        console.error('Erro ao resetar senha:', error);
        showNotification('Erro ao conectar com o servidor. Tente novamente.', 'error');
    } finally {
        btnConfirm.textContent = 'Enviar Nova Senha';
        btnConfirm.disabled = false;
    }
}

document.addEventListener('click', function (event) {
    const modal = document.getElementById('resetModal');
    if (event.target === modal) {
        closeResetModal();
    }
});

function showNotification(message, type = 'info') {
    const existingNotifications = document.querySelectorAll('.notification');
    existingNotifications.forEach(n => n.remove());

    const icons = {
        error: '❌',
        success: '✓',
        warning: '⚠️',
        info: 'ℹ️'
    };

    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <span class="notification-icon">${icons[type]}</span>
        <span>${message}</span>
        <button class="notification-close" onclick="this.parentElement.remove()">✕</button>
    `;

    document.body.appendChild(notification);

    setTimeout(() => {
        if (notification.parentElement) {
            notification.remove();
        }
    }, 3000);
}
