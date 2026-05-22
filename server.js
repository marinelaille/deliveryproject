const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Serve static files from the current directory
app.use(express.static(path.join(__dirname)));

// Initialisation de la base de données SQLite
const db = new sqlite3.Database('./database.sqlite', (err) => {
    if (err) {
        console.error('Erreur lors de la connexion à la base de données SQLite:', err.message);
    } else {
        console.log('Connecté à la base de données SQLite locale.');
        
        // Création de la table 'messages' si elle n'existe pas
        db.run(`CREATE TABLE IF NOT EXISTS messages (
            id TEXT PRIMARY KEY,
            senderId TEXT NOT NULL,
            receiverId TEXT NOT NULL,
            text TEXT NOT NULL,
            timestamp INTEGER NOT NULL,
            reactions TEXT DEFAULT '{}'
        )`, (err) => {
            if (err) {
                console.error('Erreur lors de la création de la table messages:', err.message);
            } else {
                console.log('Table messages prête.');
                // Tenter d'ajouter la colonne 'reactions' si la table existait déjà sans
                db.run(`ALTER TABLE messages ADD COLUMN reactions TEXT DEFAULT '{}'`, () => {});
                db.run(`ALTER TABLE messages ADD COLUMN image TEXT`, () => {});
            }
        });

        // Création de la table 'groups'
        db.run(`CREATE TABLE IF NOT EXISTS groups (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            members TEXT NOT NULL,
            timestamp INTEGER NOT NULL
        )`, (err) => {
            if (err) console.error('Erreur creation table groups:', err.message);
            else console.log('Table groups prête.');
        });

        // Création de la table 'users'
        db.run(`CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            username TEXT,
            name TEXT,
            avatar TEXT,
            flag TEXT,
            stats INTEGER
        )`, (err) => {
            if (err) console.error('Erreur creation table users:', err.message);
            else console.log('Table users prête.');
        });

        // Création de la table 'posts'
        db.run(`CREATE TABLE IF NOT EXISTS posts (
            id TEXT PRIMARY KEY,
            authorId TEXT,
            image TEXT,
            content TEXT,
            location TEXT,
            tags TEXT,
            gradient TEXT,
            timestamp INTEGER
        )`, (err) => {
            if (err) console.error('Erreur creation table posts:', err.message);
            else console.log('Table posts prête.');
        });

        // Création de la table 'trips'
        db.run(`CREATE TABLE IF NOT EXISTS trips (
            id TEXT PRIMARY KEY,
            authorId TEXT,
            city TEXT,
            content TEXT,
            gradient TEXT,
            timestamp INTEGER
        )`, (err) => {
            if (err) console.error('Erreur creation table trips:', err.message);
            else console.log('Table trips prête.');
        });
    }
});

// Route pour récupérer tous les messages
app.get('/api/messages', (req, res) => {
    db.all('SELECT * FROM messages ORDER BY timestamp ASC', [], (err, rows) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json({ messages: rows });
    });
});

// Route pour ajouter un nouveau message
app.post('/api/messages', (req, res) => {
    const { id, senderId, receiverId, text, timestamp, reactions, image } = req.body;
    
    if (!id || !senderId || !receiverId || !timestamp) {
        return res.status(400).json({ error: 'Données manquantes' });
    }

    const reactStr = reactions ? JSON.stringify(reactions) : '{}';

    const query = `INSERT INTO messages (id, senderId, receiverId, text, timestamp, reactions, image) VALUES (?, ?, ?, ?, ?, ?, ?)`;
    db.run(query, [id, senderId, receiverId, text || '', timestamp, reactStr, image || null], function(err) {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json({ message: 'Message ajouté avec succès', id: id });
    });
});

// Route pour supprimer une conversation complète entre deux utilisateurs
app.delete('/api/messages/conversation/:u1/:u2', (req, res) => {
    const { u1, u2 } = req.params;
    db.run(`DELETE FROM messages WHERE (senderId = ? AND receiverId = ?) OR (senderId = ? AND receiverId = ?)`, [u1, u2, u2, u1], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'Conversation supprimée' });
    });
});

// Route pour supprimer les messages d'un groupe
app.delete('/api/messages/group/:groupId', (req, res) => {
    const { groupId } = req.params;
    db.run(`DELETE FROM messages WHERE receiverId = ?`, [groupId], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'Messages du groupe supprimés' });
    });
});

