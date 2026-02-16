// ========== REGISTER SCRIPT ==========

document.getElementById('registerForm')?.addEventListener('submit', async function (e) {
    e.preventDefault();

    const name = document.getElementById('name').value.trim();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    const errorMessage = document.getElementById('errorMessage');
    const btnRegister = document.querySelector('.btn-login');

    // Validações
    if (!name) {
        errorMessage.textContent = 'Por favor, informe seu nome';
        errorMessage.style.display = 'block';
        return;
    }

    if (password.length < 6) {
        errorMessage.textContent = 'A senha deve ter no mínimo 6 caracteres';
        errorMessage.style.display = 'block';
        return;
    }

    if (password !== confirmPassword) {
        errorMessage.textContent = 'As senhas não coincidem';
        errorMessage.style.display = 'block';
        return;
    }

    btnRegister.textContent = 'Criando conta...';
    btnRegister.disabled = true;
    errorMessage.style.display = 'none';

    try {
        // Criar usuário no Supabase Auth
        const { data, error } = await supabase.auth.signUp({
            email: email,
            password: password,
            options: {
                data: {
                    full_name: name
                }
            }
        });

        if (error) {
            console.error('Erro ao criar conta:', error);

            // Mensagens de erro mais amigáveis
            if (error.message.includes('already registered')) {
                errorMessage.textContent = 'Este e-mail já está cadastrado';
            } else if (error.message.includes('invalid email')) {
                errorMessage.textContent = 'E-mail inválido';
            } else {
                errorMessage.textContent = error.message || 'Erro ao criar conta. Tente novamente.';
            }
            errorMessage.style.display = 'block';
            btnRegister.textContent = 'Criar conta';
            btnRegister.disabled = false;
            return;
        }

        if (data.user) {
            // Criar registro na tabela usuarios
            const { error: insertError } = await supabase
                .from('usuarios')
                .insert({
                    id: data.user.id,
                    email: email,
                    plano: 'gratuito'
                });

            if (insertError) {
                console.error('Erro ao criar registro de usuário:', insertError);
            }

            // Mostra mensagem de sucesso
            errorMessage.style.display = 'block';
            errorMessage.style.background = '#10b981';
            errorMessage.style.color = 'white';
            errorMessage.textContent = '✓ Conta criada com sucesso! Redirecionando...';

            // Aguarda um momento e redireciona para login
            setTimeout(() => {
                window.location.href = 'index.html';
            }, 2000);
        }

    } catch (error) {
        console.error('Erro ao criar conta:', error);
        errorMessage.textContent = 'Erro ao conectar com o servidor. Verifique sua conexão.';
        errorMessage.style.display = 'block';
        btnRegister.textContent = 'Criar conta';
        btnRegister.disabled = false;
    }
});
