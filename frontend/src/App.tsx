import { useEffect, useState } from 'react';
import { Check, MapPin, X } from 'lucide-react';
import { ConfirmModal } from './components/ConfirmModal';
import { Layout } from './components/Layout';
import { ToastContainer } from './components/Toast';
import {
  INITIAL_EXPENSES,
  INITIAL_FAVORITES,
  INITIAL_NOTIFICATIONS,
  INITIAL_TRIPS,
} from './data/mockData';
import { AuthPage } from './pages/AuthPage';
import { CreateTripPage } from './pages/CreateTripPage';
import { DashboardPage } from './pages/DashboardPage';
import { ExpensesPage } from './pages/ExpensesPage';
import { FavoritesPage } from './pages/FavoritesPage';
import { ItineraryPage } from './pages/ItineraryPage';
import { MembersPage } from './pages/MembersPage';
import { SavedTripsPage } from './pages/SavedTripsPage';
import { SettingsPage } from './pages/SettingsPage';
import { setApiAccessToken, setApiActorEmail } from './services/api';
import { createExpenseApi, fetchExpensesApi } from './services/expenseService';
import { fetchItineraryApi, generateItineraryApi } from './services/itineraryService';
import { fetchUserPreferencesApi, saveUserPreferencesApi } from './services/userService';
import {
  acceptInvitationApi,
  declineInvitationApi,
  getInvitationDetailsApi,
} from './services/invitationService';
import {
  createTripApi,
  deleteTripApi,
  fetchTripsApi,
  updateTripApi,
  updateTripStatusApi,
} from './services/tripService';
import type {
  Expense,
  FavoritePlace,
  NavTab,
  NotificationItem,
  ToastMessage,
  Trip,
  UserProfile,
} from './types/travel';

const GUEST_USER: UserProfile = {
  name: '',
  email: '',
  phone: '',
  avatar: '',
  notifications: {
    emailInvites: true,
    itineraryReminders: true,
    expenseUpdates: true,
  },
  language: 'Tiếng Việt',
  currency: 'VND (₫)',
};

const AUTH_SESSION_STORAGE_KEY = 'smarttravel_auth_session';

interface StoredAuthSession {
  name: string;
  email: string;
  accessToken: string;
}

