
import { useState, useEffect, useRef } from 'react';
import './Timer.css';
import TimerPlant from './TimerPlant';
import AppDialog from '../Dialog/AppDialog';
import ReadingHistory from './ReadingHistory';
import { saveReadingSession } from '../../services/readingHistoryService';
import { supabase } from '../../supabaseClient';




function TimeWheel({ label, value, max, onChange }) {
    const scrollRef = useRef(null);
    const numbers = Array.from({ length: max + 1 }, (_, i) => i);
  
    useEffect(() => {
      if (scrollRef.current) {
        scrollRef.current.scrollTop = value * 32;
      }
    }, [value]);
  
    const handleScroll = (event) => {
      const selectedNumber = Math.max(
        0,
        Math.min(max, Math.round(event.currentTarget.scrollTop / 32))
      );
  
      if (selectedNumber !== value) {
        onChange(selectedNumber);
      }
    };
  
    return (
      <div className="time-wheel">
        <div
          className="time-wheel-scroll"
          ref={scrollRef}
          onScroll={handleScroll}
        >
          {numbers.map((number) => (
            <button
              key={number}
              type="button"
              className={`time-wheel-number ${
                value === number ? 'selected' : ''
              }`}
              onClick={() => onChange(number)}
            >
              {String(number).padStart(2, '0')}
            </button>
          ))}
        </div>
        <span className="time-wheel-label">{label}</span>
      </div>
    );
  }
  
  

