import { useEffect, useState } from 'react';
import Sidebar from '../components/Sidebar';
import {
    getUsers,
    updateUserName,
    updateUserRole,
    assignCoach,
    deleteUser,
} from '../services/adminService.jsx';

const inputClass =
    'w-full rounded-xl border border-white/10 bg-[#0b0f15] px-4 py-3 text-white';

const buttonClass =
    'rounded-xl bg-lime-400 px-4 py-3 font-semibold text-black hover:bg-lime-300 disabled:opacity-50';

function AdminPage() {
    const [users, setUsers] = useState([]);
    const [selectedId, setSelectedId] = useState(null);
    const [name, setName] = useState('');
    const [role, setRole] = useState('');
    const [coachId, setCoachId] = useState('');
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');

    const selectedUser = users.find((user) => user.id === selectedId);
    const coaches = users.filter((user) => user.role === 'COACH');

    useEffect(() => {
        const controller = new AbortController();

        async function loadUsers() {
            try {
                const data = await getUsers(controller.signal);
                if (!controller.signal.aborted) {
                    setUsers(data);
                }
            } catch (requestError) {
                if (!controller.signal.aborted) {
                    setError(requestError.message);
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }

        loadUsers();
        return () => controller.abort();
    }, []);

    function selectUser(user) {
        setSelectedId(user.id);
        setName(user.name);
        setRole(user.role);
        setCoachId(user.coachId == null ? '' : String(user.coachId));
        setError('');
        setMessage('');
    }

    async function performAction(action, successMessage) {
        setBusy(true);
        setError('');
        setMessage('');

        try {
            await action();
            // Een rolwijziging kan ook de koppelingen van andere gebruikers wijzigen.
            const updatedUsers = await getUsers();
            setUsers(updatedUsers);

            const updatedUser = updatedUsers.find((user) => user.id === selectedId);
            if (updatedUser) {
                setName(updatedUser.name);
                setRole(updatedUser.role);
                setCoachId(
                    updatedUser.coachId == null ? '' : String(updatedUser.coachId)
                );
            } else {
                setSelectedId(null);
            }

            setMessage(successMessage);
        } catch (requestError) {
            setError(requestError.message);
        } finally {
            setBusy(false);
        }
    }

    function handleNameSubmit(event) {
        event.preventDefault();
        if (!selectedUser || !name.trim()) return;

        performAction(
            () => updateUserName(selectedUser.id, name.trim()),
            'Name updated.'
        );
    }

    function handleRoleSubmit(event) {
        event.preventDefault();
        if (!selectedUser || role === selectedUser.role) return;

        const confirmed = window.confirm(
            `Change ${selectedUser.name}'s role to ${role}? ` +
            'Changing a coach’s role may unassign their trainees.'
        );
        if (!confirmed) return;

        performAction(
            () => updateUserRole(selectedUser.id, role),
            'Role updated.'
        );
    }

    function handleCoachSubmit(event) {
        event.preventDefault();
        if (!selectedUser) return;

        performAction(
            () => assignCoach(
                selectedUser.id,
                coachId === '' ? null : Number(coachId)
            ),
            'Coach assignment updated.'
        );
    }

    function handleDelete() {
        if (!selectedUser) return;

        const confirmed = window.confirm(
            `Delete ${selectedUser.name} and their data? This cannot be undone.`
        );
        if (!confirmed) return;

        performAction(
            () => deleteUser(selectedUser.id),
            'User deleted.'
        );
    }

    return (
        <div className="flex min-h-screen bg-[#0b0f15] text-white">
            <Sidebar />

            <main className="flex-1 p-8">
                <h1 className="text-3xl font-extrabold">User management</h1>
                <p className="mt-1 text-sm text-slate-400">
                    Select a user to manage their account.
                </p>

                {error && (
                    <p role="alert" className="mt-4 text-red-400">{error}</p>
                )}
                {message && (
                    <p role="status" className="mt-4 text-lime-400">{message}</p>
                )}

                <div className="mt-8 grid gap-6 lg:grid-cols-[320px_1fr]">
                    <section className="rounded-2xl border border-white/10 bg-[#12151d] p-4">
                        <h2 className="mb-3 px-2 font-semibold text-slate-400">
                            Users
                        </h2>

                        {loading && <p className="px-2 text-slate-400">Loading...</p>}
                        {!loading && !error && users.length === 0 && (
                            <p className="px-2 text-slate-400">No users found.</p>
                        )}

                        <ul className="space-y-2">
                            {users.map((user) => (
                                <li key={user.id}>
                                    <button
                                        type="button"
                                        disabled={busy}
                                        onClick={() => selectUser(user)}
                                        className={[
                                            'w-full rounded-xl px-4 py-3 text-left transition',
                                            selectedId === user.id
                                                ? 'border border-lime-400 bg-lime-400/10'
                                                : 'border border-transparent hover:bg-white/5',
                                        ].join(' ')}
                                    >
                                        <span className="block font-medium">{user.name}</span>
                                        <span className="text-xs text-slate-400">{user.role}</span>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </section>

                    <section className="rounded-2xl border border-white/10 bg-[#12151d] p-6">
                        {!selectedUser ? (
                            <p className="text-slate-400">Select a user.</p>
                        ) : (
                            <div className="space-y-6">
                                <h2 className="text-xl font-bold">{selectedUser.name}</h2>

                                <form onSubmit={handleNameSubmit} className="space-y-2">
                                    <label htmlFor="admin-name" className="text-sm text-slate-400">
                                        Name
                                    </label>
                                    <input
                                        id="admin-name"
                                        className={inputClass}
                                        value={name}
                                        onChange={(event) => setName(event.target.value)}
                                        required
                                    />
                                    <button className={buttonClass} disabled={busy}>
                                        Save name
                                    </button>
                                </form>

                                <form onSubmit={handleRoleSubmit} className="space-y-2">
                                    <label htmlFor="admin-role" className="text-sm text-slate-400">
                                        Role
                                    </label>
                                    <select
                                        id="admin-role"
                                        className={inputClass}
                                        value={role}
                                        onChange={(event) => setRole(event.target.value)}
                                    >
                                        <option value="TRAINEE">Trainee</option>
                                        <option value="COACH">Coach</option>
                                        <option value="ADMIN">Admin</option>
                                    </select>
                                    <button className={buttonClass} disabled={busy}>
                                        Save role
                                    </button>
                                </form>

                                {selectedUser.role === 'TRAINEE' && (
                                    <form onSubmit={handleCoachSubmit} className="space-y-2">
                                        <label htmlFor="admin-coach" className="text-sm text-slate-400">
                                            Assigned coach
                                        </label>
                                        <select
                                            id="admin-coach"
                                            className={inputClass}
                                            value={coachId}
                                            onChange={(event) => setCoachId(event.target.value)}
                                        >
                                            <option value="">No coach</option>
                                            {coaches.map((coach) => (
                                                <option key={coach.id} value={coach.id}>
                                                    {coach.name}
                                                </option>
                                            ))}
                                        </select>
                                        <button className={buttonClass} disabled={busy}>
                                            Save coach
                                        </button>
                                    </form>
                                )}

                                <button
                                    type="button"
                                    onClick={handleDelete}
                                    disabled={busy}
                                    className="rounded-xl bg-red-700 px-4 py-3 font-semibold text-white hover:bg-red-800 disabled:opacity-50"
                                >
                                    Delete user
                                </button>
                            </div>
                        )}
                    </section>
                </div>
            </main>
        </div>
    );
}

export default AdminPage;