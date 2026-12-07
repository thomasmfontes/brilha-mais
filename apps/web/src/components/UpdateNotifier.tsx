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
            const toastId = sileo.action({
                title: 'Nova versão disponível',
                description: 'Atualize para carregar o novo visual e melhorias da plataforma.',
                duration: 86400000,
                autopilot: { expand: 0, collapse: 86400000 },
                icon: <Sparkles className="h-4 w-4 text-[#F19B0A]" />,
                button: {
                    title: 'Atualizar agora',
                    onClick: () => {
                        updateServiceWorker(true);
                        setNeedRefresh(false);
                        sileo.dismiss(toastId);
                    },
                },
            });
        }
    }, [needRefresh, updateServiceWorker, setNeedRefresh]);

    return null;
};

export default UpdateNotifier;
