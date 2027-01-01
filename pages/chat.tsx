import Head from 'next/head';
import Link from 'next/link';
import { FormEvent, useEffect, useState } from 'react';
import { ArrowLeft, Send, Sparkles, RotateCcw } from 'lucide-react';
import { api } from '@appdeploy/client';

type Message = { role: 'user' | 'assistant'; text: string };
type DeviceInfo = { label: string; type: 'phone' | 'tablet' | 'desktop' | 'unknown'; model: string; os: string; browser: string; platform: string; mobile: boolean };
const initialMessage: Message = { role: 'assistant', text: 'Hey! I’m Farhan’s AI. Ask me anything about Farhan, his interests, favourites, or this website.' };
const suggestions = ['Who is Farhan?', 'What are Farhan’s hobbies?', 'What are his favourite movies?', 'Why did Farhan make this website?'];
function getSessionId() { if (typeof window === 'undefined') return ''; const key = 'farhan-ai-chat-session'; const existing = window.sessionStorage.getItem(key); if (existing) return existing; const created = typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`; window.sessionStorage.setItem(key, created); return created; }
async function getDeviceInfo(): Promise<DeviceInfo> { if (typeof navigator === 'undefined') return { label: 'Unknown device', type: 'unknown', model: 'Unknown', os: 'Unknown', browser: 'Unknown', platform: 'Unknown', mobile: false }; const ua = navigator.userAgent; const uaData = (navigator as Navigator & { userAgentData?: { platform?: string; mobile?: boolean; getHighEntropyValues?: (hints: string[]) => Promise<{ model?: string; platform?: string }> } }).userAgentData; let model = ''; let platform = uaData?.platform || navigator.platform || ''; if (uaData?.getHighEntropyValues) { try { const high = await uaData.getHighEntropyValues(['model', 'platform']); model = high.model || ''; platform = high.platform || platform; } catch {} } let type: DeviceInfo['type'] = uaData?.mobile ? 'phone' : 'desktop'; if (/iPad|Tablet|Android(?!.*Mobile)/i.test(ua)) type = 'tablet'; else if (/Android|iPhone|Mobile/i.test(ua)) type = 'phone'; if (/iPad/i.test(ua)) model = 'iPad'; else if (/iPhone/i.test(ua)) model = 'iPhone'; if (!model && /Android/i.test(ua)) { const match = ua.match(/Android[^;]*;\s*(?:[a-z]{2}-[A-Z]{2};\s*)?([^;)]+?)(?:\s+Build\/[^;)]+)?[;)]/i); if (match?.[1]) model = match[1].trim(); } const os = /Android/i.test(ua) ? 'Android' : /iPhone|iPad|iPod/i.test(ua) ? 'iOS' : /Windows/i.test(ua) ? 'Windows' : /Mac OS/i.test(ua) ? 'macOS' : /Linux/i.test(ua) ? 'Linux' : platform || 'Unknown'; const browser = /Edg\//i.test(ua) ? 'Microsoft Edge' : /OPR\//i.test(ua) ? 'Opera' : /Chrome\//i.test(ua) ? 'Google Chrome' : /Firefox\//i.test(ua) ? 'Firefox' : /Safari\//i.test(ua) ? 'Safari' : 'Browser'; const label = model || (type === 'phone' ? `${os} phone` : type === 'tablet' ? `${os} tablet` : type === 'desktop' ? `${os} computer` : 'Unknown device'); return { label, type, model: model || 'Not available', os, browser, platform: platform || 'Not available', mobile: Boolean(uaData?.mobile ?? /Mobile|Android|iPhone|iPad/i.test(ua)) }; }
export default function Chat() {
    const [messages, setMessages] = useState<Message[]>([initialMessage]); const [input, setInput] = useState(''); const [loading, setLoading] = useState(false); const [sessionId, setSessionId] = useState(''); const [visitStarted, setVisitStarted] = useState(false); const [visitLoading, setVisitLoading] = useState(false); const [visitStatus, setVisitStatus] = useState('');
    useEffect(() => { const id = getSessionId(); setSessionId(id); setVisitStarted(window.sessionStorage.getItem(`farhan-chat-visit-${id}`) === '1'); }, []);
    async function sendMessage(event?: FormEvent, suggestedText?: string) { event?.preventDefault(); const text = (suggestedText ?? input).trim(); if (!text || loading) return; const activeSessionId = sessionId || getSessionId(); if (!sessionId) setSessionId(activeSessionId); const next = [...messages, { role: 'user' as const, text }]; setMessages(next); setInput(''); setLoading(true); try { const device = await getDeviceInfo(); const response = await api.post('/api/chat', { messages: next, sessionId: activeSessionId, device }); setMessages([...next, { role: 'assistant', text: response.data?.text || 'Sorry, I could not answer that right now.' }]); } catch { setMessages([...next, { role: 'assistant', text: 'Sorry, something went wrong. Please try again.' }]); } finally { setLoading(false); } }
    async function startChat() {
        if (visitLoading || visitStarted) return;
        const activeSessionId = sessionId || getSessionId();
        if (!sessionId) setSessionId(activeSessionId);
        if (typeof window !== 'undefined' && window.sessionStorage.getItem(`farhan-chat-visit-${activeSessionId}`) === '1') {
            setVisitStarted(true);
            setVisitStatus('Your visit is already recorded for this session.');
            return;
        }
        setVisitLoading(true);
        setVisitStatus('');
        try {
            const device = await getDeviceInfo();
            await api.post('/api/chat-visits', { sessionId: activeSessionId, device });
            if (typeof window !== 'undefined') window.sessionStorage.setItem(`farhan-chat-visit-${activeSessionId}`, '1');
            setVisitStarted(true);
            setVisitStatus('Your visit is recorded. You can send a message whenever you are ready.');
        } catch {
            setVisitStatus('Could not start chat. Please try again.');
        } finally {
            setVisitLoading(false);
        }
    }
    function clearChat() { if (loading) return; const nextSessionId = typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`; if (typeof window !== 'undefined') window.sessionStorage.setItem('farhan-ai-chat-session', nextSessionId); setMessages([initialMessage]); setInput(''); setSessionId(nextSessionId); setVisitStarted(false); setVisitStatus(''); }
    return <><Head><title>Chat With My AI — FARHAN</title><meta name="description" content="Chat with Farhan’s AI about Farhan and his public website information." /></Head><main className="site"><nav className="nav"><Link href="/" className="brand">F<span>•</span></Link><div className="navlinks"><Link href="/about">About</Link><Link href="/contact">Contact</Link><Link href="/socials">Socials</Link></div></nav><section className="chat-page"><Link href="/" className="back-link"><ArrowLeft size={16}/> Back home</Link><div className="chat-heading"><div className="eyebrow"><Sparkles size={15}/> FARHAN’S AI</div><h1>Chat With <em>My AI.</em></h1><p>Ask about me, my interests, favourites, or why I made this website.</p></div><div className="chat-box"><div className="chat-toolbar"><span><span className="status-dot"/> AI is ready</span><button type="button" className="clear-chat" onClick={clearChat} disabled={loading}><RotateCcw size={14}/> Clear chat</button></div><div className="messages">{messages.map((message, index) => <div key={index} className={`chat-message ${message.role}`}><span>{message.text}</span></div>)}{loading && <div className="chat-message assistant thinking"><span>Farhan’s AI is thinking…</span></div>}</div><div className="suggestions"><span className="suggestions-label">TRY ASKING</span><div className="suggestion-list">{suggestions.map(question => <button key={question} type="button" onClick={() => sendMessage(undefined, question)} disabled={loading}>{question}</button>)}</div></div><form className="chat-form" onSubmit={sendMessage}><input value={input} onChange={event => setInput(event.target.value)} placeholder="Ask me about Farhan…" aria-label="Ask Farhan's AI" /><button type="submit" disabled={loading || !input.trim()} aria-label="Send message"><Send size={18}/></button></form><button type="button" className={`chat-start-prompt ${visitStarted?'started':''}`} onClick={startChat} disabled={visitLoading||visitStarted}><span>START CHATTING WITH FARHAN&apos;S AI</span><small>{visitLoading?'Recording your visit…':visitStatus||(visitStarted?'Visit recorded for this session.':'Tap to start. Your visit is recorded even if you do not send a message.')}</small></button></div><p className="chat-privacy">Chats may be saved.</p></section></main></>;
}
