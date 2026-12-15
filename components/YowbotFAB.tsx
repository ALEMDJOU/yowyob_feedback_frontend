'use client';

import { jwtService } from '@/lib/services/jwt.service';
import React, { useEffect, useState, useRef } from 'react';
import { motion, useMotionValue, AnimatePresence } from 'framer-motion';
import { X, Send, Bot, Minimize2, History, Plus } from 'lucide-react';
import Image from 'next/image';
import { usePathname } from 'next/navigation';

type Message = {
    id: string;
    text: string;
    sender: 'user' | 'bot';
    timestamp: Date;
};

type ChatSession = {
    id: string;
    title: string;
    messages: Message[];
    lastUpdate: Date;
};

export default function YowbotFAB() {
    const pathname = usePathname();
    const x = useMotionValue(0);
    const y = useMotionValue(0);
    const [isLoaded, setIsLoaded] = useState(false);
    const [isDragging, setIsDragging] = useState(false);
    const [isOpen, setIsOpen] = useState(false);
    const [showHistory, setShowHistory] = useState(false);
    const [isMobile, setIsMobile] = useState(false);

    const [sessions, setSessions] = useState<ChatSession[]>([]);
    const [currentSessionId, setCurrentSessionId] = useState<string>(Date.now().toString());
    const [messages, setMessages] = useState<Message[]>([
        { id: 'welcome', text: "Bonjour ! Je suis YowBot, ton assistant intelligent. Comment puis-je t'aider ?", sender: 'bot', timestamp: new Date() }
    ]);
    const [inputValue, setInputValue] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    // Chargement de la position et de l'historique au démarrage
    useEffect(() => {
        const savedPos = localStorage.getItem('yowbot-position');
        if (savedPos) {
            try {
                const parsed = JSON.parse(savedPos);
                x.set(parsed.x || 0); y.set(parsed.y || 0);
            } catch (e) { console.error(e); }
        }

        const savedSessions = localStorage.getItem('yowbot-sessions');
        if (savedSessions) {
            try {
                const parsed = JSON.parse(savedSessions);
                const formatted = parsed.map((s: any) => ({
                    ...s,
                    lastUpdate: new Date(s.lastUpdate),
                    messages: s.messages.map((m: any) => ({ ...m, timestamp: new Date(m.timestamp) }))
                }));
                setSessions(formatted);
            } catch (e) { console.error(e); }
        }
        setIsLoaded(true);
    }, [x, y]);

    useEffect(() => {
        const update = () => setIsMobile(typeof window !== 'undefined' ? window.innerWidth <= 768 : false);
        update();
        window.addEventListener('resize', update);
        return () => window.removeEventListener('resize', update);
    }, []);

    // Sauvegarde automatique des messages dans l'historique
    useEffect(() => {
        if (messages.length > 1) {
            const firstUserMsg = messages.find(m => m.sender === 'user')?.text || "Nouvelle discussion";
            const updatedSession: ChatSession = {
                id: currentSessionId,
                title: firstUserMsg.substring(0, 35) + (firstUserMsg.length > 35 ? "..." : ""),
                messages: messages,
                lastUpdate: new Date()
            };
            setSessions(prev => {
                const filtered = prev.filter(s => s.id !== currentSessionId);
                const newList = [updatedSession, ...filtered];
                localStorage.setItem('yowbot-sessions', JSON.stringify(newList));
                return newList;
            });
        }
    }, [messages, currentSessionId]);

    useEffect(() => {
        if (isOpen) messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, isTyping, isOpen]);

    const startNewChat = () => {
        setCurrentSessionId(Date.now().toString());
        setMessages([{ id: 'welcome', text: 'Bonjour ! Comment puis-je vous aider dans cette nouvelle session ?', sender: 'bot', timestamp: new Date() }]);
        setShowHistory(false);
    };

    const loadSession = (session: ChatSession) => {
        setCurrentSessionId(session.id);
        setMessages(session.messages);
        setShowHistory(false);
    };

    const handleSendMessage = async (e?: React.FormEvent) => {
        e?.preventDefault();
        if (!inputValue.trim() || isTyping) return;

        const userMsg: Message = { id: Date.now().toString(), text: inputValue, sender: 'user', timestamp: new Date() };
        setMessages(prev => [...prev, userMsg]);
        setInputValue('');
        setIsTyping(true);

        try {
            const response = await fetch('/api/chat', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    ...(jwtService.getToken() ? { Authorization: `Bearer ${jwtService.getToken()}` } : {}),
                },
                body: JSON.stringify({
                    message: userMsg.text,
                    history: messages.map(m => ({ role: m.sender === 'bot' ? 'assistant' : 'user', content: m.text }))
                }),
            });
            const data = await response.json();
            const botMsg: Message = { id: (Date.now() + 1).toString(), text: data.reply || 'Erreur technique avec YowBot.', sender: 'bot', timestamp: new Date() };
            setMessages(prev => [...prev, botMsg]);
        } catch (error) { console.error(error); } finally { setIsTyping(false); }
    };

    if (!isLoaded || pathname === '/') return null;

    return (
        <>
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: 40, scale: 0.9, filter: 'blur(10px)' }}
                        animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
                        exit={{ opacity: 0, y: 40, scale: 0.9, filter: 'blur(10px)' }}
                        className="fixed bottom-[100px] right-[30px] z-[10000] flex h-[550px] max-h-[80vh] w-[380px] flex-col overflow-hidden rounded-3xl border border-solid border-white/8 bg-night/95 shadow-[0_20px_50px_rgba(0,0,0,0.6)] backdrop-blur-[15px] max-md:inset-x-0 max-md:bottom-0 max-md:h-[60vh] max-md:max-h-[90vh] max-md:w-full max-md:rounded-b-none max-md:rounded-t-xl max-[480px]:h-[72vh] max-[480px]:max-h-[96vh]"
                    >
                        {/* Header avec Logo et Boutons de navigation */}
                        <div className="flex items-center justify-between bg-linear-90 from-brand to-accent p-5">
                            <div className="flex items-center gap-3">
                                <Image src="/images/logo.jpg" alt="YowBot" width={40} height={40} className="rounded-xl border-2 border-solid border-white/20" />
                                <div>
                                    <div className="text-base font-bold text-white">YowBot</div>
                                    <div className="flex items-center gap-[5px] text-xs text-white/70">
                                        <div className="size-2 rounded-full bg-[#2ecc71]" /> En ligne
                                    </div>
                                </div>
                            </div>
                            <div className="flex gap-2">
                                <button onClick={() => setShowHistory(!showHistory)} title="Historique" className="cursor-pointer rounded-lg border-none bg-white/10 p-1.5 text-white transition-colors hover:bg-white/20">
                                    <History size={18} />
                                </button>
                                <button onClick={startNewChat} title="Nouvelle discussion" className="cursor-pointer rounded-lg border-none bg-white/10 p-1.5 text-white transition-colors hover:bg-white/20">
                                    <Plus size={18} />
                                </button>
                                <button onClick={() => setIsOpen(false)} title="Réduire" className="cursor-pointer border-none bg-transparent text-white">
                                    <Minimize2 size={18} />
                                </button>
                            </div>
                        </div>

                        <div className="relative flex-1 overflow-hidden bg-[#121212]">
                            {/* Volet Historique */}
                            <AnimatePresence>
                                {showHistory && (
                                    <motion.div
                                        initial={{ x: -380 }} animate={{ x: 0 }} exit={{ x: -380 }}
                                        className="absolute inset-0 z-50 overflow-y-auto bg-[#1a1a1a] p-5"
                                    >
                                        <h3 className="mb-[15px] text-base font-bold text-white">Historique</h3>
                                        {sessions.length === 0 && <p className="text-[0.9rem] text-[#666]">Aucune discussion.</p>}
                                        {sessions.map(s => (
                                            <div key={s.id} onClick={() => loadSession(s)} className={`mb-2.5 cursor-pointer rounded-xl border border-solid border-[#333] p-3 text-white ${currentSessionId === s.id ? 'bg-brand' : 'bg-[#252525]'}`}>
                                                <div className="truncate text-[0.85rem] font-semibold">{s.title}</div>
                                                <div className="text-[0.7rem] opacity-60">{s.lastUpdate.toLocaleDateString()}</div>
                                            </div>
                                        ))}
                                    </motion.div>
                                )}
                            </AnimatePresence>

                            {/* Zone des messages */}
                            <div className="flex h-full flex-col gap-3 overflow-y-auto p-5">
                                {messages.map((msg) => (
                                    <motion.div key={msg.id} initial={{ opacity: 0, x: msg.sender === 'user' ? 20 : -20 }} animate={{ opacity: 1, x: 0 }}
                                        className={`max-w-[85%] rounded-[15px] px-4 py-3 text-[0.92rem] text-white ${msg.sender === 'user' ? 'self-end bg-brand' : 'self-start border border-solid border-[#333] bg-[#1e1e1e]'}`}
                                    >
                                        {msg.text}
                                    </motion.div>
                                ))}

                                {isTyping && (
                                    <motion.div
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: [0.4, 1, 0.4] }}
                                        transition={{ repeat: Infinity, duration: 1.5 }}
                                        className="pl-[5px] text-[0.8rem] font-semibold italic text-[#10B981]"
                                    >
                                        YowBot réfléchit...
                                    </motion.div>
                                )}
                                <div ref={messagesEndRef} />
                            </div>
                        </div>

                        {/* Pied de page et Input */}
                        <form onSubmit={handleSendMessage} className="flex gap-2.5 border-t border-solid border-[#333] bg-night p-5 max-[480px]:p-3">
                            <input
                                type="text" value={inputValue} onChange={(e) => setInputValue(e.target.value)}
                                placeholder="Écrivez un message..."
                                className="min-w-0 flex-1 rounded-[14px] border border-solid border-[#333] bg-[#1a1a1a] px-4 py-3 text-white outline-none"
                            />
                            <button type="submit" disabled={!inputValue.trim()} aria-label="Envoyer" className="flex size-[45px] shrink-0 cursor-pointer items-center justify-center rounded-xl border-none bg-brand text-white disabled:cursor-not-allowed disabled:opacity-60">
                                <Send size={20} />
                            </button>
                        </form>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Bouton Flottant (FAB) */}
            <motion.div
                drag dragMomentum={false}
                onDragStart={() => setIsDragging(true)}
                onDragEnd={() => {
                    localStorage.setItem('yowbot-position', JSON.stringify({ x: x.get(), y: y.get() }));
                    setTimeout(() => setIsDragging(false), 100);
                }}
                onClick={() => !isDragging && setIsOpen(!isOpen)}
                style={{ x, y }}
                className="fixed bottom-[30px] right-[30px] z-[9999] cursor-grab max-md:bottom-6 max-md:right-[18px]"
            >
                <div className="flex size-[65px] items-center justify-center rounded-[22px] bg-linear-135 from-brand to-accent text-white shadow-[0_10px_30px_rgba(106,27,154,0.5)] max-md:size-14">
                    {isOpen ? <X size={isMobile ? 22 : 28} /> : <Bot size={isMobile ? 22 : 28} />}
                </div>
            </motion.div>
        </>
    );
}