const DB_KEY = 'link_social_db_v2';

const predefinedUsers = [
    { id: 'u1', username: 'aurel_faure', name: 'Aurélien Faure', avatar: 'https://images.unsplash.com/photo-1527980965255-d3b416303d12?q=80&w=150&auto=format&fit=crop', flag: '🇫🇷', stats: 87 },
    { id: 'u2', username: 'luna.travels', name: 'Luna Belle', avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?q=80&w=150&auto=format&fit=crop', flag: '🇻🇳', stats: 42 },
    { id: 'u3', username: 'max.explore', name: 'Maxime', avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?q=80&w=150&auto=format&fit=crop', flag: '🇨🇦', stats: 15 },
    { id: 'u4', username: 'sofia.m', name: 'Sofia Martins', avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?q=80&w=150&auto=format&fit=crop', flag: '🇵🇹', stats: 55 }
];

const predefinedPosts = [
    { id: 'p1', authorId: 'u2', image: 'https://images.unsplash.com/photo-1522083115900-6817417e2978?q=80&w=600&auto=format&fit=crop', content: 'Coucher de soleil fantastique à Paris ! 🌇', location: 'Paris, France', tags: '#sunset #city', gradient: 'blue-gradient', timestamp: Date.now() - 3600000 },
    { id: 'p2', authorId: 'u3', image: 'https://images.unsplash.com/photo-1499856871958-5b9627545d1a?q=80&w=600&auto=format&fit=crop', content: 'Balade du dimanche...', location: 'Lyon, France', tags: '#chill #sunday', gradient: 'green-gradient', timestamp: Date.now() - 7200000 }
];

const predefinedTrips = [
    { id: 't1', authorId: 'u3', city: 'Phoenix, Arizona, USA', content: 'Would you like a phoenix-walk around the city, drive through the desert, and end the day together on a quiet rooftop in Scottsdale?', gradient: 'blue-gradient', timestamp: Date.now() - 1000000 },
    { id: 't2', authorId: 'u4', city: 'Salvador, Brazil', content: 'Hey! come with me to Salvador, I\'ll show you the colorful streets of Pelourinho, we\'ll try some yummy acarajé.', gradient: 'green-gradient', timestamp: Date.now() - 500000 }
];

const initialData = {
    users: predefinedUsers,
    groups: [],
    posts: predefinedPosts,
    trips: predefinedTrips,
    messages: [
        { id: 'm1', senderId: 'u4', receiverId: 'u1', text: 'Hey! I saw you\'re exploring soon!', timestamp: Date.now() - 3600000 },
        { id: 'm2', senderId: 'u1', receiverId: 'u4', text: 'Yes, looking forward to it.', timestamp: Date.now() - 3500000 },
        { id: 'm3', senderId: 'u2', receiverId: 'u1', text: 'Are you still in Spain?', timestamp: Date.now() - 50000 }
    ]
};

let db = JSON.parse(localStorage.getItem(DB_KEY));
if (!db) {
    db = initialData;
    saveDb();
}
if (!db.groups) {
    db.groups = [];
    saveDb();
}
if (!db.trips) {
    db.trips = [];
    saveDb();
}

function saveDb() {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
}

let currentUser = null;
let currentChatUser = null;
let uploadedImageBase64 = null;
let chatUploadedImageBase64 = null;
let editProfileUploadedImageBase64 = null;

// DOM Elements
const appContent = document.getElementById('content');
const bottomBar = document.getElementById('bottom-bar');
const viewLogin = document.getElementById('view-login');
const navItems = document.querySelectorAll('.nav-item');
const views = document.querySelectorAll('.view');
const indicator = document.querySelector('.nav-indicator');

document.addEventListener('DOMContentLoaded', () => {
    initLoginScreen();
    setupNavigation();
    setupModals();
    loadDataFromServer();
});

async function loadDataFromServer() {
    try {
        const [msgRes, grpRes, usrRes, pstRes, tripRes] = await Promise.all([
            fetch('https://deliveryproject.onrender.com/api/messages').catch(() => null),
            fetch('https://deliveryproject.onrender.com/api/groups').catch(() => null),
            fetch('https://deliveryproject.onrender.com/api/users').catch(() => null),
            fetch('https://deliveryproject.onrender.com/api/posts').catch(() => null),
            fetch('https://deliveryproject.onrender.com/api/trips').catch(() => null)
        ]);

        if (usrRes && usrRes.ok) {
            const uData = await usrRes.json();
            if (uData.users && uData.users.length > 0) {
                db.users = uData.users;
            } else {
                for (const u of db.users) {
                    await fetch('https://deliveryproject.onrender.com/api/users', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(u)
                    });
                }
            }
        }

        if (pstRes && pstRes.ok) {
            const pData = await pstRes.json();
            if (pData.posts && pData.posts.length > 0) {
                db.posts = pData.posts;
            } else {
                for (const p of db.posts) {
                    await fetch('https://deliveryproject.onrender.com/api/posts', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(p)
                    });
                }
            }
        }

        if (tripRes && tripRes.ok) {
            const tData = await tripRes.json();
            if (tData.trips && tData.trips.length > 0) {
                db.trips = tData.trips;
            } else {
                for (const t of db.trips) {
                    await fetch('https://deliveryproject.onrender.com/api/trips', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(t)
                    });
                }
            }
        }

        if (grpRes && grpRes.ok) {
            const gData = await grpRes.json();
            if (gData.groups) db.groups = gData.groups;
        }

        if (msgRes && msgRes.ok) {
            const data = await msgRes.json();
            if (data.messages && data.messages.length > 0) {
                db.messages = data.messages.map(m => {
                    return { ...m, reactions: typeof m.reactions === 'string' ? JSON.parse(m.reactions) : (m.reactions || {}) };
                });
            } else {
                for (const msg of db.messages) {
                    await fetch('https://deliveryproject.onrender.com/api/messages', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(msg)
                    });
                }
            }
        }
        
        saveDb();
        
        initLoginScreen();
        if (currentUser) {
            currentUser = db.users.find(u => u.id === currentUser.id);
            renderApp();
        }

    } catch (err) {
        console.error("Serveur injoignable, l'application fonctionnera en mode local.", err);
    }
}

