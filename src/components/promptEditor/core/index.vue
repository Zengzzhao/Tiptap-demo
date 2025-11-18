<!-- 二次封装的编辑器内核 -->
<template>
    <EditorContent :editor="editor" class="editor-content"></EditorContent>
</template>

<script setup lang="ts">
import { useEditor, EditorContent } from '@tiptap/vue-3';
import StarterKit from '@tiptap/starter-kit';
import Highlight from '@tiptap/extension-highlight';
import Typography from '@tiptap/extension-typography';
import { VariableMark } from '../extension/VariableMark';
import Mention from '@tiptap/extension-mention';
import { convertNewlinesToBr, transformToolsDataToArrayFormat } from '../common/utils';
import baseSuggestion from '../extension/suggestion';
import { ToolMark } from '../extension/ToolMark';
import { onBeforeUnmount, watch } from 'vue';

const props = defineProps<{
    modelContent: string; // 传入纯文本编辑器初始内容，编辑器内部会自动将其转换为html格式
    onEditVariable: (key: string) => void; // 点击编辑变量按钮的回调
    showEditButtons: boolean; // 是否显示变量编辑的笔的按钮
    needToolPopover: boolean; // 是否需要工具（知识库、MCP、记忆变量）浮层
    knowledgeBase?: any;
    mcpInfoList?: any;
    memoryVariables?: any;
}>();
const emits = defineEmits<{
    (e: 'update:modelContent', value: string): void;
}>();

// 工具浮层相关逻辑
// 需要实现工具浮层的编辑器的suggestion对象配置
const suggestion = {
    ...baseSuggestion,
    items: () =>
        transformToolsDataToArrayFormat({
            knowledgeBase: props.knowledgeBase,
            mcpInfoList: props.mcpInfoList,
            memoryVariables: props.memoryVariables,
        }),
};
// 编辑器实例
const editor = useEditor({
    content: props.modelContent,
    extensions: [
        StarterKit,
        Highlight,
        Typography,
        VariableMark.configure({
            onEditVariable: props.onEditVariable,
            showEditButtons: props.showEditButtons,
        }),
        ToolMark,
        Mention.configure({
            suggestion,
        }),
    ],
    // 编辑器内容变化时触发
    onUpdate: ({ editor }) => {
        emits('update:modelContent', editor.getText()); // 将当前编辑器最新内容往父组件同步
    },
});
// 外部v-model更新内容，同步到编辑器
watch(
    () => props.modelContent,
    newContent => {
        // 内容不同时才更新
        if (editor.value?.getText() !== props.modelContent) {
            newContent = convertNewlinesToBr(newContent); // 转换换行符\n为<br>标签
            editor.value?.commands.setContent(newContent || '');
            return;
        }
    },
);

// 卸载前销毁编辑器实例
onBeforeUnmount(() => {
    editor.value?.destroy();
});

// 暴露给父组件的方法和属性
defineExpose({
    editor, // 编辑器实例
});
</script>

<style lang="scss" scoped>
.editor-content {
    width: 100%;
    height: 100%;
}
// 编辑器样式
:deep(.tiptap) {
    border: 1px solid #e6e6e6;
    border-radius: 4px;
    height: 100%;
    padding: 12px;
    outline: none;
    overflow: auto;
    // 变量高亮样式（{{变量名}} 语法会转成该样式）
    // 变量编辑按钮的高亮样式
    .promptEditor-variable-mark,
    .promptEditor-variable-edit-btn {
        padding-left: 4px;
        background-color: #f0f7ff; /* 淡蓝色背景 */
        color: var(--el-text-brand); /* Element Plus 品牌色 */
    }
    // 已填写变量值的变量标记的样式
    .promptEditor-variable-mark-filled {
        background-color: #eef9f1; /* 淡绿色背景 */
        color: #30c453; /* 深绿色文字 */
    }
    // 变量编辑按钮的样式
    .promptEditor-variable-edit-btn {
        cursor: pointer;
        // 已填写变量值的变量编辑按钮的样式
        &.promptEditor-variable-edit-btn-filled {
            background-color: #eef9f1; /* 淡绿色背景 */
        }
        // 变量值显示样式
        .promptEditor-variable-edit-value {
            display: inline-block;
            max-width: 120px; /* 限制最大宽度 */
            overflow: hidden;
            text-overflow: ellipsis; /* 超出部分显示省略号 */
            white-space: nowrap; /* 不换行 */
            vertical-align: middle; /* 确保和图标对齐 */
            color: #898a8c;
            font-size: 12px;
        }
    }
    // 工具（知识库、MCP、记忆变量）高亮样式
    .promptEditor-tool-mark {
        padding-left: 4px;
        background-color: #f0f7ff; /* 淡蓝色背景 */
        color: var(--el-text-brand); /* Element Plus 品牌色 */
    }

    // 编辑器内md语法样式
    /* List styles */
    ul,
    ol {
        padding: 0 1rem;
        margin: 1.25rem 1rem 1.25rem 0.4rem;

        li p {
            margin-top: 0.25em;
            margin-bottom: 0.25em;
        }
    }

    /* Heading styles */
    h1,
    h2,
    h3,
    h4,
    h5,
    h6 {
        line-height: 1.1;
        margin-top: 2.5rem;
        text-wrap: pretty;
    }

    h1,
    h2 {
        margin-top: 3.5rem;
        margin-bottom: 1.5rem;
    }

    h1 {
        font-size: 1.4rem;
    }

    h2 {
        font-size: 1.2rem;
    }

    h3 {
        font-size: 1.1rem;
    }

    h4,
    h5,
    h6 {
        font-size: 1rem;
    }

    /* Code and preformatted text styles */
    code {
        background-color: var(--purple-light);
        border-radius: 0.4rem;
        color: var(--black);
        font-size: 0.85rem;
        padding: 0.25em 0.3em;
    }

    pre {
        background: var(--black);
        border-radius: 0.5rem;
        color: var(--white);
        font-family: 'JetBrainsMono', monospace;
        margin: 1.5rem 0;
        padding: 0.75rem 1rem;

        code {
            background: none;
            color: inherit;
            font-size: 0.8rem;
            padding: 0;
        }
    }

    mark {
        background-color: #faf594;
        border-radius: 0.4rem;
        box-decoration-break: clone;
        padding: 0.1rem 0.3rem;
    }

    blockquote {
        border-left: 3px solid var(--gray-3);
        margin: 1.5rem 0;
        padding-left: 1rem;
    }

    hr {
        border: none;
        border-top: 1px solid var(--gray-2);
        margin: 2rem 0;
    }
    // 编辑器内md语法样式结束
}
</style>
