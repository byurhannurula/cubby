import { toast } from 'sonner';

/**
 * Runs a server action that has no form. A lost connection shows a message;
 * without this, React would replace the whole page with its error screen.
 */
export async function attempt(action: () => Promise<unknown>) {
  try {
    await action();
    return true;
  } catch {
    toast.error('Not saved. Check the connection and try again.');
    return false;
  }
}
