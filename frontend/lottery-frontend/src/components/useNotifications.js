import { useState, useEffect, useCallback } from "react";

const STORAGE_KEY = "decentralotto_notifications";

export function useNotifications(account) {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount]     = useState(0);

  // Load from localStorage on mount / account change
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        setNotifications(parsed);
        setUnreadCount(parsed.filter(n => !n.read).length);
      }
    } catch {}
  }, [account]);

  const persist = useCallback((notifs) => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(notifs.slice(0, 50))); } catch {}
  }, []);

  const push = useCallback((notif) => {
    setNotifications(prev => {
      const updated = [{ ...notif, read: false, timestamp: Date.now() }, ...prev];
      persist(updated);
      setUnreadCount(updated.filter(n => !n.read).length);
      return updated;
    });
  }, [persist]);

  // Draw result — win or loss
  const addDrawResult = useCallback(({ winner, prize, round, ticketId, txHash, participants }) => {
    push({
      id:           `draw_${round}_${Date.now()}`,
      type:         "draw_result",
      winner,
      prize,
      round,
      ticketId,
      txHash,
      participants: participants || [],
      title:        `Round #${round} Draw Complete`,
      time:         new Date().toLocaleTimeString(),
    });
  }, [push]);

  // Round started
  const addGameStarted = useCallback((round) => {
    push({
      id:    `game_${round}_${Date.now()}`,
      type:  "game_started",
      round,
      title: `Round #${round} Started!`,
      time:  new Date().toLocaleTimeString(),
    });
  }, [push]);

  // Generic system message (game open, state change, etc.)
  const addSystemNotif = useCallback((message) => {
    push({
      id:      `sys_${Date.now()}`,
      type:    "system",
      message,
      title:   "System Update",
      time:    new Date().toLocaleTimeString(),
    });
  }, [push]);

  const markAllRead = useCallback(() => {
    setNotifications(prev => {
      const updated = prev.map(n => ({ ...n, read: true }));
      persist(updated);
      setUnreadCount(0);
      return updated;
    });
  }, [persist]);

  const clearAll = useCallback(() => {
    setNotifications([]);
    setUnreadCount(0);
    localStorage.removeItem(STORAGE_KEY);
  }, []);

  return { notifications, unreadCount, addDrawResult, addGameStarted, addSystemNotif, markAllRead, clearAll };
}