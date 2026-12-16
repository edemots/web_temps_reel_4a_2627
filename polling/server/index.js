const express = require('express');
const cors = require('cors');
const app = express();

app.use(cors());

const clients = []

app.get('/', (req, res) => res.send('Hello World!'));
app.get('/time', async (_req, res) => {
    res.header('Connection', 'Keep-Alive')
    res.header('Keep-Alive', 'timeout=30, max=1000')

    const response = await new Promise((resolve) => {
        const wait = (response) => {
            resolve(response)
        }
        clients.push(wait)
    })
    return res.send(response)
});

setInterval(() => {
    for (const clientPromise of clients) {
        clientPromise(Date.now())
    }
}, 5000);

app.listen(3000, () => console.log('Listening at http://localhost:3000'));