// --- Authentication ---
function initLoginScreen() {
    const list = document.getElementById('login-users-list');
    list.innerHTML = '';
    db.users.forEach(user => {
        const item = document.createElement('div');
        item.className = 'login-user-item';
        item.innerHTML = `
            <img src="${user.avatar}" alt="${user.name}">
            <div>
                <div class="login-name">${user.name} <span class="flag">${user.flag}</span></div>
                <div class="login-handle">@${user.username}</div>
            </div>
        `;
        item.addEventListener('click', () => loginAs(user.id));
        list.appendChild(item);
    });
}

function loginAs(userId) {
    currentUser = db.users.find(u => u.id === userId);
    
    // Hide login, show app
    viewLogin.classList.remove('active');
    appContent.style.display = 'block';
    bottomBar.style.display = 'block';
    
    // Default to home view
    document.querySelector('.nav-item[data-target="view-home"]').click();
    
    renderApp();
}

function logout() {
    currentUser = null;
    appContent.style.display = 'none';
    bottomBar.style.display = 'none';
    views.forEach(v => v.classList.remove('active'));
    viewLogin.classList.add('active');
}

document.getElementById('logout-btn').addEventListener('click', logout);

// --- Rendering Core ---
function renderApp() {
    renderFeed();
    renderMessagesList();
    renderTrips();
    renderProfile();
}

function getUser(id) {
    return db.users.find(u => u.id === id);
}

function getEntity(id) {
    if (id && id.startsWith('g_')) {
        const group = db.groups.find(g => g.id === id);
        if (group) {
            return {
                id: group.id,
                name: group.name,
                isGroup: true,
                avatar: '', 
                flag: ''
            };
        }
    }
    return db.users.find(u => u.id === id);
}

// Feed Generation
function renderFeed() {
    const container = document.getElementById('feed-container');
    container.innerHTML = '';
    
    // Sort posts by newest
    const sortedPosts = [...db.posts].sort((a, b) => b.timestamp - a.timestamp);
    
    sortedPosts.forEach(post => {
        const author = getUser(post.authorId);
        const card = document.createElement('div');
        card.className = 'post-card';
        card.innerHTML = `
            <div class="post-image-container">
                ${post.authorId === currentUser.id ? `<button class="post-delete-btn" onclick="deletePost('${post.id}')"><i class="fa-solid fa-trash"></i></button>` : ''}
                <img src="${post.image}" class="post-img" alt="Post photo">
                <div class="post-gradient top ${post.gradient || 'blue'}"></div>
                <h3 class="post-name-overlay">${author.name}</h3>
                <div class="post-gradient bottom"></div>
                <div class="post-location-overlay">
                    <p><i class="fa-solid fa-location-dot"></i> ${post.location}</p>
                    <p class="post-tags">${post.tags}</p>
                </div>
            </div>
            <div class="post-text-container">
                <p class="post-msg">${post.content}</p>
                <div class="post-user-info">
                    <img src="${author.avatar}" alt="${author.name}" class="avatar-small">
                    <div class="user-details">
                        <span class="user-name">${author.name}</span>
                        <span class="user-handle">@${author.username}</span>
                    </div>
                    ${author.id !== currentUser.id ? `<button class="add-user-btn" onclick="openChat('${author.id}')"><i class="fa-solid fa-message"></i></button>` : ''}
                </div>
            </div>
        `;
        container.appendChild(card);
    });
}

