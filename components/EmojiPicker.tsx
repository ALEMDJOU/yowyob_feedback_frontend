'use client';

import React from 'react';
import { POPULAR_EMOJIS } from '@/lib/constants';

interface EmojiPickerProps {
    onEmojiSelect: (emoji: string) => void;
    onClose?: () => void;
}

export default function EmojiPicker({ onEmojiSelect, onClose }: EmojiPickerProps) {
    return (
        <div className="absolute bottom-full left-0 z-[9999] mb-2.5 grid grid-cols-5 gap-2 rounded-xl border border-solid border-gray-200 bg-white p-2.5 shadow-[0_10px_25px_rgba(0,0,0,0.1)]">
            {POPULAR_EMOJIS.map((emoji) => (
                <button
                    key={emoji}
                    onClick={(e) => {
                        e.preventDefault();
                        onEmojiSelect(emoji);
                    }}
                    className="cursor-pointer rounded-lg border-none bg-transparent p-[5px] text-2xl transition-colors duration-200 hover:bg-gray-100"
                >
                    {emoji}
                </button>
            ))}
        </div>
    );
}
