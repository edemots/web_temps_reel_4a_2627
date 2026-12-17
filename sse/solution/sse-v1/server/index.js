const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json())

const CYCLES = {
    rapide: { label: 'Rapide', duration: 15 },
    coton: { label: 'Coton', duration: 25 },
    eco: { label: 'Éco', duration: 50 },
};

const PHASES = [
    { name: 'lavage', share: 0.3 },
    { name: 'rinçage', share: 0.2 },
    { name: 'essorage', share: 0.2 },
    { name: 'séchage', share: 0.3 },
];

const machines = [1, 2, 3, 4].map((id) => ({
    id,
    code: null,
    cycle: null,
    startedAt: null,
    updatedAt: Date.now(),
}));

function findMachine(id) {
    return machines.find((m) => m.id === Number(id));
}

function describe(machine) {
    if (!machine.startedAt) {
        return { id: machine.id, status: 'libre', changedAt: machine.updatedAt };
    }

    const cycle = CYCLES[machine.cycle];
    const duration = cycle.duration * 1000;
    const elapsed = Math.min(Date.now() - machine.startedAt, duration);

    let phase = 'terminé';
    let phaseStart = 0;
    for (const p of PHASES) {
        const phaseDuration = p.share * duration;
        if (elapsed < phaseStart + phaseDuration) {
            phase = p.name;
            break;
        }
        phaseStart += phaseDuration;
    }

    return {
        id: machine.id,
        status: elapsed >= duration ? 'terminé' : 'en cours',
        cycle: cycle.label,
        phase,
        percent: Math.round((elapsed / duration) * 100),
        remaining: Math.ceil((duration - elapsed) / 1000),
        changedAt: Math.round(machine.startedAt + phaseStart), // début de la phase en cours
    };
}

app.get('/api/stream', (req, res) => {
    res.setHeader('Cache-Control', 'no-cache')
    res.setHeader('Content-Type', 'text/event-stream')
    res.setHeader('Connection', 'keep-alive')
    res.flushHeaders()

    const interval = setInterval(() => {
        res.write(`data: ${JSON.stringify(machines.map(describe))}\n\n`)
    }, 1000)

    res.on('close', () => {
        clearInterval(interval)
        res.end()
    })
})

app.get('/api/machines', (req, res) => {
    res.json(machines.map(describe));
});

app.post('/api/machines/:id/start', (req, res) => {
    const machine = findMachine(req.params.id);
    if (!machine) return res.status(404).json({ error: 'Machine introuvable' });
    if (machine.startedAt) return res.status(409).json({ error: 'Machine déjà réservée' });
    if (!CYCLES[req.body.cycle]) return res.status(400).json({ error: 'Cycle inconnu' });
    if (!/^\d{4}$/.test(req.body.code)) return res.status(400).json({ error: 'Le code doit faire 4 chiffres' });

    machine.code = req.body.code;
    machine.cycle = req.body.cycle;
    machine.startedAt = Date.now();
    res.json(describe(machine));
});

app.post('/api/machines/:id/release', (req, res) => {
    const machine = findMachine(req.params.id);
    if (!machine) return res.status(404).json({ error: 'Machine introuvable' });
    if (describe(machine).status !== 'terminé') {
        return res.status(409).json({ error: "Le cycle n'est pas terminé" });
    }

    machine.code = null;
    machine.cycle = null;
    machine.startedAt = null;
    machine.updatedAt = Date.now();
    res.json(describe(machine));
});

app.listen(3000, () => console.log('Laverie : http://localhost:3000'));