// Profile Rendering
function renderProfile() {
    const headerContainer = document.getElementById('profile-header-container');
    const postsContainer = document.getElementById('profile-posts-container');
    document.getElementById('profile-visited-count').textContent = currentUser.stats;

    headerContainer.innerHTML = `
        <div class="avatar-container main-profile">
            <img src="${currentUser.avatar}" alt="${currentUser.name}" class="avatar-xl">
            <span class="flag-badge large">${currentUser.flag}</span>
        </div>
        <div class="profile-details">
            <h2 class="profile-name">${currentUser.name}</h2>
            <p class="profile-handle">@${currentUser.username}</p>
            <p class="profile-stats"><strong>${currentUser.stats}</strong> Links</p>
        </div>
    `;

    // Render only user's posts
    postsContainer.innerHTML = '';
    const userPosts = db.posts.filter(p => p.authorId === currentUser.id).sort((a,b) => b.timestamp - a.timestamp);
    
    if(userPosts.length === 0) {
        postsContainer.innerHTML = '<p style="text-align:center; color:#777; margin-top:20px;">No posts yet.</p>';
    }

    userPosts.forEach(post => {
        const card = document.createElement('div');
        card.className = 'post-card';
        card.innerHTML = `
            <div class="post-image-container">
                <button class="post-delete-btn" onclick="deletePost('${post.id}')"><i class="fa-solid fa-trash"></i></button>
                <img src="${post.image}" class="post-img" alt="Post">
                <div class="post-gradient bottom"></div>
                <div class="post-location-overlay">
                    <p><i class="fa-solid fa-location-dot"></i> ${post.location}</p>
                </div>
            </div>
            <div class="post-text-container">
                <p class="post-msg">${post.content}</p>
            </div>
        `;
        postsContainer.appendChild(card);
    });
}

// --- Messaging System ---
function renderMessagesList() {
    const container = document.getElementById('messages-list-container');
    container.innerHTML = '';
    
    let conversations = {};
    db.messages.forEach(msg => {
        let chatPartnerId;
        if (msg.receiverId && msg.receiverId.startsWith('g_')) {
            const group = db.groups.find(g => g.id === msg.receiverId);
            if (group && group.members.includes(currentUser.id)) {
                chatPartnerId = msg.receiverId;
            }
        } else if (msg.senderId === currentUser.id || msg.receiverId === currentUser.id) {
            chatPartnerId = msg.senderId === currentUser.id ? msg.receiverId : msg.senderId;
        }

        if (chatPartnerId) {
            if(!conversations[chatPartnerId] || conversations[chatPartnerId].timestamp < msg.timestamp) {
                conversations[chatPartnerId] = msg;
            }
        }
    });

    const sortedConvos = Object.values(conversations);

    db.groups.forEach(g => {
        if (g.members.includes(currentUser.id) && !conversations[g.id]) {
            sortedConvos.push({ isNewGroup: true, id: g.id, timestamp: g.timestamp, text: "Groupe créé" });
        }
    });

    sortedConvos.sort((a,b) => b.timestamp - a.timestamp);

    if(sortedConvos.length === 0) {
        container.innerHTML = '<p style="text-align:center; color:#777; margin-top:20px;">No messages yet.</p>';
    }

    sortedConvos.forEach(msg => {
        const otherId = msg.isNewGroup ? msg.id : (msg.receiverId.startsWith('g_') ? msg.receiverId : (msg.senderId === currentUser.id ? msg.receiverId : msg.senderId));
        const otherEntity = getEntity(otherId);
        if (!otherEntity) return;

        const isUnread = !msg.isNewGroup && msg.receiverId === currentUser.id && !msg.receiverId.startsWith('g_');

        const item = document.createElement('div');
        item.className = `message-item ${isUnread ? 'unread' : ''}`;
        item.onclick = () => openChat(otherEntity.id);
        
        let avatarHtml = otherEntity.isGroup 
            ? `<div class="avatar-large group-avatar"><i class="fa-solid fa-users"></i></div>`
            : `<img src="${otherEntity.avatar}" alt="${otherEntity.name}" class="avatar-large"><span class="flag-badge">${otherEntity.flag}</span>`;

        item.innerHTML = `
            <div class="avatar-container">
                ${avatarHtml}
            </div>
            <div class="message-content">
                <h4 class="msg-name">${otherEntity.name}</h4>
                <p class="msg-preview">${msg.senderId === currentUser.id ? 'You: ' : ''}${msg.text}</p>
            </div>
        `;
        container.appendChild(item);
    });
}

