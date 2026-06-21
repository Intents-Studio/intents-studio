/**
 * Notification-aware toast wrapper.
 * 
 * Drop-in replacement for `import { toast } from 'sonner'`.
 * Every call also stores the notification in localStorage so
 * the wallet Notifications panel can display it.
 */
import { toast as sonnerToast } from 'sonner';
import type { ExternalToast } from 'sonner';

export const notifyToast = {
    success(message: string, opts?: ExternalToast) {
        return sonnerToast.success(message, opts);
    },
    error(message: string, opts?: ExternalToast) {
        return sonnerToast.error(message, opts);
    },
    info(message: string, opts?: ExternalToast) {
        return sonnerToast.info(message, opts);
    },
    warning(message: string, opts?: ExternalToast) {
        return sonnerToast.warning(message, opts);
    },
};
