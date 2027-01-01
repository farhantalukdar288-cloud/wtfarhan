import Head from 'next/head';
import Link from 'next/link';
import { FormEvent, useState } from 'react';
import { api } from '@appdeploy/client';
export default function Note() {
  const [name, setName] = useState('');
  const [note, setNote] = useState('');
  const [status, setStatus] = useState('');
  const [sending, setSending] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim() || !note.trim()) {
      setStatus('Please fill in both fields.');
      return;
    }
    setSending(true);
    setStatus('');
    try {
      await api.post('/api/notes', { name: name.trim(), message: note.trim() });
      setName('');
      setNote('');
      setStatus('Your note has been left. Thank you for being here.');
    } catch {
      setStatus('Something went wrong. Please try again.');
    } finally {
      setSending(false);
    }
  }
  return (
    <>
      <Head>
        <title>A Note From Me — FARHAN</title>
        <meta name="description" content="A personal note from Farhan." />
      </Head>
      <main className="site">
        <nav className="nav">
          <Link href="/" className="brand">
            F<span>•</span>
          </Link>
          <div className="navlinks">
            <Link href="/about">About</Link>
            <Link href="/contact">Contact</Link>
            <Link href="/socials">Socials</Link>
          </div>
        </nav>
        <section className="note-page">
          <div className="eyebrow">A NOTE FROM ME</div>
          <h1>A Note From Me</h1>
          <div className="note-copy">
            <p>
              This isn’t a website made to impress anyone. I don’t have any friends, and
              honestly, I don’t even know if anyone will ever visit this site.
            </p>
            <p>
              I just wanted a little place on the internet that feels like mine — a place
              where I can keep a few things about myself, my interests, and the person I
              am.
            </p>
          </div>
          <div className="visitor-note">
            <div className="visitor-note-kicker">IF YOU’RE HERE</div>
            <h2>I never really expect anyone to find this little corner of mine.</h2>
            <p>
              If you’re here, I swear, you’re special to me. Tell me a little about
              yourself.
            </p>
            <form onSubmit={submit}>
              <label>
                NAME
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={80}
                  placeholder="What should I call you?"
                />
              </label>
              <label>
                NOTE
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  maxLength={2000}
                  rows={6}
                  placeholder="Leave something you'd like me to read..."
                />
              </label>
              <button className="primary visitor-submit" disabled={sending}>
                {sending ? 'Leaving…' : 'Leave a note →'}
              </button>
              {status && (
                <p className="visitor-status" aria-live="polite">
                  {status}
                </p>
              )}
            </form>
          </div>
          <Link href="/" className="secondary">
            ← Back home
          </Link>
        </section>
        <footer>
          <span>© 2026 FARHAN</span>
          <span>Made for my world.</span>
        </footer>
      </main>
    </>
  );
}
