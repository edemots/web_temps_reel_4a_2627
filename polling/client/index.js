(document.addEventListener('DOMContentLoaded', async () => {
    let shouldPoll = true
    const serverTime = document.getElementById('server-time')
    const pollTimeBtn = document.getElementById('poll-time')
    const stopPollTimeBtn = document.getElementById('stop-poll-time')

    pollTimeBtn.addEventListener('click', () => {
        shouldPoll = true
        pollTime()
    })
    stopPollTimeBtn.addEventListener('click', () => {
        shouldPoll = false
    })

    pollTime()

    async function pollTime () {
        while (shouldPoll) {
            const req = await fetch("http://localhost:3000/time")
            const txt = await req.text()
            serverTime.setAttribute('datetime', txt)
            serverTime.textContent = Intl.DateTimeFormat('fr-FR', {dateStyle: 'full', timeStyle: 'full'}).format(txt)
        }
    }
}))
