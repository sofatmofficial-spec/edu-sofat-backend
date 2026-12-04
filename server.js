const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(express.json());
app.use(cors());

// 1. Connexion à la Base de données MongoDB (MongoDB Atlas)
const MONGO_URI = process.env.MONGO_URI || "mongodb+srv://mon_utilisateur:mon_mot_de_passe@cluster.mongodb.net/edusofat?retryWrites=true&w=majority";

mongoose.connect(MONGO_URI)
  .then(() => console.log("✅ Connecté avec succès à la base de données MongoDB !"))
  .catch(err => console.error("❌ Erreur de connexion MongoDB :", err));

// 2. Schémas de la Base de données
const userSchema = new mongoose.Schema({
    nom: String,
    email: { type: String, unique: true },
    pass: String,
    dob: String,
    role: { type: String, default: 'user' },
    status: { type: String, default: 'Actif' }
});
const User = mongoose.model('User', userSchema);

const scoreSchema = new mongoose.Schema({
    email: String,
    topic: String,
    score: Number,
    total: Number,
    date: { type: Date, default: Date.now }
});
const Score = mongoose.model('Score', scoreSchema);

const questionSchema = new mongoose.Schema({
    topic: String, // ex: 'islam', 'math'
    q: String,
    options: [String],
    correct: Number,
    dayIndex: { type: Number, unique: true } // Numéro du jour de l'année pour la question du jour
});
const Question = mongoose.model('Question', questionSchema);

// 3. Routes API Backend

// Inscription / Connexion utilisateur
app.post('/api/auth', async (req, res) => {
    try {
        const { nom, email, pass, dob } = req.body;
        let user = await User.findOne({ email });
        if (!user) {
            user = new User({ nom, email, pass, dob, role: email.includes('admin') ? 'admin' : 'user' });
            await user.save();
        }
        res.json({ success: true, user });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

// Enregistrer le score d'un quiz
app.post('/api/score', async (req, res) => {
    try {
        const { email, topic, score, total } = req.body;
        const newScore = new Score({ email, topic, score, total });
        await newScore.save();
        res.json({ success: true, message: "Score enregistré avec succès !" });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

// Obtenir la "Question du Jour" (Rotation automatique sans répétition)
app.get('/api/question-du-jour/:topic', async (req, res) => {
    try {
        const topic = req.params.topic;
        const start = new Date(new Date().getFullYear(), 0, 0);
        const diff = (new Date() - start) + ((start.getTimezoneOffset() - new Date().getTimezoneOffset()) * 60 * 1000);
        const oneDay = 1000 * 60 * 60 * 24;
        const dayOfYear = Math.floor(diff / oneDay);

        const count = await Question.countDocuments({ topic });
        if (count === 0) {
            return res.json({ success: false, message: "Aucune question trouvée pour ce thème." });
        }
        
        const questionIndex = dayOfYear % count;
        const questions = await Question.find({ topic });
        const selectedQuestion = questions[questionIndex];

        res.json({ success: true, dayIndex: dayOfYear, question: selectedQuestion });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

// Lancement du serveur
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`🚀 Serveur EDU SOFAT en ligne sur le port ${PORT}`);
});
