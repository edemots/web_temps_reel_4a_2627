const tbody = document.getElementById('machines');
const codeInput = document.getElementById('code');
const cycleSelect = document.getElementById('cycle');

async function loadMachines() {
  try {
    const machines = await api('http://localhost:3000/api/machines');
    showMachines(machines);
  } catch (err) {
  }
}

function showMachines(machines) {
  tbody.innerHTML = '';

  for (const machine of machines) {
    trackChange('machine-' + machine.id, machine.changedAt);

    const row = document.createElement('tr');

    const name = document.createElement('td');
    name.textContent = `Machine ${machine.id}`;

    const state = document.createElement('td');
    const action = document.createElement('td');

    if (machine.status === 'libre') {
      state.textContent = 'Libre';
      action.append(createButton('Réserver', () => start(machine.id)));
    }

    if (machine.status === 'en cours') {
      state.textContent = `Réservée · ${machine.cycle} · ${machine.phase} `;

      const bar = document.createElement('progress');
      bar.max = 100;
      bar.value = machine.percent;
      state.append(bar, ` ${machine.percent} % (encore ${machine.remaining} s)`);
    }

    if (machine.status === 'terminé') {
      state.textContent = 'Terminé : linge à récupérer';
      action.append(createButton('Libérer', () => release(machine.id)));
    }

    row.append(name, state, action);
    tbody.append(row);
  }
}

function createButton(label, onClick) {
  const button = document.createElement('button');
  button.textContent = label;
  button.addEventListener('click', onClick);
  return button;
}

async function start(id) {
  try {
    await api(`http://localhost:3000/api/machines/${id}/start`, 'POST', {
      code: codeInput.value,
      cycle: cycleSelect.value,
    });
  } catch (err) {
    alert(err.message);
  }
  loadMachines();
}

async function release(id) {
  try {
    await api(`http://localhost:3000/api/machines/${id}/release`, 'POST');
  } catch (err) {
    alert(err.message);
  }
  loadMachines();
}

loadMachines();
setInterval(loadMachines, 1000);
