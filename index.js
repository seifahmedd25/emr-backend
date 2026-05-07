const express = require('express');
const cors = require('cors');
const { MongoClient } = require('mongodb');

const app = express();
app.use(cors());
app.use(express.json());

const MONGO_URI = process.env.MONGO_URI;
const DB_NAME = 'emr_db';
const COLLECTION = 'patients';

let client;

async function getDb() {
    if (!client) {
        client = new MongoClient(MONGO_URI);
        await client.connect();
    }
    return client.db(DB_NAME);
}

// Health check
app.get('/', (req, res) => {
    res.json({ status: 'EMR MongoDB API is running ✅' });
});

// GET all patients
app.get('/patients', async (req, res) => {
    try {
        const db = await getDb();
        const patients = await db.collection(COLLECTION).find({}).toArray();
        res.json(patients);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST - add patient
app.post('/patients', async (req, res) => {
    try {
        const db = await getDb();
        const patient = { ...req.body, created_at: new Date() };
        const result = await db.collection(COLLECTION).insertOne(patient);
        res.json({ success: true, id: result.insertedId });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// DELETE patient
app.delete('/patients/:id', async (req, res) => {
    try {
        const { ObjectId } = require('mongodb');
        const db = await getDb();
        await db.collection(COLLECTION).deleteOne({ _id: new ObjectId(req.params.id) });
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
