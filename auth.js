(function() {
    const USERS_KEY = 'minesweeper_users';
    
    function loadUsers() {
        const stored = localStorage.getItem(USERS_KEY);
        if (!stored) return [];
        try {
            const parsed = JSON.parse(stored);
            return Array.isArray(parsed) ? parsed : [];
        } catch(e) {
            return [];
        }
    }
    
    function saveUsers(users) {
        localStorage.setItem(USERS_KEY, JSON.stringify(users));
    }
    
    function showAuthModal() {
        const modal = document.getElementById('authModal');
        const gameContent = document.getElementById('gameContent');
        if (modal) modal.classList.remove('hidden');
        if (gameContent) gameContent.classList.add('hidden');
    }
    
    function hideAuthModal() {
        const modal = document.getElementById('authModal');
        const gameContent = document.getElementById('gameContent');
        if (modal) modal.classList.add('hidden');
        if (gameContent) gameContent.classList.remove('hidden');
    }
    
    window.login = function(username, password) {
        const users = loadUsers();
        const user = users.find(u => u.username === username && u.password === password);
        if (user) {
            localStorage.setItem('currentUser', username);
            hideAuthModal();
            const userSpan = document.getElementById('currentUser');
            if (userSpan) userSpan.textContent = `👤 ${username}`;
            
            if (window.setDifficulty) {
                window.setDifficulty('medium');
            }
            if (window.renderLeaderboard) {
                window.renderLeaderboard('medium');
            }
            return true;
        }
        return false;
    };
    
    window.register = function(username, password) {
        const users = loadUsers();
        
        if (users.find(u => u.username === username)) {
            return { success: false, error: 'Пользователь уже существует' };
        }
        if (username.length < 3) {
            return { success: false, error: 'Логин должен быть минимум 3 символа' };
        }
        if (password.length < 4) {
            return { success: false, error: 'Пароль должен быть минимум 4 символа' };
        }
        
        users.push({ 
            username, 
            password, 
            records: { 
                easy: [], 
                medium: [], 
                hard: [], 
                custom: [] 
            } 
        });
        saveUsers(users);
        return { success: true };
    };
    
    window.logout = function() {
        localStorage.removeItem('currentUser');
        showAuthModal();
        const loginUser = document.getElementById('loginUser');
        const loginPass = document.getElementById('loginPass');
        const regUser = document.getElementById('regUser');
        const regPass = document.getElementById('regPass');
        const regConfirm = document.getElementById('regPassConfirm');
        
        if (loginUser) loginUser.value = '';
        if (loginPass) loginPass.value = '';
        if (regUser) regUser.value = '';
        if (regPass) regPass.value = '';
        if (regConfirm) regConfirm.value = '';
        
        const loginError = document.getElementById('loginError');
        const regError = document.getElementById('regError');
        if (loginError) loginError.classList.add('hidden');
        if (regError) regError.classList.add('hidden');
    };
    
    document.addEventListener('DOMContentLoaded', function() {
        console.log('Auth.js loaded');
        
        const loginTab = document.querySelector('.auth-tab[data-tab="login"]');
        const registerTab = document.querySelector('.auth-tab[data-tab="register"]');
        const loginPanel = document.getElementById('loginPanel');
        const registerPanel = document.getElementById('registerPanel');
        const loginBtn = document.getElementById('loginBtn');
        const registerBtn = document.getElementById('registerBtn');
        const logoutBtn = document.getElementById('logoutBtn');
        
        if (loginTab && registerTab && loginPanel && registerPanel) {
            loginTab.addEventListener('click', function() {
                loginTab.classList.add('active');
                registerTab.classList.remove('active');
                loginPanel.classList.add('active');
                registerPanel.classList.remove('active');
            });
            
            registerTab.addEventListener('click', function() {
                registerTab.classList.add('active');
                loginTab.classList.remove('active');
                registerPanel.classList.add('active');
                loginPanel.classList.remove('active');
            });
        }
        
        if (loginBtn) {
            loginBtn.addEventListener('click', function() {
                console.log('Login button clicked');
                const username = document.getElementById('loginUser').value.trim();
                const password = document.getElementById('loginPass').value;
                const errorDiv = document.getElementById('loginError');
                
                if (!username || !password) {
                    if (errorDiv) {
                        errorDiv.textContent = 'Заполните все поля';
                        errorDiv.classList.remove('hidden');
                    }
                    return;
                }
                
                if (window.login(username, password)) {
                    if (errorDiv) errorDiv.classList.add('hidden');
                } else {
                    if (errorDiv) {
                        errorDiv.textContent = 'Неверный логин или пароль';
                        errorDiv.classList.remove('hidden');
                    }
                }
            });
        } else {
            console.error('loginBtn not found');
        }
        
        if (registerBtn) {
            registerBtn.addEventListener('click', function() {
                console.log('Register button clicked');
                const username = document.getElementById('regUser').value.trim();
                const password = document.getElementById('regPass').value;
                const confirm = document.getElementById('regPassConfirm').value;
                const errorDiv = document.getElementById('regError');
                
                if (!username || !password || !confirm) {
                    if (errorDiv) {
                        errorDiv.textContent = 'Заполните все поля';
                        errorDiv.classList.remove('hidden');
                    }
                    return;
                }
                
                if (password !== confirm) {
                    if (errorDiv) {
                        errorDiv.textContent = 'Пароли не совпадают';
                        errorDiv.classList.remove('hidden');
                    }
                    return;
                }
                
                const result = window.register(username, password);
                if (result.success) {
                    if (errorDiv) errorDiv.classList.add('hidden');
                    if (loginTab) loginTab.click();
                    const loginUser = document.getElementById('loginUser');
                    const loginPass = document.getElementById('loginPass');
                    if (loginUser) loginUser.value = username;
                    if (loginPass) loginPass.value = password;
                    const loginError = document.getElementById('loginError');
                    if (loginError) loginError.classList.add('hidden');
                    console.log('Registration successful!');
                } else {
                    if (errorDiv) {
                        errorDiv.textContent = result.error;
                        errorDiv.classList.remove('hidden');
                    }
                }
            });
        } else {
            console.error('registerBtn not found');
        }
        
        if (logoutBtn) {
            logoutBtn.addEventListener('click', function() {
                console.log('Logout button clicked');
                window.logout();
            });
        }
        
        const currentUser = localStorage.getItem('currentUser');
        if (currentUser) {
            hideAuthModal();
            const userSpan = document.getElementById('currentUser');
            if (userSpan) userSpan.textContent = `👤 ${currentUser}`;
            if (window.setDifficulty) {
                window.setDifficulty('medium');
            }
            if (window.renderLeaderboard) {
                window.renderLeaderboard('medium');
            }
        } else {
            showAuthModal();
        }
    });
})();