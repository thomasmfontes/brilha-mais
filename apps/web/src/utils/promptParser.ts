export interface DescriptionSegment {
    type: 'text' | 'prompt';
    content: string;
}

const PROMPT_BLOCK_REGEX = /```prompt[ \t]*\r?\n([\s\S]*?)```/gi;

/**
 * Splits a lesson description into plain text segments and interactive ```prompt``` blocks.
 */
export function parseLessonDescription(description: string): DescriptionSegment[] {
    if (!description) return [];

    const segments: DescriptionSegment[] = [];
    let lastIndex = 0;

    for (const match of description.matchAll(PROMPT_BLOCK_REGEX)) {
        const matchIndex = match.index ?? 0;

        if (matchIndex > lastIndex) {
            const textChunk = description.slice(lastIndex, matchIndex).trim();
            if (textChunk) {
                segments.push({ type: 'text', content: textChunk });
            }
        }

        const promptBody = (match[1] ?? '').trim();
        if (promptBody) {
            segments.push({ type: 'prompt', content: promptBody });
        }

        lastIndex = matchIndex + match[0].length;
    }

    if (lastIndex < description.length) {
        const remaining = description.slice(lastIndex).trim();
        if (remaining) {
            segments.push({ type: 'text', content: remaining });
        }
    }

    return segments;
}

/**
 * Separates one or more consecutive leading slash commands (e.g. "/plan /grill-me") from the rest of the prompt.
 */
export function extractLeadingSlashCommands(prompt: string): { commands: string[]; rest: string } {
    const trimmed = prompt.trim().replace(/^>\s*/, '');
    const commands: string[] = [];
    let remaining = trimmed;

    while (true) {
        const match = /^(\/[a-z][a-z0-9_-]*)(?=\s|$)/i.exec(remaining);
        if (!match) break;
        commands.push(match[1]);
        remaining = remaining.slice(match[1].length).replace(/^\s+/, '');
    }

    return {
        commands,
        rest: commands.length > 0 ? remaining : trimmed,
    };
}

/**
 * Separates a leading slash command (e.g. "/plan") from the rest of the prompt for visual highlighting.
 */
export function extractLeadingSlashCommand(prompt: string): { command: string | null; rest: string } {
    const { commands, rest } = extractLeadingSlashCommands(prompt);
    return {
        command: commands[0] ?? null,
        rest,
    };
}

/**
 * Builds the official Antigravity deep link (desktop protocol or remote web fallback).
 */
export function buildAntigravityDeepLink(prompt: string, isMobile = false): string {
    const clean = prompt.trim().replace(/^>\s*/, '').trim();
    if (!clean) return '';

    const encoded = encodeURIComponent(clean);
    if (isMobile) {
        return `https://antigravity.google.com/remote?q=${encoded}`;
    }
    return `antigravity://open?prompt=${encoded}`;
}
