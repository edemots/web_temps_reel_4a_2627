const express = require('express');
const cors = require('cors');
const app = express();

app.use(cors());

app.get('/', (req, res) => res.send('Hello World!'));
app.get('/time', (_req, res) => res.send(Date.now()));

app.listen(3000, () => console.log('Listening at http://localhost:3000'));
