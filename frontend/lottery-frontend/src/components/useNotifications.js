import { useState, useEffect, useCallback } from "react";

const STORAGE_KEY = "decentralotto_notifications";

/**
 * useNotifications hook
 * 
 * Persists draw results to localStorage so:
 * - Admin picks winner in their session
 * - Player connects later and sees if they won/lost
 * - Works even without simultaneous sessions
 */
export function useNotifications(account) {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount]     = useState(0);

  // Load from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        setNotifications(parsed);
        setUnreadCount(parsed.filter(n => !n.read).length);
      }
    } catch (e) {
      console.log("No stored notifications");
    }
  }, []);

  // Recalculate unread when account changes (switching wallets)
  useEffect(() => {
    if (!account) return;
    setNotifications(prev => {
      const count = prev.filter(n => !n.read).length;
      setUnreadCount(count);
      return prev;
    });
  }, [account]);

  // Save to localStorage
  const persist = useCallback((notifs) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(notifs.slice(0, 50)));
    } catch (e) {}
  }, []);

  // Add a draw result notification
  // Called by App.jsx when WinnerPicked event fires
  const addDrawResult = useCallback(({ winner, prize, round, ticketId, txHash, participants }) => {
    const newNotif = {
      id: `draw_${round}_${Date.now()}`,
      type: "draw_result",
      winner,
      prize,
      round,
      ticketId,
      txHash,
      participants: participants || [],
      title: `Round #${round} Draw Complete`,
      time: new Date().toLocaleTimeString(),
      timestamp: Date.now(),
      read: false,
    };

    setNotifications(prev => {
      const updated = [newNotif, ...prev];
      persist(updated);
      setUnreadCount(updated.filter(n => !n.read).length);
      return updated;
    });
  }, [persist]);

  // Add game started notification
  const addGameStarted = useCallback((round) => {
    const newNotif = {
      id: `game_${round}_${Date.now()}`,
      type: "game_started",
      round,
      title: `Round #${round} Started!`,
      time: new Date().toLocaleTimeString(),
      timestamp: Date.now(),
      read: false,
    };
    setNotifications(prev => {
      const updated = [newNotif, ...prev];
      persist(updated);
      setUnreadCount(updated.filter(n => !n.read).length);
      return updated;
    });
  }, [persist]);

  // Add system notification
  const addSystemNotif = useCallback((message) => {
    const newNotif = {
      id: `sys_${Date.now()}`,
      type: "system",
      message,
      title: "System",
      time: new Date().toLocaleTimeString(),
      timestamp: Date.now(),
      read: false,
    };
    setNotifications(prev => {
      const updated = [newNotif, ...prev];
      persist(updated);
      setUnreadCount(updated.filter(n => !n.read).length);
      return updated;
    });
  }, [persist]);

  // Mark all as read
  const markAllRead = useCallback(() => {
    setNotifications(prev => {
      const updated = prev.map(n => ({ ...n, read: true }));
      persist(updated);
      setUnreadCount(0);
      return updated;
    });
  }, [persist]);

  // Clear all notifications
  const clearAll = useCallback(() => {
    setNotifications([]);
    setUnreadCount(0);
    localStorage.removeItem(STORAGE_KEY);
  }, []);

  return {
    notifications,
    unreadCount,
    addDrawResult,
    addGameStarted,
    addSystemNotif,
    markAllRead,
    clearAll,
  };
}