function openChat(userId) {
    currentChatUser = getEntity(userId);
    const modal = document.getElementById('chat-modal');
    
    let avatarHtml = currentChatUser.isGroup 
        ? `<div style="width:36px; height:36px; border-radius:50%; margin-right:10px; font-size:14px;" class="group-avatar"><i class="fa-solid fa-users"></i></div>`
        : `<img src="${currentChatUser.avatar}" alt="${currentChatUser.name}">`;

    document.getElementById('chat-header-user').innerHTML = `
        ${avatarHtml}
        <span class="chat-name">${currentChatUser.name}</span>
    `;

    const optionsMenu = document.getElementById('chat-options-menu');
    optionsMenu.classList.remove('active');
    
    if (currentChatUser.isGroup) {
        optionsMenu.innerHTML = `
            <button class="chat-option-item" onclick="leaveGroup('${currentChatUser.id}')"><i class="fa-solid fa-arrow-right-from-bracket"></i> Quitter le groupe</button>
            <button class="chat-option-item danger" onclick="deleteGroup('${currentChatUser.id}')"><i class="fa-solid fa-trash"></i> Supprimer le groupe</button>
        `;
    } else {
        optionsMenu.innerHTML = `
            <button class="chat-option-item danger" onclick="deleteConversation('${currentChatUser.id}')"><i class="fa-solid fa-trash"></i> Supprimer la conversation</button>
        `;
    }
    
    renderChatMessages();
    modal.classList.add('active');
}

function renderChatMessages() {
    const container = document.getElementById('chat-messages-container');
    container.innerHTML = '';
    
    const msgs = db.messages.filter(m => 
        (currentChatUser.isGroup && m.receiverId === currentChatUser.id) ||
        (!currentChatUser.isGroup && ((m.senderId === currentUser.id && m.receiverId === currentChatUser.id) ||
        (m.senderId === currentChatUser.id && m.receiverId === currentUser.id)))
    ).sort((a,b) => a.timestamp - b.timestamp);
    
    container.innerHTML = `<div class="chat-timestamp">Today</div>`;
    
    msgs.forEach(m => {
        const isSent = m.senderId === currentUser.id;
        const bubble = document.createElement('div');
        bubble.className = `chat-bubble ${isSent ? 'sent' : 'received'}`;
        
        let senderNameHtml = '';
        if (currentChatUser.isGroup && !isSent) {
            const sender = getEntity(m.senderId);
            if (sender) senderNameHtml = `<div class="chat-sender-name">${sender.name}</div>`;
        }

        let imageHtml = '';
        if (m.image) {
            imageHtml = `<img src="${m.image}" class="chat-image-attachment" alt="Attached image">`;
        }

        let reactionsHtml = '';
        const reacts = typeof m.reactions === 'string' ? JSON.parse(m.reactions) : (m.reactions || {});
        const reactKeys = Object.keys(reacts);
        if (reactKeys.length > 0) {
            let inner = reactKeys.map(r => `${r} ${reacts[r]}`).join(' ');
            reactionsHtml = `<div class="reactions-display">${inner}</div>`;
        }

        bubble.innerHTML = `
            ${senderNameHtml}
            ${imageHtml}
            ${m.text}
            ${reactionsHtml}
            <div class="bubble-actions">
                <button class="action-btn" onclick="toggleEmojiPicker('${m.id}')"><i class="fa-regular fa-face-smile"></i></button>
                ${isSent ? `<button class="action-btn delete-btn" onclick="deleteMessage('${m.id}')"><i class="fa-solid fa-trash"></i></button>` : ''}
            </div>
            <div class="emoji-picker" id="emoji-picker-${m.id}">
                <button class="emoji-btn" onclick="addReaction('${m.id}', '👍')">👍</button>
                <button class="emoji-btn" onclick="addReaction('${m.id}', '❤️')">❤️</button>
                <button class="emoji-btn" onclick="addReaction('${m.id}', '😂')">😂</button>
                <button class="emoji-btn" onclick="addReaction('${m.id}', '😢')">😢</button>
            </div>
        `;
        container.appendChild(bubble);
    });
    
    container.scrollTop = container.scrollHeight;
}

