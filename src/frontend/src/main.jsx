import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';

function App() {
  const [me, setMe] = useState(undefined);
  const [labs, setLabs] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [state, setState] = useState('loading');
  const [error, setError] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [title, setTitle] = useState('');
  const [labId, setLabId] = useState('');
  const [startsAt, setStartsAt] = useState('');
  const [endsAt, setEndsAt] = useState('');
  const [modelText, setModelText] = useState('');
  const [modelResult, setModelResult] = useState('');
  const [modelState, setModelState] = useState('idle');

  async function load() {
    setState('loading');
    setError('');
    try {
      const meResponse = await fetch('/api/auth/me');
      const meBody = await meResponse.json();
      setMe(meBody.user);
      const labResponse = await fetch('/api/labs');
      if (!labResponse.ok) throw new Error('Labs could not be loaded');
      setLabs(await labResponse.json());
      if (meBody.user) {
        const bookingResponse = await fetch('/api/bookings');
        if (!bookingResponse.ok) throw new Error('Bookings could not be loaded');
        const rows = await bookingResponse.json();
        setBookings(rows);
        setState(rows.length ? 'content' : 'empty');
      } else {
        setState('content');
      }
    } catch (failure) {
      setError(failure.message || 'The page could not be loaded');
      setState('error');
    }
  }

  useEffect(() => { load(); }, []);

  async function login(event) {
    event.preventDefault();
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const body = await response.json();
    if (!response.ok) return setError(body.error);
    await load();
  }

  async function register(event) {
    event.preventDefault();
    const response = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email, password, name }),
    });
    const body = await response.json();
    if (!response.ok) return setError(body.error);
    await load();
  }

  async function createBooking(event) {
    event.preventDefault();
    setError('');
    const response = await fetch('/api/bookings', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ labId: Number(labId), title, startsAt, endsAt }),
    });
    const body = await response.json();
    if (!response.ok) return setError(body.error);
    await load();
  }

  async function deleteBooking(id) {
    const response = await fetch(`/api/bookings/${id}`, { method: 'DELETE' });
    if (!response.ok) {
      const body = await response.json();
      return setError(body.error);
    }
    await load();
  }

  async function suggest() {
    setModelState('thinking');
    setModelResult('');
    const response = await fetch('/api/model/suggest', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text: modelText }),
    });
    const body = await response.json();
    setModelResult(body.suggestion || body.error);
    setModelState(response.ok ? 'done' : 'error');
  }

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    await load();
  }

  return (
    <main>
      <h1>Lab Booking</h1>
      {error && <p role="alert" className="error">{error}</p>}

      {!me ? (
        <section aria-labelledby="signin-title">
          <h2 id="signin-title">Sign in</h2>
          <form onSubmit={login}>
            <label>Email<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
            <label>Password<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required /></label>
            <button type="submit">Sign in</button>
          </form>
          <button type="button" onClick={() => window.location.assign('/api/auth/google')}>Sign in with Google</button>
          <h3>Create account</h3>
          <form onSubmit={register}>
            <label>Name<input value={name} onChange={(event) => setName(event.target.value)} required /></label>
            <label>Email<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
            <label>Password<input type="password" minLength="8" value={password} onChange={(event) => setPassword(event.target.value)} required /></label>
            <button type="submit">Create account</button>
          </form>
        </section>
      ) : (
        <>
          <p>Signed in as {me.name} <button type="button" onClick={logout}>Sign out</button></p>
          {state === 'loading' && <p role="status">Loading bookings...</p>}
          {state === 'error' && <p role="alert">Bookings could not be loaded. Please try again.</p>}
          {state === 'empty' && <p>No bookings yet. Create your first lab booking below.</p>}
          {state === 'content' && (
            <ul>{bookings.map((booking) => (
              <li key={booking.id}>
                <strong>{booking.title}</strong> - {booking.lab_name} - {new Date(booking.starts_at).toLocaleString()}
                <button type="button" onClick={() => deleteBooking(booking.id)}>Delete</button>
              </li>
            ))}</ul>
          )}

          <section>
            <h2>New booking</h2>
            <form onSubmit={createBooking}>
              <label>Title<input value={title} onChange={(event) => setTitle(event.target.value)} required /></label>
              <label>Lab<select value={labId} onChange={(event) => setLabId(event.target.value)} required>
                <option value="">Choose a lab</option>
                {labs.map((lab) => <option key={lab.id} value={lab.id}>{lab.name}</option>)}
              </select></label>
              <label>Starts<input type="datetime-local" value={startsAt} onChange={(event) => setStartsAt(event.target.value)} required /></label>
              <label>Ends<input type="datetime-local" value={endsAt} onChange={(event) => setEndsAt(event.target.value)} required /></label>
              <button type="submit">Create booking</button>
            </form>
          </section>

          <section>
            <h2>Booking title suggestion</h2>
            <label>Describe the lab work<input value={modelText} onChange={(event) => setModelText(event.target.value)} /></label>
            <button type="button" onClick={suggest} disabled={modelState === 'thinking'}>
              {modelState === 'thinking' ? 'Thinking...' : 'Suggest title'}
            </button>
            {modelState === 'thinking' && <p role="status">The model is thinking...</p>}
            {modelResult && <p><strong>Suggestion:</strong> {modelResult}</p>}
          </section>
        </>
      )}
    </main>
  );
}

createRoot(document.getElementById('root')).render(<App />);
