const express = require('express');
const cors = require('cors');
const compression = require('compression');

const app = express();
app.use(cors());
app.use(express.json())
app.use(compression())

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

const subs = new Set()
const runningMachines = {}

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

function broadcast(machine, event = 'message') {
    for (const sub of subs) {
        sub.res.write(`event: ${event}\ndata: ${JSON.stringify(describe(machine))}\n\n`)
        sub.res.flush()
    }
}

function subscribeToChanges(machine) {
    let prevState = describe(machine)
    runningMachines[machine.id] = setInterval(() => {
        if (describe(machine).phase !== prevState.phase) {
            broadcast(machine)
            prevState = describe(machine)
        }
    }, 1000)
}

function unsubscribeToChanges(machine) {
    clearInterval(runningMachines[machine.id])
    delete runningMachines[machine.id]
}

app.get('/api/stream', (req, res) => {
    res.setHeader('Cache-Control', 'no-cache')
    res.setHeader('Content-Type', 'text/event-stream')
    res.setHeader('Connection', 'keep-alive')
    res.flushHeaders()

    res.write('retry: 5000\n\n')
    res.write('event: connected\n\n')
    res.flush()
    const sub = { id: Date.now(), res }
    subs.add(sub)

    res.on('close', () => {
        subs.delete(sub)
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
    broadcast(machine, 'started')
    subscribeToChanges(machine)
    res.json(describe(machine));
});

app.post('/api/machines/:id/release', (req, res) => {
    const machine = findMachine(req.params.id);
    if (!machine) return res.status(404).json({ error: 'Machine introuvable' });
    if (!/^\d{4}$/.test(req.body.code)) return res.status(400).json({ error: 'Le code doit faire 4 chiffres' });
    if (req.body.code !== machine.code) return res.status(403).json({ error: 'Impossible de déverrouiller la machine' })
    if (describe(machine).status !== 'terminé') {
        return res.status(409).json({ error: "Le cycle n'est pas terminé" });
    }

    machine.code = null;
    machine.cycle = null;
    machine.startedAt = null;
    machine.updatedAt = Date.now();
    unsubscribeToChanges(machine)
    broadcast(machine, 'released')
    res.json(describe(machine));
});

app.listen(3000, () => console.log('Laverie : http://localhost:3000'));