window.toggleEmojiPicker = (msgId) => {
    const picker = document.getElementById(`emoji-picker-${msgId}`);
    if (picker) {
        document.querySelectorAll('.emoji-picker.active').forEach(p => {
            if (p.id !== `emoji-picker-${msgId}`) p.classList.remove('active');
        });
        picker.classList.toggle('active');
    }
};

window.addReaction = (msgId, emoji) => {
    const msg = db.messages.find(m => m.id === msgId);
    if (!msg) return;
    
    let reacts = typeof msg.reactions === 'string' ? JSON.parse(msg.reactions) : (msg.reactions || {});
    reacts[emoji] = (reacts[emoji] || 0) + 1;
    msg.reactions = reacts;
    saveDb();
    renderChatMessages();

    fetch(`https://deliveryproject.onrender.com/api/messages/${msgId}/reactions`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reactions: reacts })
    }).catch(e => console.error("Erreur ajout réaction", e));
};

window.deleteMessage = (msgId) => {
    if (!confirm("Are you sure you want to delete this message?")) return;
    db.messages = db.messages.filter(m => m.id !== msgId);
    saveDb();
    renderChatMessages();
    renderMessagesList();

    fetch(`https://deliveryproject.onrender.com/api/messages/${msgId}`, {
        method: 'DELETE'
    }).catch(e => console.error("Erreur suppression", e));
};

window.deleteConversation = (otherId) => {
    if (!confirm("Voulez-vous vraiment supprimer toute la conversation ?")) return;
    db.messages = db.messages.filter(m => !(
        (m.senderId === currentUser.id && m.receiverId === otherId) ||
        (m.senderId === otherId && m.receiverId === currentUser.id)
    ));
    saveDb();
    document.getElementById('chat-modal').classList.remove('active');
    renderMessagesList();

    fetch(`https://deliveryproject.onrender.com/api/messages/conversation/${currentUser.id}/${otherId}`, {
        method: 'DELETE'
    }).catch(e => console.error("Erreur serveur", e));
};

window.leaveGroup = (groupId) => {
    if (!confirm("Voulez-vous quitter ce groupe ?")) return;
    const group = db.groups.find(g => g.id === groupId);
    if (!group) return;
    group.members = group.members.filter(m => m !== currentUser.id);
    saveDb();
    document.getElementById('chat-modal').classList.remove('active');
    renderMessagesList();

    fetch(`https://deliveryproject.onrender.com/api/groups/${groupId}/members`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ members: group.members })
    }).catch(e => console.error("Erreur serveur", e));
};

window.deleteGroup = (groupId) => {
    if (!confirm("Voulez-vous vraiment supprimer ce groupe et tous ses messages ?")) return;
    db.groups = db.groups.filter(g => g.id !== groupId);
    db.messages = db.messages.filter(m => m.receiverId !== groupId);
    saveDb();
    document.getElementById('chat-modal').classList.remove('active');
    renderMessagesList();

    fetch(`https://deliveryproject.onrender.com/api/groups/${groupId}`, { method: 'DELETE' }).catch(e => console.error(e));
    fetch(`https://deliveryproject.onrender.com/api/messages/group/${groupId}`, { method: 'DELETE' }).catch(e => console.error(e));
};

window.deletePost = (postId) => {
    if (!confirm("Voulez-vous vraiment supprimer ce post ?")) return;
    
    db.posts = db.posts.filter(p => p.id !== postId);
    saveDb();
    
    renderFeed();
    if (document.getElementById('view-profile').classList.contains('active')) {
        renderProfile();
    }
    
    fetch(`https://deliveryproject.onrender.com/api/posts/${postId}`, {
        method: 'DELETE'
    }).catch(e => console.error("Erreur serveur", e));
};

document.getElementById('send-msg-btn').addEventListener('click', sendMessage);
document.getElementById('chat-input').addEventListener('keypress', (e) => {
    if(e.key === 'Enter') sendMessage();
});

const searchInput = document.getElementById('trip-search-input');
if (searchInput) {
    searchInput.addEventListener('input', (e) => {
        renderTrips(e.target.value);
    });
}

