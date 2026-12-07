import { useEffect } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { sileo } from '../utils/toast';
import { Sparkles } from 'lucide-react';

/**
 * UpdateNotifier component
 * This component monitors for new versions of the application (Service Worker updates).
 * When a new version is detected, it shows a persistent toast inviting the user to reload.
 */
const UpdateNotifier = () => {
    const {
        needRefresh: [needRefresh, setNeedRefresh],
        updateServiceWorker,
    } = useRegisterSW({
        onRegistered(r) {
            // Check for updates every 5 minutes
            if (r) {
                setInterval(() => {
                    r.update();
                }, 5 * 60 * 1000);
            }
        },
    });

    useEffect(() => {
        const handleFocus = () => {
            // Check for updates when user returns to the tab
            navigator.serviceWorker.getRegistration().then(r => {
                if (r) r.update();
            });
        };

        window.addEventListener('focus', handleFocus);
        return () => window.removeEventListener('focus', handleFocus);
    }, []);

    useEffect(() => {
        if (needRefresh) {
            let toastId = '';
            const handleDismiss = () => {
                setNeedRefresh(false);
                if (toastId) sileo.dismiss(toastId);
            };
            const handleUpdate = () => {
                updateServiceWorker(true);
                setNeedRefresh(false);
                if (toastId) sileo.dismiss(toastId);
            };

            toastId = sileo.action({
                title: 'Nova versão disponível',
                description: (
                    <div>
                        <div className="flex items-center justify-between gap-3">
                            <span className="text-xs text-zinc-300">
                                Atualize para carregar as melhorias.
                            </span>
                            <span
                                role="button"
                                tabIndex={0}
                                data-sileo-button="true"
                                onPointerDown={(e) => e.stopPropagation()}
                                onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    handleDismiss();
                                }}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' || e.key === ' ') {
                                        e.preventDefault();
                                        e.stopPropagation();
                                        handleDismiss();
                                    }
                                }}
                                className="!mt-0 px-2.5 py-1 rounded-md bg-white/10 hover:bg-white/20 text-zinc-200 border border-white/15 text-xs font-medium transition-colors cursor-pointer select-none shrink-0"
                            >
                                Depois
                            </span>
                        </div>
                        <div className="mt-3">
                            <span
                                role="button"
                                tabIndex={0}
                                data-sileo-button="true"
                                onPointerDown={(e) => e.stopPropagation()}
                                onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    handleUpdate();
                                }}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' || e.key === ' ') {
                                        e.preventDefault();
                                        e.stopPropagation();
                                        handleUpdate();
                                    }
                                }}
                                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold transition-colors cursor-pointer select-none"
                            >
                                Atualizar agora
                            </span>
                        </div>
                    </div>
                ),
                duration: 86400000,
                autopilot: { expand: 0, collapse: 86400000 },
                icon: <Sparkles className="h-4 w-4 text-[#F19B0A]" />,
                styles: {
                    title: '!text-amber-300',
                    description: '!text-zinc-300',
                },
            });
        }
    }, [needRefresh, updateServiceWorker, setNeedRefresh]);

    return null;
};

export default UpdateNotifier;
