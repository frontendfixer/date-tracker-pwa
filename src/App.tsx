import { useEffect, useState } from 'react'
import { Monitor, Moon, Settings2, Share2, Sun } from 'lucide-react'
import { useUpdates } from './hooks/useUpdates'
import { useToday } from './hooks/useToday'
import { useTracker } from './hooks/useTracker'
import { useDevice } from './hooks/useDevice'
import { timeline } from './lib/timeline'
import { Passcode } from './components/Passcode'
import { Reveal } from './components/Reveal'
import { Panels, type Panel } from './components/Panels'
import { Sheet } from './components/Sheet'

export function App() {
  const today = useToday()
  const updates = useUpdates()
  const store = useTracker()
  const data = store.data
  const time = data && timeline(data, today)
  const badge = data?.badge && !data.discreet && time ? time.age.weeks : undefined
  const device = useDevice(today, badge)
  const [panel, setPanel] = useState<Panel>()
  const [reset, setReset] = useState(false)
  useEffect(() => {
    if (!data) setPanel(undefined)
    else setReset(false)
  }, [data])
  const Theme = device.theme === 'Dark' ? Moon : device.theme === 'Light' ? Sun : Monitor
  function show(next?: Panel) {
    if (next) navigator.vibrate?.(8)
    device.setNotice('')
    if (store.sealed) store.dismiss()
    setPanel(next)
  }
  function erase() {
    void device.notifications(false)
    device.setAwake(false)
    store.clear()
    setReset(false)
    setPanel(undefined)
  }
  return (
    <main
      className="stage"
      data-season={!data?.discreet && time ? (time.baby ? 'baby' : time.trimester) : ''}
    >
      <div className="screen">
        <header>
          <div className="brand">
            <img src="/icons/since-bloom.svg" alt="" width="30" height="30" />
            Since
          </div>
          {time && !data?.discreet && (
            <button aria-label="Share progress" onClick={() => show('Share progress')}>
              <Share2 />
            </button>
          )}
          <button
            onClick={device.cycle}
            aria-label={`Theme: ${device.theme}. Switch theme`}
            title={`Theme: ${device.theme}`}
          >
            <Theme />
          </button>
          {time && (
            <button aria-label="Settings" onClick={() => show('Settings')}>
              <Settings2 />
            </button>
          )}
        </header>
        {time && data ? (
          <>
            <Reveal
              key={`${data.code}-${data.birth}-${data.due}-${data.discreet}`}
              data={data}
              time={time}
              show={show}
            />
            {panel && (
              <Panels
                key={panel}
                panel={panel}
                show={show}
                store={store}
                data={data}
                time={time}
                device={device}
                updates={updates}
                erase={erase}
              />
            )}
          </>
        ) : (
          <Passcode
            key={store.sealed ? 'pin' : 'date'}
            store={store}
            today={today}
            reset={() => setReset(true)}
          />
        )}
        {updates.ready && !updates.dismissed && !panel && !reset && !store.busy && (
          <aside className="update-banner" aria-label="App update">
            <strong role="status">{updates.status || 'A new version is ready'}</strong>
            <div>
              <button disabled={updates.applying} onClick={updates.later}>
                Later
              </button>
              <button className="primary" disabled={updates.applying} onClick={updates.apply}>
                {updates.applying ? 'Updating…' : 'Update now'}
              </button>
            </div>
          </aside>
        )}
        {store.error && !(panel && data) && <p role="alert">{store.error}</p>}
        {reset && (
          <Sheet title="Reset Since?" close={() => setReset(false)}>
            <p>This permanently deletes all saved dates and your PIN. There is no recovery.</p>
            <button className="danger" onClick={erase}>
              Delete all data
            </button>
            <button onClick={() => setReset(false)}>Cancel</button>
          </Sheet>
        )}
      </div>
    </main>
  )
}