function sendMessage() {
    const input = document.getElementById('chat-input');
    const text = input.value.trim();
    if((!text && !chatUploadedImageBase64) || !currentChatUser) return;
    
    const newMsg = {
        id: 'm' + Date.now(),
        senderId: currentUser.id,
        receiverId: currentChatUser.id,
        text: text,
        timestamp: Date.now(),
        image: chatUploadedImageBase64
    };
    
    db.messages.push(newMsg);
    saveDb();

    // Envoi du message au serveur Node.js
    fetch('https://deliveryproject.onrender.com/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newMsg)
    }).catch(err => console.error("Erreur serveur lors de l'envoi du message :", err));

    input.value = '';
    
    chatUploadedImageBase64 = null;
    document.getElementById('chat-image-input').value = '';
    document.getElementById('chat-image-preview-container').style.display = 'none';

    renderChatMessages();
    renderMessagesList();
}

// --- Create Post & Group System ---
function setupModals() {
    const createModal = document.getElementById('create-post-modal');
    const chatModal = document.getElementById('chat-modal');
    const createGroupModal = document.getElementById('create-group-modal');
    
    document.getElementById('open-create-modal').onclick = () => {
        resetPostForm();
        createModal.classList.add('active');
    };
    
    document.getElementById('close-post-modal').onclick = () => {
        createModal.classList.remove('active');
    };
    
    document.getElementById('close-chat-modal').onclick = () => {
        chatModal.classList.remove('active');
        currentChatUser = null;
        chatUploadedImageBase64 = null;
        document.getElementById('chat-image-input').value = '';
        document.getElementById('chat-image-preview-container').style.display = 'none';
        document.getElementById('chat-options-menu').classList.remove('active');
    };

    document.getElementById('chat-options-btn').onclick = () => {
        document.getElementById('chat-options-menu').classList.toggle('active');
    };

    const btnOpenGroup = document.getElementById('open-create-group-modal');
    if (btnOpenGroup) btnOpenGroup.onclick = openCreateGroupModal;
    
    const btnCloseGroup = document.getElementById('close-group-modal');
    if (btnCloseGroup) {
        btnCloseGroup.onclick = () => {
            createGroupModal.classList.remove('active');
        };
    }
    
    const btnCreateGrp = document.getElementById('create-group-btn');
    if (btnCreateGrp) btnCreateGrp.onclick = createGroup;

    // --- Edit Profile ---
    const editProfileModal = document.getElementById('edit-profile-modal');
    document.getElementById('edit-profile-btn').onclick = openEditProfileModal;
    document.getElementById('close-edit-profile-modal').onclick = () => {
        editProfileModal.classList.remove('active');
    };
    document.getElementById('save-profile-btn').onclick = saveProfile;

    const editProfileImgInput = document.getElementById('edit-profile-avatar-input');
    editProfileImgInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = function(evt) {
                editProfileUploadedImageBase64 = evt.target.result;
                document.getElementById('edit-profile-avatar-preview').src = editProfileUploadedImageBase64;
            };
            reader.readAsDataURL(file);
        }
    });

    // --- Trips ---
    const createTripModal = document.getElementById('create-trip-modal');
    const openTripBtn = document.getElementById('open-create-trip-modal');
    if (openTripBtn) {
        openTripBtn.onclick = () => {
            document.getElementById('trip-city').value = '';
            document.getElementById('trip-content').value = '';
            createTripModal.classList.add('active');
        };
    }
    const closeTripBtn = document.getElementById('close-trip-modal');
    if (closeTripBtn) {
        closeTripBtn.onclick = () => {
            createTripModal.classList.remove('active');
        };
    }
    const publishTripBtn = document.getElementById('publish-trip-btn');
    if (publishTripBtn) publishTripBtn.onclick = publishTrip;
    
    // File Upload handling
    const fileInput = document.getElementById('post-image-input');
    fileInput.addEventListener('change', handleImageUpload);
    
    document.getElementById('remove-image-btn').onclick = () => {
        uploadedImageBase64 = null;
        fileInput.value = '';
        document.getElementById('image-preview-container').style.display = 'none';
        document.getElementById('upload-placeholder').style.display = 'flex';
    };
    
    document.getElementById('publish-btn').onclick = publishPost;

    // Chat image handling
    const chatImgInput = document.getElementById('chat-image-input');
    document.getElementById('chat-attach-btn').onclick = () => chatImgInput.click();

    chatImgInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = function(evt) {
                chatUploadedImageBase64 = evt.target.result;
                document.getElementById('chat-image-preview').src = chatUploadedImageBase64;
                document.getElementById('chat-image-preview-container').style.display = 'block';
            };
            reader.readAsDataURL(file);
        }
    });

    document.getElementById('chat-remove-image-btn').onclick = () => {
        chatUploadedImageBase64 = null;
        chatImgInput.value = '';
        document.getElementById('chat-image-preview-container').style.display = 'none';
    };
}

