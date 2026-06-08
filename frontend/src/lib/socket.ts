'use client';

import { useEffect, useRef, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:3001';

let globalSocket: Socket | null = null;

export function useSocket(tenantId: string | undefined) {
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    if (!tenantId) return;

    if (!globalSocket || !globalSocket.connected) {
      globalSocket = io(WS_URL, {
        path: '/socket.io',
        namespace: '/ws',
        transports: ['websocket', 'polling'],
      });
    }

    socketRef.current = globalSocket;
    globalSocket.emit('join_tenant', { tenantId });

    return () => {
      // Don't disconnect on unmount — keep global socket alive
    };
  }, [tenantId]);

  const joinLead = useCallback((leadId: string) => {
    socketRef.current?.emit('join_lead', { leadId });
  }, []);

  const sendMessage = useCallback((data: {
    tenantId: string;
    leadId: string;
    phone: string;
    channel: string;
    text: string;
    sessionId?: string;
    agentId?: string;
    agentName?: string;
  }) => {
    return new Promise((resolve) => {
      socketRef.current?.emit('send_message', data, resolve);
    });
  }, []);

  const on = useCallback((event: string, handler: (...args: any[]) => void) => {
    socketRef.current?.on(event, handler);
    return () => { socketRef.current?.off(event, handler); };
  }, []);

  return { socket: socketRef.current, joinLead, sendMessage, on };
}
