import { sileo, type SileoOptions } from "sileo";

interface LegacyToastOptions {
    duration?: number;
    id?: string;
    icon?: unknown;
    style?: Record<string, unknown>;
    description?: SileoOptions["description"];
    position?: SileoOptions["position"];
}

function mapOptions(options?: LegacyToastOptions): Partial<SileoOptions> {
    if (!options) return {};
    const mapped: Partial<SileoOptions> = {};
    if (options.duration !== undefined) {
        mapped.duration = options.duration === Infinity ? null : options.duration;
    }
    if (options.description !== undefined) {
        mapped.description = options.description;
    }
    if (options.position !== undefined) {
        mapped.position = options.position;
    }
    return mapped;
}

type ToastFn = {
    (message: string, options?: LegacyToastOptions): string;
    success: (message: string, options?: LegacyToastOptions) => string;
    error: (message: string, options?: LegacyToastOptions) => string;
    info: (message: string, options?: LegacyToastOptions) => string;
    warning: (message: string, options?: LegacyToastOptions) => string;
    loading: (message: string, options?: LegacyToastOptions) => string;
    dismiss: (id?: string) => void;
    clear: (position?: SileoOptions["position"]) => void;
    promise: typeof sileo.promise;
};

const toast: ToastFn = Object.assign(
    (message: string, options?: LegacyToastOptions) =>
        sileo.info({ title: message, ...mapOptions(options) }),
    {
        success: (message: string, options?: LegacyToastOptions) =>
            sileo.success({ title: message, ...mapOptions(options) }),
        error: (message: string, options?: LegacyToastOptions) =>
            sileo.error({ title: message, ...mapOptions(options) }),
        info: (message: string, options?: LegacyToastOptions) =>
            sileo.info({ title: message, ...mapOptions(options) }),
        warning: (message: string, options?: LegacyToastOptions) =>
            sileo.warning({ title: message, ...mapOptions(options) }),
        loading: (message: string, options?: LegacyToastOptions) =>
            sileo.show({ title: message, type: "loading", duration: null, ...mapOptions(options) }),
        dismiss: (id?: string) => {
            if (id) {
                sileo.dismiss(id);
            } else {
                sileo.clear();
            }
        },
        clear: (position?: SileoOptions["position"]) => sileo.clear(position),
        promise: sileo.promise,
    }
);

export { toast, sileo };
export default toast;
