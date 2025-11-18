// {{工具}}标记扩展
import { Mark, getMarkRange } from '@tiptap/core';

declare module '@tiptap/core' {
    interface Commands<ReturnType> {
        toolMark: {
            // 将当前选区设置为工具标记
            setToolMark: () => ReturnType;
            // 取消工具标记
            unsetToolMark: () => ReturnType;
            // 切换工具标记
            toogleToolMark: () => ReturnType;
        };
    }
}

export const ToolMark = Mark.create({
    name: 'toolMark',
    inclusive: false,
    parseHTML() {
        return [{ tag: 'span[promptEditor-tool-mark]' }];
    },
    renderHTML() {
        return ['span', { class: 'promptEditor-tool-mark' }, 0];
    },
    addCommands() {
        return {
            setToolMark:
                () =>
                ({ commands }) => {
                    return commands.setMark(this.name);
                },
            unsetToolMark:
                () =>
                ({ commands }) => {
                    return commands.unsetMark(this.name);
                },
            toogleToolMark:
                () =>
                ({ commands }) => {
                    return commands.toggleMark(this.name);
                },
        };
    },
    addKeyboardShortcuts() {
        return {
            Backspace: ({ editor }) => {
                const $from = editor.state.selection.$from;
                const range = getMarkRange($from, this.type);
                if (!range) return false;
                if (editor.state.selection.from === range.from) return false;
                editor.chain().focus().setTextSelection(range).deleteSelection().run();
                return true;
            },
        };
    },
});