export default function ReadingTimer({ user }) {
  const sessionRef = useRef(null);
  const [historyView, setHistoryView] = useState(null);
  const [saveMessage, setSaveMessage] = useState('');

  async function recordSession(duration, completed) {
    const session = sessionRef.current;

    if (!session || duration <= 0 || session.saved) return;

    session.saved = true;

    try {
      await saveReadingSession({
        id: session.id,
        user_id: session.userId,
        started_at: session.startedAt,
        ended_at: new Date().toISOString(),
        duration_seconds: duration,
        completed
      });
      setSaveMessage('Reading session saved!');
    } catch (error) {
      console.error('Reading session save failed:', error);
      setSaveMessage('Unable to save your reading session.');
    }
  }

  const [secondsRemaining, setSecondsRemaining] = useState(0);
  const [hours, setHours] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [defaultReadingTime, setDefaultReadingTime] = useState(30);
  const [minutes, setMinutes] = useState(defaultReadingTime);

  useEffect(() => {
    if (!user?.id) return;
    let cancelled = false;

    supabase
      .from('profiles')
      .select('default_reading_time')
      .eq('id', user.id)
      .single()
      .then(({ data, error }) => {
        if (!cancelled && data?.default_reading_time) {
          const val = Number(data.default_reading_time);
          if (val >= 1 && val <= 1440) {
            setDefaultReadingTime(val);
            setMinutes(val);
          }
        }
      })
      .catch(() => {
        // Fall back to the default 30 minutes if the fetch fails.
      });

    return () => {
      cancelled = true;
    };
  }, [user?.id]);
  const [status, setStatus] = useState('ready');
  const [endDialog, setEndDialog] = useState(null);

  // Total duration of the current session in seconds.
  const selectedDuration = hours * 3600 + minutes * 60 + seconds;

  // Sync secondsRemaining when the configured reading time changes, so the
  // display always reflects the current session duration while the timer is
  // idle (not running/paused). While a session is active, minutes/seconds
  // are already wired through their individual onChange handlers.
  useEffect(() => {
    if (status === 'ready') {
      setSecondsRemaining(hours * 3600 + minutes * 60 + seconds);
    }
  }, [minutes, hours, seconds, status]);

  // Progress through the current session (0–1), used to drive the plant stage.
  const progress =
    selectedDuration > 0
      ? Math.max(0, Math.min(1, 1 - secondsRemaining / selectedDuration))
      : 0;

  // Plant stage based on the current progress.
  const plantStage =
    status === 'completed' ? 3 :
    status === 'ready' ? 0 :
    progress >= 0.75 ? 3 :
    progress >= 0.5 ? 2 :
    progress >= 0.25 ? 1 : 0;

  function requestEndSession() {
    setEndDialog(status);
    setStatus('paused');
  }

  function cancelEndSession() {
    setStatus(endDialog || 'paused');
    setEndDialog(null);
  }

  function finishEarly(shouldSave) {
    const elapsed = selectedDuration - secondsRemaining;

    if (shouldSave && elapsed > 0) {
      recordSession(elapsed, false);
    } else {
      setSaveMessage(shouldSave
        ? 'No reading time to save.'
        : 'Reading session discarded.');
    }

    sessionRef.current = null;
    setEndDialog(null);
    setStatus('ready');
    setSecondsRemaining(selectedDuration);
  }

  useEffect(() => {
    if (status !== 'running') return;
  
    const interval = setInterval(() => {
      setSecondsRemaining((previous) => {
        return Math.max(previous - 1, 0);
      });
    }, 1000);
  
    return () => clearInterval(interval);
  }, [status]);
  
  useEffect(() => {
    if (secondsRemaining === 0 && status === 'running') {
      setStatus('completed');
      recordSession(selectedDuration, true);
    }
  }, [secondsRemaining, status]);

  return (
    <main className="reading-timer">
      <div hidden={Boolean(historyView)}>
      <img
  src="/looseleaf-logo%202.png"
  alt="LooseLeaf"
  className="timer-logo"
/>
      <h1>Start your read & watch your growth!</h1>

      <div className={`timer-plant-circle ${status}`}>
  <div className="timer-plant-inner">
    <TimerPlant stage={plantStage} />
  </div>
</div>

<p>
  {status === 'ready'
    ? 'READY WHEN YOU ARE'
    : status === 'running'
    ? 'READING IN PROGRESS'
    : status === 'paused'
    ? 'PAUSED'
    : 'SESSION COMPLETE'}
</p>


      
{status === 'ready' && (
  <div className="timer-setup">
    <TimeWheel
      label="HOURS"
      value={hours}
      max={23}
      onChange={(value) => {
        setHours(value);
        setSecondsRemaining(value * 3600 + minutes * 60 + seconds);
      }}
    />

    <TimeWheel
      label="MINUTES"
      value={minutes}
      max={59}
      onChange={(value) => {
        setMinutes(value);
        setSecondsRemaining(hours * 3600 + value * 60 + seconds);
      }}
    />

    <TimeWheel
      label="SECONDS"
      value={seconds}
      max={59}
      onChange={(value) => {
        setSeconds(value);
        setSecondsRemaining(hours * 3600 + minutes * 60 + value);
      }}
    />
  </div>
)}



{status === 'ready' ? (
  <p className="timer-instructions">
    Scroll to set your reading time
  </p>
) : (
  <div className="timer-display">
    {String(Math.floor(secondsRemaining / 3600)).padStart(2, '0')}:
    {String(Math.floor((secondsRemaining % 3600) / 60)).padStart(2, '0')}:
    {String(secondsRemaining % 60).padStart(2, '0')}
  </div>
)}

      
{status === 'ready' ? (
  <button
    type="button"
    onClick={() => {
        if (selectedDuration > 0 && user?.id) {
          sessionRef.current = {
            id: crypto.randomUUID(),
            userId: user.id,
            startedAt: new Date().toISOString(),
            saved: false
          };
          setSaveMessage('');
          setSecondsRemaining(selectedDuration);
          setStatus('running');
        }
      }}
  >
    Start
  </button>
) : status === 'running' ? (
  <div className="timer-controls">
    <button
      type="button"
      onClick={() => setStatus('paused')}
    >
      Pause
    </button>
    <button
      type="button"
      onClick={requestEndSession}
    >
      End
    </button>
  </div>
) : status === 'paused' ? (
  <div className="timer-controls">
    <button
      type="button"
      onClick={() => setStatus('running')}
    >
      Resume
    </button>
    <button
      type="button"
      onClick={requestEndSession}
    >
      End
    </button>
  </div>
) : (
  <button
    type="button"
    onClick={() => {
        setSecondsRemaining(selectedDuration);
      setStatus('ready');
    }}
  >
    Start New Session
  </button>
)}

      {saveMessage && (
        <p role="status">{saveMessage}</p>
      )}
      </div>
      {endDialog && (
        <AppDialog
          title="End Reading Session?"
          message="Would you like to save your reading progress or discard this session?"
          confirmLabel="End & Save Session"
          cancelLabel="Continue Reading"
          discardLabel="Discard Session"
          onConfirm={() => finishEarly(true)}
          onDiscard={() => finishEarly(false)}
          onCancel={cancelEndSession}
        />
      )}

      <ReadingHistory
        user={user}
        refreshKey={saveMessage}
        view={historyView}
        setView={setHistoryView}
      />
    </main>
  );
}