function handleImageUpload(event) {
    const file = event.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = function(e) {
            uploadedImageBase64 = e.target.result;
            document.getElementById('image-preview').src = uploadedImageBase64;
            document.getElementById('upload-placeholder').style.display = 'none';
            document.getElementById('image-preview-container').style.display = 'block';
        };
        reader.readAsDataURL(file);
    }
}

function publishPost() {
    if(!uploadedImageBase64) {
        alert("Please upload an image first!");
        return;
    }
    
    const caption = document.getElementById('post-caption').value.trim();
    const location = document.getElementById('post-location').value.trim();
    
    // Extract tags from caption
    const tags = caption.split(' ').filter(word => word.startsWith('#')).join(' ');
    
    const gradients = ['red', 'blue', 'orange', 'green'];
    const randomGradient = gradients[Math.floor(Math.random() * gradients.length)];

    const newPost = {
        id: 'p' + Date.now(),
        authorId: currentUser.id,
        image: uploadedImageBase64,
        content: caption,
        location: location || 'Unknown Location',
        tags: tags,
        gradient: randomGradient,
        timestamp: Date.now()
    };
    
    db.posts.push(newPost);
    saveDb();
    
    fetch('https://deliveryproject.onrender.com/api/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newPost)
    }).catch(e => console.error(e));

    document.getElementById('create-post-modal').classList.remove('active');
    renderApp();
}

function resetPostForm() {
    uploadedImageBase64 = null;
    document.getElementById('post-image-input').value = '';
    document.getElementById('post-caption').value = '';
    document.getElementById('post-location').value = '';
    document.getElementById('image-preview-container').style.display = 'none';
    document.getElementById('upload-placeholder').style.display = 'flex';
}

function openCreateGroupModal() {
    const list = document.getElementById('group-members-list');
    list.innerHTML = '';
    db.users.forEach(u => {
        if (u.id === currentUser.id) return;
        const item = document.createElement('div');
        item.className = 'login-user-item';
        item.innerHTML = `
            <input type="checkbox" id="chk_${u.id}" value="${u.id}" style="margin-right:15px; width:18px; height:18px;">
            <img src="${u.avatar}" alt="${u.name}" style="width:30px; height:30px;">
            <div>
                <div class="login-name">${u.name}</div>
            </div>
        `;
        item.onclick = (e) => {
            if (e.target.tagName !== 'INPUT') {
                const cb = document.getElementById(`chk_${u.id}`);
                cb.checked = !cb.checked;
            }
        };
        list.appendChild(item);
    });
    document.getElementById('group-name-input').value = '';
    document.getElementById('create-group-modal').classList.add('active');
}

async function createGroup() {
    const name = document.getElementById('group-name-input').value.trim();
    if (!name) return alert("Please enter a group name");
    
    const checkboxes = document.querySelectorAll('#group-members-list input[type="checkbox"]:checked');
    const memberIds = Array.from(checkboxes).map(cb => cb.value);
    
    if (memberIds.length === 0) return alert("Select at least one member");
    memberIds.push(currentUser.id); // Add current user

    const newGroup = {
        id: 'g_' + Date.now(),
        name: name,
        members: memberIds,
        timestamp: Date.now()
    };

    db.groups.push(newGroup);
    saveDb();

    // Send to server
    try {
        await fetch('https://deliveryproject.onrender.com/api/groups', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(newGroup)
        });
    } catch(e) {
        console.error("Erreur serveur creation groupe", e);
    }

    document.getElementById('create-group-modal').classList.remove('active');
    renderMessagesList();
}

function openEditProfileModal() {
    document.getElementById('edit-profile-name').value = currentUser.name || '';
    document.getElementById('edit-profile-username').value = currentUser.username || '';
    document.getElementById('edit-profile-flag').value = currentUser.flag || '';
    
    editProfileUploadedImageBase64 = currentUser.avatar;
    document.getElementById('edit-profile-avatar-preview').src = currentUser.avatar;
    
    document.getElementById('edit-profile-modal').classList.add('active');
}

