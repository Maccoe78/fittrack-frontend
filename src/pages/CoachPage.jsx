import { useEffect, useRef, useState } from 'react';
import { getTrainees, getTraineeFoodEntries, getTraineeDietPlan } from '../services/coachService.jsx';
import { subscribeToTraineeFoodEntries } from '../services/coachSocket.jsx';
import Sidebar from '../components/Sidebar';

function todayAsIsoDate() {
    return new Date().toLocaleDateString('en-CA');
}

function CoachPage() {
    const [trainees, setTrainees] = useState([]);
    const [traineesLoading, setTraineesLoading] = useState(true);
    const [traineesError, setTraineesError] = useState('');

    const [selectedTrainee, setSelectedTrainee] = useState(null);
    const [date, setDate] = useState(todayAsIsoDate());
    const [entries, setEntries] = useState([]);
    const [entriesLoading, setEntriesLoading] = useState(false);
    const [entriesError, setEntriesError] = useState('');

    const [connection, setConnection] = useState('disconnected');
    const dateRef = useRef(date);
    const [dietPlan, setDietPlan] = useState({ traineeId: null, target: null });

    useEffect(() => {
        dateRef.current = date;
    }, [date]);

    useEffect(() => {
        const controller = new AbortController();

        async function loadTrainees() {
            try {
                setTrainees(await getTrainees(controller.signal));
            } catch (error) {
                if (!controller.signal.aborted) {
                    setTraineesError(error.message);
                }
            } finally {
                if (!controller.signal.aborted) {
                    setTraineesLoading(false);
                }
            }
        }

        loadTrainees();
        return () => controller.abort();
    }, []);

    useEffect(() => {
        if (!selectedTrainee || !date) {
            return;
        }

        const controller = new AbortController();

        async function loadEntries() {
            setEntriesLoading(true);
            setEntriesError('');
            try {
                const data = await getTraineeFoodEntries(
                    selectedTrainee.id,
                    date,
                    controller.signal
                );
                setEntries(data);
            } catch (error) {
                if (!controller.signal.aborted) {
                    setEntries([]);
                    setEntriesError(error.message);
                }
            } finally {
                if (!controller.signal.aborted) {
                    setEntriesLoading(false);
                }
            }
        }

        loadEntries();
        return () => controller.abort();
    }, [selectedTrainee, date]);

    useEffect(() => {
        if (!selectedTrainee) {
            return;
        }

        const controller = new AbortController();
        const traineeId = selectedTrainee.id;

        getTraineeDietPlan(traineeId, controller.signal)
            .then((plan) => {
                if (!controller.signal.aborted) {
                    setDietPlan({ traineeId, target: plan?.calorieTarget ?? null });
                }
            })
            .catch(() => {
                if (!controller.signal.aborted) {
                    setDietPlan({ traineeId, target: null });
                }
            });

        return () => controller.abort();
    }, [selectedTrainee]);

    useEffect(() => {
        if (!selectedTrainee) {
            return;
        }

        const disconnect = subscribeToTraineeFoodEntries(
            selectedTrainee.id,
            (entry) => {
                if (entry.logDate !== dateRef.current) {
                    return;
                }
                setEntries((previous) =>
                    previous.some((existing) => existing.id === entry.id)
                        ? previous
                        : [...previous, entry]
                );
            },
            setConnection
        );

        return disconnect;
    }, [selectedTrainee]);

    const totalCalories = entries.reduce((sum, entry) => sum + entry.calories, 0);
    const calorieTarget =
        dietPlan.traineeId === selectedTrainee?.id ? dietPlan.target : null;
    const remainingCalories =
        calorieTarget == null ? null : calorieTarget - totalCalories;
    const isToday = date === todayAsIsoDate();

    return (
        <div className="flex min-h-screen bg-[#0b0e14] text-white">
            <Sidebar />

            <main className="flex-1 p-8">
                <h1 className="text-3xl font-extrabold tracking-tight">My trainees</h1>
                <p className="mt-1 text-sm text-slate-400">
                    Select a trainee to view their daily diet log.
                </p>

                <div className="mt-8 grid gap-6 lg:grid-cols-[320px_1fr]">
                    <section className="rounded-2xl border border-white/10 bg-[#12151d] p-4">
                        <h2 className="mb-3 px-2 text-sm font-semibold uppercase tracking-wide text-slate-400">
                            Trainees
                        </h2>

                        {traineesLoading && (
                            <p className="px-2 text-sm text-slate-400">Loading trainees...</p>
                        )}

                        {traineesError && (
                            <p className="px-2 text-sm text-red-400">{traineesError}</p>
                        )}

                        {!traineesLoading && !traineesError && trainees.length === 0 && (
                            <p className="px-2 text-sm text-slate-400">
                                No trainees assigned yet.
                            </p>
                        )}

                        <ul className="space-y-2">
                            {trainees.map((trainee) => {
                                const isSelected = selectedTrainee?.id === trainee.id;

                                return (
                                    <li key={trainee.id}>
                                        <button
                                            type="button"
                                            onClick={() => setSelectedTrainee(trainee)}
                                            className={[
                                                'w-full rounded-xl px-4 py-3 text-left text-sm font-medium transition',
                                                isSelected
                                                    ? 'border border-lime-400 bg-lime-400/10 text-lime-400'
                                                    : 'border border-transparent text-slate-300 hover:bg-white/5 hover:text-white',
                                            ].join(' ')}
                                        >
                                            {trainee.name}
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                    </section>

                    <section className="rounded-2xl border border-white/10 bg-[#12151d] p-6">
                        {!selectedTrainee ? (
                            <p className="text-slate-400">No trainee selected.</p>
                        ) : (
                            <>
                                <div className="flex flex-wrap items-center justify-between gap-4">
                                    <h2 className="text-xl font-bold">
                                        {selectedTrainee.name}
                                        <span className="text-lime-400"> · diet log</span>
                                    </h2>
                                    <span
                                        className={[
                                            'rounded-full px-3 py-1 text-xs font-medium',
                                            connection === 'connected'
                                                ? 'bg-lime-400/10 text-lime-400'
                                                : 'bg-white/5 text-slate-400',
                                        ].join(' ')}
                                    >
                                        {connection === 'connected' ? 'Live' : connection}
                                    </span>
                                    <input
                                        type="date"
                                        value={date}
                                        max={todayAsIsoDate()}
                                        onChange={(event) => setDate(event.target.value)}
                                        className="rounded-xl border border-white/10 bg-[#0b0e14] px-3 py-2 text-sm text-white"
                                    />
                                </div>

                                {entriesLoading && (
                                    <p className="mt-6 text-sm text-slate-400">Loading entries...</p>
                                )}

                                {entriesError && (
                                    <p className="mt-6 text-sm text-red-400">{entriesError}</p>
                                )}

                                {!entriesLoading && !entriesError && (
                                    <>
                                        {entries.length === 0 ? (
                                            <p className="mt-6 text-sm text-slate-400">
                                                No food entries on this date.
                                            </p>
                                        ) : (
                                            <ul className="mt-6 divide-y divide-white/10">
                                                {entries.map((entry) => (
                                                    <li
                                                        key={entry.id}
                                                        className="flex items-center justify-between py-3"
                                                    >
                                                        <span>{entry.foodName}</span>
                                                        <span className="text-slate-400">
                                                            {entry.calories} kcal
                                                        </span>
                                                    </li>
                                                ))}
                                            </ul>
                                        )}

                                        <div className="mt-4 space-y-2 border-t border-white/10 pt-4">
                                            <div className="flex items-center justify-between font-semibold">
                                                <span>Consumed</span>
                                                <span>{totalCalories} kcal</span>
                                            </div>

                                            {isToday && calorieTarget != null && (
                                                <>
                                                    <div className="flex items-center justify-between text-slate-300">
                                                        <span>Daily allowance</span>
                                                        <span>{Math.round(calorieTarget)} kcal</span>
                                                    </div>
                                                    <div
                                                        className={[
                                                            'flex items-center justify-between font-semibold',
                                                            remainingCalories >= 0
                                                                ? 'text-lime-400'
                                                                : 'text-red-400',
                                                        ].join(' ')}
                                                    >
                                                        <span>
                                                            {remainingCalories >= 0 ? 'Remaining' : 'Over target'}
                                                        </span>
                                                        <span>
                                                            {Math.abs(Math.round(remainingCalories))} kcal
                                                        </span>
                                                    </div>
                                                </>
                                            )}

                                            {isToday && calorieTarget == null && (
                                                <p className="text-sm text-slate-400">
                                                    This trainee has no diet plan yet.
                                                </p>
                                            )}
                                        </div>
                                    </>
                                )}
                            </>
                        )}
                    </section>
                </div>
            </main>
        </div>
    );
}

export default CoachPage;