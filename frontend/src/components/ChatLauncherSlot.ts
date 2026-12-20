import { createContext, type RefCallback } from 'react';

/** The student banner hosts the launcher and the shell owns the chat panel. */
export const ChatLauncherSlot = createContext<RefCallback<HTMLDivElement> | null>(null);
