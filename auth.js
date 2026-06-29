document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');

    // Simple Base64 "hashing" for demonstration.
    const simpleHash = (str) => {
        return btoa(str);
    };

    // Helper for themed SweetAlert popups
    const showToast = (icon, title, text) => {
        return Swal.fire({
            icon: icon,
            title: title,
            text: text,
            confirmButtonColor: '#4f46e5', // Theme primary
            background: document.body.classList.contains('dark-mode') ? '#1e293b' : '#ffffff',
            color: document.body.classList.contains('dark-mode') ? '#f9fafb' : '#1f2937'
        });
    };

    // Migrate old single-user state if present and not already migrated
    const migrateLegacyState = () => {
        const legacyStateStr = localStorage.getItem('finTrackState');
        if (legacyStateStr) {
            try {
                const legacyState = JSON.parse(legacyStateStr);
                if (legacyState && legacyState.user && legacyState.user.username) {
                    const username = legacyState.user.username;
                    const users = JSON.parse(localStorage.getItem('finTrackUsers') || '[]');
                    
                    // Add legacy user to users index if not already present
                    if (!users.some(u => u.username.toLowerCase() === username.toLowerCase())) {
                        users.push({
                            username: username,
                            password: legacyState.user.password || simpleHash('123456'), // fallback password if missing
                            name: legacyState.user.name || username
                        });
                        localStorage.setItem('finTrackUsers', JSON.stringify(users));
                    }
                    
                    // Copy state to user-specific key
                    if (!localStorage.getItem(`finTrackState_${username}`)) {
                        localStorage.setItem(`finTrackState_${username}`, legacyStateStr);
                    }
                }
            } catch (e) {
                console.error("Legacy migration failed:", e);
            }
        }
    };

    // Run migration
    migrateLegacyState();

    if (loginForm) {
        loginForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const username = loginForm.querySelector('#login-username').value.trim();
            const password = loginForm.querySelector('#login-password').value;

            if (!username || !password) {
                showToast('error', 'Missing Fields', 'Please fill in all fields.');
                return;
            }

            const users = JSON.parse(localStorage.getItem('finTrackUsers') || '[]');
            const matchedUser = users.find(u => u.username.toLowerCase() === username.toLowerCase() && u.password === simpleHash(password));

            if (matchedUser) {
                sessionStorage.setItem('isLoggedIn', 'true');
                sessionStorage.setItem('currentUser', matchedUser.username);
                window.location.href = 'index.html';
            } else {
                showToast('error', 'Invalid Credentials', 'Incorrect username or password.');
            }
        });
    }

    if (registerForm) {
        registerForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const username = registerForm.querySelector('#register-username').value.trim();
            const password = registerForm.querySelector('#register-password').value;
            const confirmPassword = registerForm.querySelector('#register-confirm-password').value;

            if (!username || !password || !confirmPassword) {
                showToast('error', 'Missing Fields', 'Please fill out all fields.');
                return;
            }
            
            // Simple username regex check (alphanumeric, 3-20 chars)
            if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) {
                showToast('error', 'Invalid Username', 'Username must be 3-20 characters long and contain only letters, numbers, and underscores.');
                return;
            }

            if (password.length < 6) {
                showToast('error', 'Weak Password', 'Password must be at least 6 characters long.');
                return;
            }
            if (password !== confirmPassword) {
                showToast('error', 'Passwords Do Not Match', 'Please re-enter your password.');
                return;
            }

            const users = JSON.parse(localStorage.getItem('finTrackUsers') || '[]');
            if (users.some(u => u.username.toLowerCase() === username.toLowerCase())) {
                showToast('error', 'Username Taken', 'This username is already in use. Please choose another.');
                return;
            }

            // Create new user record
            users.push({
                username: username,
                password: simpleHash(password),
                name: username
            });
            localStorage.setItem('finTrackUsers', JSON.stringify(users));

            // Initialize user-specific dashboard state
            const newState = {
                user: { username: username, name: username, currency: 'USD' },
                transactions: [],
                activeFilter: 'all',
                settings: { darkMode: false },
            };
            localStorage.setItem(`finTrackState_${username}`, JSON.stringify(newState));

            sessionStorage.setItem('isLoggedIn', 'true');
            sessionStorage.setItem('currentUser', username);
            
            Swal.fire({
                icon: 'success',
                title: 'Registration Successful!',
                text: 'Welcome to FinTrack Pro!',
                confirmButtonColor: '#4f46e5',
                timer: 1500,
                showConfirmButton: false
            }).then(() => {
                window.location.href = 'index.html';
            });
        });
    }
});