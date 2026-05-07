const express = require('express');
const cors = require('cors');
const { MongoClient, ObjectId } = require('mongodb');

const app = express();
app.use(cors());
app.use(express.json());

const MONGO_URI = process.env.MONGO_URI;
const DB_NAME = 'emr_db';
const COLLECTION = 'patients';

// Always create a fresh connection per request to avoid "Topology is closed"
async function getDb() {
    const client = new MongoClient(MONGO_URI, {
        serverSelectionTimeoutMS: 5000,
    });
    await client.connect();
    return { db: client.db(DB_NAME), client };
}

// Health check
app.get('/', async (req, res) => {
    try {
        const { db, client } = await getDb();
        await db.command({ ping: 1 });
        await client.close();
        res.json({ status: 'EMR MongoDB API running', mongo: 'connected' });
    } catch (err) {
        res.status(500).json({ status: 'API running but MongoDB error', error: err.message });
    }
});

// GET all patients
app.get('/patients', async (req, res) => {
    let client;
    try {
        const conn = await getDb();
        client = conn.client;
        const patients = await conn.db.collection(COLLECTION).find({}).toArray();
        res.json(patients);
    } catch (err) {
        res.status(500).json({ error: err.message });
    } finally {
        if (client) await client.close();
    }
});

// POST add patient
app.post('/patients', async (req, res) => {
    let client;
    try {
        const conn = await getDb();
        client = conn.client;
        const patient = { ...req.body, created_at: new Date() };
        const result = await conn.db.collection(COLLECTION).insertOne(patient);
        res.json({ success: true, id: result.insertedId });
    } catch (err) {
        res.status(500).json({ error: err.message });
    } finally {
        if (client) await client.close();
    }
});

// DELETE patient
app.delete('/patients/:id', async (req, res) => {
    let client;
    try {
        const conn = await getDb();
        client = conn.client;
        await conn.db.collection(COLLECTION).deleteOne({ _id: new ObjectId(req.params.id) });
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    } finally {
        if (client) await client.close();
    }
});

const PORT = process.env.PORT || 8080;
app.listen(PORT, () => console.log('Server running on port ' + PORT));