function readStoredSession(): StoredAuthSession | null {
  try {
    const raw = window.localStorage.getItem(AUTH_SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredAuthSession>;
    if (!parsed?.email || !parsed?.accessToken) return null;
    return {
      name: parsed.name || parsed.email,
      email: parsed.email,
      accessToken: parsed.accessToken,
    };
  } catch {
    return null;
  }
}

function saveStoredSession(session: StoredAuthSession): void {
  try {
    window.localStorage.setItem(AUTH_SESSION_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // ignore storage quota errors
  }
}

function clearStoredSession(): void {
  try {
    window.localStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

export function App() {
  const [initialSession] = useState<StoredAuthSession | null>(() => {
    const session = readStoredSession();
    if (session) {
      setApiActorEmail(session.email);
      setApiAccessToken(session.accessToken);
    }
    return session;
  });

  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => Boolean(initialSession));
  const [showAuth, setShowAuth] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [trips, setTrips] = useState<Trip[]>(() => (initialSession ? [] : INITIAL_TRIPS));
  const [activeTripId, setActiveTripId] = useState<string>(() =>
    initialSession ? '' : INITIAL_TRIPS[0].id
  );
  const [expenses, setExpenses] = useState<Expense[]>(() =>
    initialSession ? [] : INITIAL_EXPENSES
  );
  const [favorites, setFavorites] = useState<FavoritePlace[]>(() =>
    initialSession ? [] : INITIAL_FAVORITES
  );
  const [notifications, setNotifications] = useState<NotificationItem[]>(() =>
    initialSession ? [] : INITIAL_NOTIFICATIONS
  );
  const [user, setUser] = useState<UserProfile>(() =>
    initialSession
      ? { ...GUEST_USER, name: initialSession.name, email: initialSession.email }
      : GUEST_USER
  );
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Quick prefill for Create Trip from Destination Cards
  const [quickDest, setQuickDest] = useState<string | undefined>(undefined);
  const [quickBudget, setQuickBudget] = useState<number | undefined>(undefined);

  // Invitation Modal
  const [inviteModalNotif, setInviteModalNotif] = useState<NotificationItem | null>(null);
  const [pendingInviteToken, setPendingInviteToken] = useState<string | null>(null);

  // Delete Trip Confirm
  const [deleteTripId, setDeleteTripId] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get('inviteToken');
    if (token) {
      setPendingInviteToken(token);
      getInvitationDetailsApi(token)
        .then((details) => {
          setInviteModalNotif({
            id: `invite-${token}`,
            title: `Lời mời từ ${details.inviterEmail}`,
            description: `Mời bạn (${details.inviteeEmail}) tham gia chuyến đi.`,
            time: 'Mới nhận',
            unread: true,
            type: 'invite',
            tripName: details.tripTitle,
            senderName: details.inviterEmail,
            destination: details.destination,
          });
        })
        .catch(() => {
          notify('error', 'Liên kết lời mời không hợp lệ hoặc đã hết hạn.');
        });
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated || !user.email) return;
    let active = true;
    fetchUserPreferencesApi(user.email)
      .then((prefs) => {
        if (!active) return;
        setUser((prev) => ({
          ...prev,
          name: prefs.name || prev.name,
          phone: prefs.phone || '',
          avatar: prefs.avatar || '',
          language: prefs.language || prev.language,
          currency: prefs.currency || prev.currency,
          notifications: {
            emailInvites: prefs.emailInvites,
            itineraryReminders: prefs.itineraryReminders,
            expenseUpdates: prefs.expenseUpdates,
          },
        }));
      })
      .catch(() => {
        // Keep current profile if offline
      });
    return () => {
      active = false;
    };
  }, [isAuthenticated, user.email]);

  useEffect(() => {
    if (!isAuthenticated) return;
    let active = true;
    fetchTripsApi(user.email, {
      name: user.name,
      email: user.email,
      avatar: user.avatar,
    })
      .then((remoteTrips) => {
        if (!active) return;
        setTrips(remoteTrips);
        setActiveTripId(remoteTrips[0]?.id ?? '');
      })
      .catch(() => {
        if (!active) return;
        setTrips([]);
        setActiveTripId('');
      });
    return () => {
      active = false;
    };
  }, [isAuthenticated, user.email]);

  const activeTrip = trips.find((t) => t.id === activeTripId) || trips[0] || null;

  useEffect(() => {
    if (!/^\d+$/.test(activeTripId)) return;
    let active = true;
    fetchExpensesApi(activeTripId)
      .then((remoteExpenses) => {
        if (!active) return;
        setExpenses((prev) => [
          ...remoteExpenses,
          ...prev.filter((e) => e.tripId !== activeTripId),
        ]);
      })
      .catch(() => {
        // Keep local expenses when backend is offline
      });
    fetchItineraryApi(activeTripId)
      .then((remoteActivities) => {
        if (!active || remoteActivities.length === 0) return;
        setTrips((prev) =>
          prev.map((t) => (t.id === activeTripId ? { ...t, activities: remoteActivities } : t))
        );
      })
      .catch(() => {
        // Keep local activities when backend is offline
      });
    return () => {
      active = false;
    };
  }, [activeTripId]);

  const notify = (type: ToastMessage['type'], message: string) => {
    const id = `toast-${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  };

  const requireAuth = (actionLabel: string): boolean => {
    if (!isAuthenticated) {
      notify('info', `Vui lòng đăng nhập hoặc đăng ký để ${actionLabel}.`);
      setAuthMode('login');
      setShowAuth(true);
      return false;
    }
    return true;
  };

  const handleUpdateTrip = async (updated: Trip) => {
    if (!requireAuth('chỉnh sửa lịch trình')) return;
    setTrips((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    try {
      await updateTripApi(updated.id, updated);
    } catch {
      // Keep local update if backend is offline
    }
  };

  const handleCreateTrip = async (newTrip: Trip) => {
    if (!requireAuth('tạo chuyến đi mới')) return;
    try {
      const saved = await createTripApi(newTrip, isAuthenticated ? user.email : undefined);
      let finalTrip = saved;
      try {
        const aiResult = await generateItineraryApi(saved.id, {
          destination: saved.destination,
          startDate: saved.startDate,
          endDate: saved.endDate,
          totalBudget: saved.totalBudget,
          memberCount: saved.members.length || 1,
          preferences: saved.preferences,
        });
        if (aiResult && aiResult.activities.length > 0) {
          finalTrip = { ...saved, activities: aiResult.activities };
        }
      } catch {
        // Keep fallback activities if AI endpoint unavailable
      }
      setTrips((prev) => [finalTrip, ...prev]);
      setActiveTripId(finalTrip.id);
      setQuickDest(undefined);
      setQuickBudget(undefined);
      setActiveTab('itinerary');
      notify('success', `Đã tạo và lưu lịch trình AI cho "${finalTrip.title}"!`);
    } catch {
      setTrips((prev) => [newTrip, ...prev]);
      setActiveTripId(newTrip.id);
      setQuickDest(undefined);
      setQuickBudget(undefined);
      setActiveTab('itinerary');
      notify('info', `Đã tạo "${newTrip.title}" ở chế độ cục bộ (chưa kết nối backend).`);
    }
  };

  const handleOpenTrip = (tripId: string, targetTab: NavTab = 'itinerary') => {
    setActiveTripId(tripId);
    setActiveTab(targetTab);
  };

  const handleArchiveTrip = async (tripId: string) => {
    if (!requireAuth('lưu trữ chuyến đi')) return;
    setTrips((prev) =>
      prev.map((t) => (t.id === tripId ? { ...t, status: 'Đã lưu trữ' } : t))
    );
    try {
      await updateTripStatusApi(tripId, 'Đã lưu trữ');
    } catch {
      // ignore offline error
    }
    notify('info', 'Đã chuyển chuyến đi vào mục Đã lưu trữ.');
  };

  const handleDeleteTripConfirm = async () => {
    if (!deleteTripId) return;
    if (trips.length <= 1) {
      notify('error', 'Cần giữ lại ít nhất một chuyến đi trong hệ thống.');
      setDeleteTripId(null);
      return;
    }
    try {
      await deleteTripApi(deleteTripId);
    } catch {
      // ignore offline error
    }
    const remaining = trips.filter((t) => t.id !== deleteTripId);
    setTrips(remaining);
    if (activeTripId === deleteTripId) {
      setActiveTripId(remaining[0].id);
    }
    setDeleteTripId(null);
    notify('info', 'Đã xóa chuyến đi.');
  };

  const handleAddFavoriteToTrip = (place: FavoritePlace) => {
    if (!requireAuth('chỉnh sửa lịch trình')) return;
    if (!activeTrip) {
      notify('error', 'Bạn cần tạo một chuyến đi trước khi thêm địa điểm.');
      return;
    }
    const newAct = {
      id: `act-fav-${Date.now()}`,
      day: 1,
      time: '16:00 - 17:30',
      title: place.name,
      description: place.description,
      cost: place.estimatedCost,
      travelDuration: '15 phút di chuyển',
      category: 'Tham quan' as const,
      lng: activeTrip.centerLng + 0.005,
      lat: activeTrip.centerLat - 0.004,
      address: place.location,
    };
    handleUpdateTrip({
      ...activeTrip,
      activities: [...activeTrip.activities, newAct],
    });
    notify('success', `Đã thêm "${place.name}" vào Ngày 1 của ${activeTrip.title}.`);
  };

  if (showAuth) {
    return (
      <>
        <AuthPage
          initialMode={authMode}
          onAuthSuccess={({ name, email, isNewUser, accessToken }) => {
            setApiActorEmail(email);
            setApiAccessToken(accessToken ?? '');
            saveStoredSession({
              name,
              email,
              accessToken: accessToken ?? '',
            });
            setUser({ ...GUEST_USER, name, email });
            setIsAuthenticated(true);
            setTrips([]);
            setActiveTripId('');
            setExpenses([]);
            setFavorites([]);
            setNotifications([]);
            setShowAuth(false);
            setActiveTab('dashboard');
            fetchUserPreferencesApi(email)
              .then((prefs) => {
                setUser((prev) => ({
                  ...prev,
                  name: prefs.name || prev.name,
                  phone: prefs.phone || '',
                  avatar: prefs.avatar || '',
                  language: prefs.language || prev.language,
                  currency: prefs.currency || prev.currency,
                  notifications: {
                    emailInvites: prefs.emailInvites,
                    itineraryReminders: prefs.itineraryReminders,
                    expenseUpdates: prefs.expenseUpdates,
                  },
                }));
              })
              .catch(() => {
                // Keep initial authenticated profile when offline
              });
            notify(
              'success',
              isNewUser
                ? `Chào mừng ${name}! Tài khoản đã được tạo thành công.`
                : `Đăng nhập thành công. Xin chào ${name}!`
            );
          }}
          onContinueAsGuest={() => setShowAuth(false)}
          onNotify={notify}
        />
        <ToastContainer
          toasts={toasts}
          onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
        />
      </>
    );
  }

  return (
    <>
      <Layout
        activeTab={activeTab}
        onSelectTab={(tab) => {
          if (tab === 'create') {
            if (!requireAuth('tạo chuyến đi mới')) return;
            setQuickDest(undefined);
            setQuickBudget(undefined);
          }
          setActiveTab(tab);
        }}
        trips={trips}
        activeTrip={activeTrip}
        onSelectActiveTrip={(id) => {
          setActiveTripId(id);
          notify('info', 'Đã chuyển chuyến đi hiện tại.');
        }}
        user={user}
        isAuthenticated={isAuthenticated}
        notifications={notifications}
        onMarkAllNotificationsRead={() =>
          setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })))
        }
        onOpenInvitePreview={(n) => setInviteModalNotif(n)}
        onGoToAuth={(mode = 'login') => {
          setAuthMode(mode);
          setShowAuth(true);
        }}
        onLogout={() => {
          clearStoredSession();
          setApiActorEmail('');
          setApiAccessToken('');
          setIsAuthenticated(false);
          setUser(GUEST_USER);
          setTrips(INITIAL_TRIPS);
          setActiveTripId(INITIAL_TRIPS[0].id);
          setExpenses(INITIAL_EXPENSES);
          setFavorites(INITIAL_FAVORITES);
          setNotifications(INITIAL_NOTIFICATIONS);
          setActiveTab('dashboard');
          setShowAuth(false);
          notify('info', 'Bạn đã đăng xuất.');
        }}
      >
        {activeTab === 'dashboard' && (
          <DashboardPage
            user={user}
            isAuthenticated={isAuthenticated}
            trips={trips}
            notifications={notifications}
            onNavigate={setActiveTab}
            onOpenTrip={handleOpenTrip}
            onOpenInvitePreview={(n) => setInviteModalNotif(n)}
            onStartQuickTrip={(dest, est) => {
              if (!requireAuth('tạo chuyến đi mới')) return;
              setQuickDest(dest);
              setQuickBudget(est * 3);
              setActiveTab('create');
            }}
          />
        )}

        {activeTab === 'create' && (
          <CreateTripPage
            initialDestination={quickDest}
            initialBudget={quickBudget}
            currentUser={
              isAuthenticated
                ? { name: user.name, email: user.email, avatar: user.avatar }
                : undefined
            }
            onCreateTrip={handleCreateTrip}
          />
        )}

        {activeTab === 'itinerary' &&
          (activeTrip ? (
            <ItineraryPage
              trip={activeTrip}
              onUpdateTrip={handleUpdateTrip}
              onNotify={notify}
            />
          ) : (
            <div className="mx-auto max-w-xl rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
              <p className="text-base font-bold text-[#0F172A]">Bạn chưa có chuyến đi nào</p>
              <p className="mt-1 text-sm text-slate-500">
                Hãy tạo chuyến đi đầu tiên để xem lịch trình AI và bản đồ tương tác.
              </p>
              <button
                onClick={() => setActiveTab('create')}
                className="mt-4 rounded-xl bg-[#EC4899] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#DB2777]"
              >
                Tạo chuyến đi mới
              </button>
            </div>
          ))}

        {activeTab === 'members' &&
          (activeTrip ? (
            <MembersPage
              trip={activeTrip}
              onUpdateTrip={handleUpdateTrip}
              onRequireAuth={requireAuth}
              onNotify={notify}
            />
          ) : (
            <div className="mx-auto max-w-xl rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
              <p className="text-base font-bold text-[#0F172A]">Bạn chưa có chuyến đi nào</p>
              <p className="mt-1 text-sm text-slate-500">
                Tạo một chuyến đi trước để mời bạn bè tham gia qua email.
              </p>
              <button
                onClick={() => setActiveTab('create')}
                className="mt-4 rounded-xl bg-[#EC4899] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#DB2777]"
              >
                Tạo chuyến đi mới
              </button>
            </div>
          ))}

        {activeTab === 'expenses' &&
          (activeTrip ? (
            <ExpensesPage
              trip={activeTrip}
              expenses={expenses}
              onRequireAuth={requireAuth}
              onAddExpense={async (exp) => {
                if (!requireAuth('thêm khoản chi')) {
                  throw new Error('Vui lòng đăng nhập để thêm khoản chi.');
                }
                try {
                  const saved = await createExpenseApi(activeTrip.id, exp);
                  setExpenses((prev) => [saved ?? exp, ...prev]);
                } catch (err) {
                  notify(
                    'error',
                    err instanceof Error ? err.message : 'Không thể lưu khoản chi.'
                  );
                  throw err;
                }
              }}
              onNotify={notify}
            />
          ) : (
            <div className="mx-auto max-w-xl rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
              <p className="text-base font-bold text-[#0F172A]">Bạn chưa có chuyến đi nào</p>
              <p className="mt-1 text-sm text-slate-500">
                Tạo một chuyến đi trước để ghi nhận chi tiêu và tính toán công nợ.
              </p>
              <button
                onClick={() => setActiveTab('create')}
                className="mt-4 rounded-xl bg-[#EC4899] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#DB2777]"
              >
                Tạo chuyến đi mới
              </button>
            </div>
          ))}

        {activeTab === 'trips' && (
          <SavedTripsPage
            trips={trips}
            onOpenTrip={handleOpenTrip}
            onCreateNew={() => setActiveTab('create')}
            onArchiveTrip={handleArchiveTrip}
            onDeleteTrip={(id) => {
              if (!requireAuth('xóa chuyến đi')) return;
              setDeleteTripId(id);
            }}
          />
        )}

        {activeTab === 'favorites' && (
          <FavoritesPage
            favorites={favorites}
            onRemoveFavorite={(id) => {
              setFavorites((prev) => prev.filter((f) => f.id !== id));
              notify('info', 'Đã xóa khỏi Địa điểm yêu thích.');
            }}
            onAddToActiveTrip={handleAddFavoriteToTrip}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsPage
            user={user}
            isAuthenticated={isAuthenticated}
            onUpdateUser={async (updatedUser) => {
              const saved = await saveUserPreferencesApi(updatedUser, activeTrip?.preferences ?? []);
              const nextName = saved.name || updatedUser.name;
              const existing = readStoredSession();
              if (existing) {
                saveStoredSession({ ...existing, name: nextName });
              }
              setUser((prev) => ({
                ...prev,
                name: nextName,
                phone: saved.phone ?? updatedUser.phone,
                avatar: saved.avatar ?? updatedUser.avatar,
                notifications: {
                  emailInvites: saved.emailInvites,
                  itineraryReminders: saved.itineraryReminders,
                  expenseUpdates: saved.expenseUpdates,
                },
              }));
            }}
            onGoToAuth={(mode = 'login') => {
              setAuthMode(mode);
              setShowAuth(true);
            }}
            onLogout={() => {
              clearStoredSession();
              setApiActorEmail('');
              setApiAccessToken('');
              setIsAuthenticated(false);
              setUser(GUEST_USER);
              setTrips(INITIAL_TRIPS);
              setActiveTripId(INITIAL_TRIPS[0].id);
              setExpenses(INITIAL_EXPENSES);
              setFavorites(INITIAL_FAVORITES);
              setNotifications(INITIAL_NOTIFICATIONS);
              setActiveTab('dashboard');
              setShowAuth(false);
              notify('info', 'Bạn đã đăng xuất.');
            }}
            onNotify={notify}
          />
        )}
      </Layout>

      {/* Invitation Acceptance Modal */}
      {inviteModalNotif && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between">
              <span className="rounded-full bg-[#FDF2F8] px-3 py-1 text-xs font-semibold text-[#EC4899]">
                Lời mời tham gia chuyến đi
              </span>
              <button
                onClick={() => setInviteModalNotif(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <h3 className="mt-3 text-lg font-bold text-[#0F172A]">
              {inviteModalNotif.tripName || 'Phú Quốc 3N2Đ — Nghỉ dưỡng biển xanh'}
            </h3>
            <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-[#EC4899]">
              <MapPin className="h-3.5 w-3.5" />
              {inviteModalNotif.destination || 'Phú Quốc, Kiên Giang'}
            </p>
            <p className="mt-3 text-sm text-slate-600">
              <strong>{inviteModalNotif.senderName || 'Lê Chi'}</strong> đã mời bạn tham gia lập kế
              hoạch và quản lý chi tiêu cùng nhóm.
            </p>
            <div className="mt-6 flex gap-3">
              <button
                onClick={async () => {
                  if (pendingInviteToken) {
                    try {
                      await acceptInvitationApi(pendingInviteToken, user.email);
                      setPendingInviteToken(null);
                      window.history.replaceState({}, '', window.location.pathname);
                    } catch (err) {
                      const msg = err instanceof Error ? err.message : 'Không thể chấp nhận lời mời.';
                      notify('error', msg);
                      return;
                    }
                  }
                  setNotifications((prev) =>
                    prev.map((n) =>
                      n.id === inviteModalNotif.id ? { ...n, unread: false } : n
                    )
                  );
                  setInviteModalNotif(null);
                  notify('success', 'Bạn đã chấp nhận lời mời tham gia chuyến đi!');
                }}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#EC4899] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#DB2777]"
              >
                <Check className="h-4 w-4" />
                <span>Chấp nhận lời mời</span>
              </button>
              <button
                onClick={async () => {
                  if (pendingInviteToken) {
                    try {
                      await declineInvitationApi(pendingInviteToken, user.email);
                      setPendingInviteToken(null);
                      window.history.replaceState({}, '', window.location.pathname);
                    } catch (err) {
                      const msg = err instanceof Error ? err.message : 'Không thể từ chối lời mời.';
                      notify('error', msg);
                      return;
                    }
                  }
                  setNotifications((prev) =>
                    prev.filter((n) => n.id !== inviteModalNotif.id)
                  );
                  setInviteModalNotif(null);
                  notify('info', 'Đã từ chối lời mời.');
                }}
                className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Từ chối lời mời
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Trip Confirm Modal */}
      <ConfirmModal
        open={Boolean(deleteTripId)}
        title="Xóa chuyến đi?"
        description="Hành động này sẽ xóa vĩnh viễn chuyến đi và lịch trình liên quan. Bạn có chắc chắn muốn tiếp tục?"
        confirmLabel="Xóa chuyến đi"
        danger
        onConfirm={handleDeleteTripConfirm}
        onCancel={() => setDeleteTripId(null)}
      />

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </>
  );
}

export default App;
