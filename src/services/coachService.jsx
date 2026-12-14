import { API_URL } from './apiConfig.js';

async function request(path, signal) {
    const token = sessionStorage.getItem('token');

    if (!token) {
        throw new Error('You are not logged in. Log in again.');
    }

    const response = await fetch(`${API_URL}${path}`, {
        headers: { Authorization: `Bearer ${token}` },
        signal,
    });

    if (response.status === 401) {
        throw new Error('Your session has expired. Log in again.');
    }

    if (response.status === 403) {
        throw new Error('You do not have access to this page.');
    }

    if (response.status === 404) {
        throw new Error('Trainee not found or not assigned to you.');
    }

    if (!response.ok) {
        throw new Error(`Request failed (${response.status}).`);
    }

    return response.json();
}

function getTrainees(signal) {
    return request('/coach/trainees', signal);
}

function getTraineeFoodEntries(traineeId, date, signal) {
    return request(
        `/coach/trainees/${traineeId}/food-entries?date=${encodeURIComponent(date)}`,
        signal
    );
}

async function getTraineeDietPlan(traineeId, signal) {
    try {
        return await request(`/coach/trainees/${traineeId}/diet-plan`, signal);
    } catch (error) {
        // Een trainee zonder dieetplan is geen fout
        if (error.message.startsWith('Trainee not found')) {
            return null;
        }
        throw error;
    }
}

export { getTrainees, getTraineeFoodEntries, getTraineeDietPlan };