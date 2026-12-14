import { API_URL } from './apiConfig.js';

async function request(path, options = {}) {
    const token = sessionStorage.getItem('token');

    if (!token) {
        throw new Error('You are not logged in. Log in again.');
    }

    const response = await fetch(`${API_URL}${path}`, {
        ...options,
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
            ...options.headers,
        },
    });

    if (response.status === 401) {
        throw new Error('Your session has expired. Log in again.');
    }

    if (response.status === 403) {
        throw new Error('You do not have access to the admin page.');
    }

    if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        throw new Error(
            errorData?.message ||
            errorData?.detail ||
            `Request failed (${response.status}).`
        );
    }

    // DELETE geeft 204 terug, zonder JSON-inhoud.
    if (response.status === 204) {
        return null;
    }

    return response.json();
}

function getUsers(signal) {
    return request('/admin/users', { signal });
}

function updateUserName(id, name) {
    return request(`/admin/users/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ name }),
    });
}

function updateUserRole(id, role) {
    return request(`/admin/users/${id}/role`, {
        method: 'PUT',
        body: JSON.stringify({ role }),
    });
}

function assignCoach(id, coachId) {
    return request(`/admin/users/${id}/coach`, {
        method: 'PUT',
        body: JSON.stringify({ coachId }),
    });
}

function deleteUser(id) {
    return request(`/admin/users/${id}`, { method: 'DELETE' });
}

export { getUsers, updateUserName, updateUserRole, assignCoach, deleteUser };