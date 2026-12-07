// Used only by the private iOS build; the website's timer is unchanged.
const id = 34801
let operation: Promise<void> = Promise.resolve()
let revision = 0
let asked = false

export function connectNativeRest(endsAt: number | null): void {
  const request = ++revision
  operation = operation.then(async () => {
    if (request !== revision) return
    const { Capacitor } = await import('@capacitor/core')
    if (Capacitor.getPlatform() !== 'ios' || request !== revision) return
    const { LocalNotifications } = await import('@capacitor/local-notifications')
    if (request !== revision) return
    await LocalNotifications.cancel({ notifications: [{ id }] })
    const stillActive = () => request === revision && endsAt != null && endsAt > Date.now()
    if (!stillActive() || localStorage.getItem('entreno.sound.enabled') === 'false') return
    let { display } = await LocalNotifications.checkPermissions()
    if (display === 'prompt' && stillActive() && !asked) {
      asked = true
      ;({ display } = await LocalNotifications.requestPermissions())
    }
    if (display !== 'granted' || !stillActive()) return
    await LocalNotifications.schedule({ notifications: [{
      id,
      title: 'Descanso terminado',
      body: 'Puedes empezar la siguiente serie.',
      sound: 'default',
      schedule: { at: new Date(endsAt!) },
    }] })
  }).catch((error) => {
    // Permissions/notification failures must not break the timer or session.
    console.warn('No se pudo programar el aviso de descanso de iOS', error)
  })
}
