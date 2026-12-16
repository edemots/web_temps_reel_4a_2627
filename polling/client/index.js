(document.addEventListener('DOMContentLoaded', async () => {
    const INTERVAL = 1000;
    const serverTime = document.getElementById('server-time')

    const req = await fetch("http://localhost:3000/time")
    const txt = await req.text()
    serverTime.setAttribute('datetime', txt)
    serverTime.textContent = Intl.DateTimeFormat('fr-FR', {dateStyle: 'full', timeStyle: 'full'}).format(txt)

    setInterval(async () => {
        const req = await fetch("http://localhost:3000/time")
        const txt = await req.text()
        serverTime.setAttribute('datetime', txt)
        serverTime.textContent = Intl.DateTimeFormat('fr-FR', {dateStyle: 'full', timeStyle: 'full'}).format(txt)
    }, INTERVAL)
}))