// Route pour supprimer un message
app.delete('/api/messages/:id', (req, res) => {
    db.run('DELETE FROM messages WHERE id = ?', [req.params.id], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'Message supprimé' });
    });
});

// Route pour mettre à jour les réactions d'un message
app.patch('/api/messages/:id/reactions', (req, res) => {
    const { reactions } = req.body;
    const reactStr = JSON.stringify(reactions || {});
    db.run('UPDATE messages SET reactions = ? WHERE id = ?', [reactStr, req.params.id], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'Réactions mises à jour' });
    });
});

// Route pour récupérer les groupes
app.get('/api/groups', (req, res) => {
    db.all('SELECT * FROM groups ORDER BY timestamp ASC', [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        
        // Parse members back to array
        const groups = rows.map(r => ({ ...r, members: JSON.parse(r.members) }));
        res.json({ groups });
    });
});

// Route pour créer un groupe
app.post('/api/groups', (req, res) => {
    const { id, name, members, timestamp } = req.body;
    
    if (!id || !name || !members || !timestamp) {
        return res.status(400).json({ error: 'Données manquantes' });
    }

    const memStr = JSON.stringify(members);
    db.run('INSERT INTO groups (id, name, members, timestamp) VALUES (?, ?, ?, ?)', [id, name, memStr, timestamp], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'Groupe créé avec succès', id });
    });
});

// Route pour quitter ou modifier les membres d'un groupe
app.patch('/api/groups/:id/members', (req, res) => {
    const { members } = req.body;
    db.run('UPDATE groups SET members = ? WHERE id = ?', [JSON.stringify(members), req.params.id], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'Membres du groupe mis à jour' });
    });
});

// Route pour supprimer un groupe
app.delete('/api/groups/:id', (req, res) => {
    db.run('DELETE FROM groups WHERE id = ?', [req.params.id], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'Groupe supprimé' });
    });
});

// --- ROUTES POUR LES UTILISATEURS (USERS) ---
app.get('/api/users', (req, res) => {
    db.all('SELECT * FROM users', [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ users: rows });
    });
});

app.post('/api/users', (req, res) => {
    const { id, username, name, avatar, flag, stats } = req.body;
    db.run(`INSERT OR REPLACE INTO users (id, username, name, avatar, flag, stats) VALUES (?, ?, ?, ?, ?, ?)`, 
    [id, username, name, avatar, flag, stats], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'Utilisateur ajouté/mis à jour' });
    });
});

app.patch('/api/users/:id', (req, res) => {
    const { username, name, avatar, flag, stats } = req.body;
    db.run(`UPDATE users SET username=?, name=?, avatar=?, flag=?, stats=? WHERE id=?`, 
    [username, name, avatar, flag, stats, req.params.id], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'Utilisateur mis à jour' });
    });
});

// --- ROUTES POUR LES POSTS ---
app.get('/api/posts', (req, res) => {
    db.all('SELECT * FROM posts ORDER BY timestamp ASC', [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ posts: rows });
    });
});

app.post('/api/posts', (req, res) => {
    const { id, authorId, image, content, location, tags, gradient, timestamp } = req.body;
    db.run(`INSERT INTO posts (id, authorId, image, content, location, tags, gradient, timestamp) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, authorId, image, content, location, tags, gradient, timestamp], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'Post ajouté' });
    });
});

app.delete('/api/posts/:id', (req, res) => {
    db.run('DELETE FROM posts WHERE id = ?', [req.params.id], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'Post supprimé' });
    });
});

// --- ROUTES POUR LES TRIPS (RECOMMANDATIONS) ---
app.get('/api/trips', (req, res) => {
    db.all('SELECT * FROM trips ORDER BY timestamp DESC', [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ trips: rows });
    });
});

app.post('/api/trips', (req, res) => {
    const { id, authorId, city, content, gradient, timestamp } = req.body;
    db.run(`INSERT INTO trips (id, authorId, city, content, gradient, timestamp) VALUES (?, ?, ?, ?, ?, ?)`,
    [id, authorId, city, content, gradient, timestamp], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'Trip ajouté' });
    });
});

app.delete('/api/trips/:id', (req, res) => {
    db.run('DELETE FROM trips WHERE id = ?', [req.params.id], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'Trip supprimé' });
    });
});

// Route fallback pour servir le fichier principal HTML
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'main.html'));
});

// Démarrage du serveur
app.listen(PORT, () => {
    console.log(`Serveur Node.js démarré sur http://localhost:${PORT}`);
});