function saveProfile() {
    const newName = document.getElementById('edit-profile-name').value.trim();
    const newUsername = document.getElementById('edit-profile-username').value.trim();
    const newFlag = document.getElementById('edit-profile-flag').value.trim();
    
    if (!newName || !newUsername) return alert("Le nom et le nom d'utilisateur sont requis.");

    currentUser.name = newName;
    currentUser.username = newUsername;
    currentUser.flag = newFlag;
    if (editProfileUploadedImageBase64) {
        currentUser.avatar = editProfileUploadedImageBase64;
    }
    
    saveDb();

    fetch(`https://deliveryproject.onrender.com/api/users/${currentUser.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(currentUser)
    }).catch(e => console.error(e));
    
    document.getElementById('edit-profile-modal').classList.remove('active');
    renderProfile();
    renderFeed(); // Met à jour les posts
    renderMessagesList(); // Met à jour les chats
}

function renderTrips(filterText = '') {
    const container = document.getElementById('suggestions-container');
    if (!container) return;
    container.innerHTML = '';
    
    const lowerFilter = filterText.toLowerCase();
    const sortedTrips = [...db.trips]
        .filter(t => t.city.toLowerCase().includes(lowerFilter) || t.content.toLowerCase().includes(lowerFilter))
        .sort((a,b) => b.timestamp - a.timestamp);
    
    if (sortedTrips.length === 0) {
        container.innerHTML = '<p style="text-align:center; color:#777; margin-top:20px;">Aucune recommandation trouvée.</p>';
    }

    sortedTrips.forEach(trip => {
        const author = getEntity(trip.authorId);
        if (!author) return;

        const isMine = trip.authorId === currentUser.id;
        const deleteBtnHtml = isMine ? `<button class="post-delete-btn" onclick="deleteTrip('${trip.id}')" style="top:10px; left:10px; width:28px; height:28px; font-size:12px;"><i class="fa-solid fa-trash"></i></button>` : '';

        const card = document.createElement('div');
        card.className = `suggestion-card ${trip.gradient}`;
        card.innerHTML = `
            ${deleteBtnHtml}
            <div class="sugg-header" style="${isMine ? 'margin-left: 30px;' : ''}">
                <img src="${author.avatar}" alt="${author.name}" class="avatar-medium">
                <div class="user-details-white">
                    <span class="user-name">${author.name}</span>
                    <span class="user-handle">@${author.username}</span>
                </div>
            </div>
            <p class="sugg-text">${trip.content}</p>
            <div class="sugg-location"><i class="fa-solid fa-location-dot" style="margin-right:5px;"></i> ${trip.city}</div>
        `;
        container.appendChild(card);
    });
    
    const spacer = document.createElement('div');
    spacer.className = 'bottom-spacer';
    container.appendChild(spacer);
}

function publishTrip() {
    const city = document.getElementById('trip-city').value.trim();
    const content = document.getElementById('trip-content').value.trim();
    
    if (!city || !content) return alert("Veuillez remplir la ville et le commentaire.");
    
    const gradients = ['blue-gradient', 'green-gradient', 'red-gradient', 'orange-gradient'];
    const randomGradient = gradients[Math.floor(Math.random() * gradients.length)];

    const newTrip = {
        id: 't' + Date.now(),
        authorId: currentUser.id,
        city: city,
        content: content,
        gradient: randomGradient,
        timestamp: Date.now()
    };
    
    db.trips.push(newTrip);
    saveDb();
    
    fetch('https://deliveryproject.onrender.com/api/trips', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newTrip)
    }).catch(e => console.error(e));
    
    document.getElementById('create-trip-modal').classList.remove('active');
    renderTrips(document.getElementById('trip-search-input').value);
}

window.deleteTrip = (tripId) => {
    if (!confirm("Supprimer cette recommandation ?")) return;
    db.trips = db.trips.filter(t => t.id !== tripId);
    saveDb();
    renderTrips(document.getElementById('trip-search-input').value);
    
    fetch(`https://deliveryproject.onrender.com/api/trips/${tripId}`, {
        method: 'DELETE'
    }).catch(e => console.error(e));
};

// --- Navigation Logic ---
function setupNavigation() {
    navItems.forEach((item, index) => {
        item.addEventListener('click', () => {
            if(!currentUser && item.getAttribute('data-target') !== 'view-login') return;

            navItems.forEach(nav => nav.classList.remove('active'));
            item.classList.add('active');

            const offset = index * 100;
            indicator.style.transform = `translateX(calc(${offset}% + ${index * 1.3}px))`;

            const targetViewId = item.getAttribute('data-target');
            views.forEach(view => {
                if (view.id === targetViewId) {
                    view.classList.add('active');
                } else {
                    view.classList.remove('active');
                }
            });
            
            // Re-render specifically if visiting profile
            if(targetViewId === 'view-profile') renderProfile();
            if(targetViewId === 'view-home') renderFeed();
            if(targetViewId === 'view-messages') renderMessagesList();
        });
    });

    const profileTabs = document.querySelectorAll('.profile-tabs .tab');
    profileTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            profileTabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
        });
    });
}
