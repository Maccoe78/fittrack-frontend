import { Client } from '@stomp/stompjs';
import { API_URL } from './apiConfig.js';

function getWebSocketUrl() {
    const url = new URL(API_URL, window.location.origin);
    url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
    url.pathname = `${url.pathname.replace(/\/$/, '')}/ws`;
    return url.toString();
}

function subscribeToTraineeFoodEntries(traineeId, onEntry, onStatus) {
    const client = new Client({
        brokerURL: getWebSocketUrl(),
        reconnectDelay: 5000,
        beforeConnect: (stompClient) => {
            const token = sessionStorage.getItem('token');
            stompClient.connectHeaders = { Authorization: `Bearer ${token}` };
        },
        onConnect: () => {
            onStatus('connected');
            client.subscribe(
                `/topic/trainees/${traineeId}/food-entries`,
                (message) => onEntry(JSON.parse(message.body))
            );
        },
        onStompError: () => onStatus('error'),
        onWebSocketError: () => onStatus('error'),
        onWebSocketClose: () => onStatus('disconnected'),
    });

    onStatus('connecting');
    client.activate();

    return () => client.deactivate();
}

export { subscribeToTraineeFoodEntries };