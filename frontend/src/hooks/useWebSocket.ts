import { useEffect, useRef } from 'react';
import { Client } from '@stomp/stompjs';
import { useQueryClient } from '@tanstack/react-query';

const wsHost = window.location.hostname;
const defaultWsUrl = wsHost === 'localhost'
  ? 'ws://localhost:8080/ws'
  : `ws://${wsHost}:8080/ws`;

const WS_URL = import.meta.env.VITE_WS_URL || defaultWsUrl;

export function useWebSocket() {
  const queryClient = useQueryClient();
  const clientRef = useRef<Client | null>(null);

  useEffect(() => {
    const isDemoMode = import.meta.env.VITE_DEMO_MODE === 'true';
    if (isDemoMode) return;

    const client = new Client({
      brokerURL: WS_URL,
      reconnectDelay: 5000,
      heartbeatIncoming: 4000,
      heartbeatOutgoing: 4000,
      onConnect: () => {
        console.log('[STOMP] Connected');

        client.subscribe('/topic/dashboard', ( ) => {
          console.log('[WS] Dashboard update received');
          queryClient.invalidateQueries({ queryKey: ['dashboard'] });
        });

        client.subscribe('/topic/workers', ( ) => {
          console.log('[WS] Workers update received');
          queryClient.invalidateQueries({ queryKey: ['workers'] });
        });

        client.subscribe('/topic/tasks', ( ) => {
          console.log('[WS] Tasks update received');
          queryClient.invalidateQueries({ queryKey: ['tasks'] });
          queryClient.invalidateQueries({ queryKey: ['taskAttempts'] });
          queryClient.invalidateQueries({ queryKey: ['taskResults'] });
          queryClient.invalidateQueries({ queryKey: ['task'] });
        });

        client.subscribe('/topic/jobs', ( ) => {
          console.log('[WS] Jobs update received');
          queryClient.invalidateQueries({ queryKey: ['jobs'] });
        });

        client.subscribe('/topic/logs', () => {
          console.log('[WS] Logs update received');
          queryClient.invalidateQueries({ queryKey: ['logs'] });
        });

        client.subscribe('/topic/monitoring', () => {
          console.log('[WS] Monitoring update received');
          queryClient.invalidateQueries({ queryKey: ['systemMetrics'] });
          queryClient.invalidateQueries({ queryKey: ['taskMetrics'] });
        });
      },
      onStompError: (frame) => {
        console.error('[STOMP] Broker reported error: ' + frame.headers['message']);
        console.error('[STOMP] Additional details: ' + frame.body);
      },
    });

    client.activate();
    clientRef.current = client;

    return () => {
      client.deactivate();
      console.log('[STOMP] Disconnected');
    };
  }, [queryClient]);
}
