<template>
    <div class="prompt-editor-container">
        <!--PromptParameterEditor：通过 CSS 固定在右上角 -->
        <PromptParameterEditor
            ref="promptParameterEditor"
            class="prompt-parameter-editor"
            v-if="props.needPromptParameterEditor"
            v-show="showPromptParameterEditor"
            @generate-variables-click="handleGenerate"
        ></PromptParameterEditor>
        <!-- 编辑器主体核心 -->
        <Core
            ref="promptEditorRef"
            v-model:model-content="modelContent"
            :onEditVariable="showVariablesEditor"
            :show-edit-buttons="props.needPromptParameterEditor"
            :need-tool-popover="props.needToolPopover"
            :knowledgeBase="props.knowledgeBase"
            :mcpInfoList="props.mcpInfoList"
            :memoryVariables="props.memoryVariables"
        ></Core>
    </div>
</template>

<script setup lang="ts">
import Core from './core/index.vue';
import PromptParameterEditor from './components/PromptParameterEditor.vue';
import { whiteListClass } from './common/constant';
import { usePromptEditorStore } from './hooks/usePromptEditorStore';
import { transformVariablesObjectToArray } from './common/utils';

interface Variable {
    key: string;
    value: string;
    type: string;
}
interface ChangeEventData {
    contentWithVar: string;
    contentRealVar: string;
    variables: Variable[];
}

const promptEditorRef = ref<InstanceType<typeof Core> | null>(null); // Core 组件实例
const { variables, resetVariables } = usePromptEditorStore(); // 编辑器的变量
// 传递给编辑器的纯文本内容
const modelContent = defineModel('modelContent', {
    type: String,
    default: '',
});
const props = withDefaults(
    defineProps<{
        needPromptParameterEditor?: boolean; // 是否需要 PromptParameterEditor组件、编辑器中变量编辑的笔的按钮
        needToolPopover?: boolean; // 是否需要工具（知识库、MCP、记忆变量）浮层
        knowledgeBase?: any;
        mcpInfoList?: any;
        memoryVariables?: any;
    }>(),
    {
        needPromptParameterEditor: true,
        needToolPopover: false,
    },
);
const emits = defineEmits<{
    (e: 'change', changeData: ChangeEventData): void; // 适配外层父组件
    (e: 'generate-variables-click'): void;
}>();

// 需要PromptParameterEditor组件处对于PromptParameterEditor操作的相关逻辑
const promptParameterEditor = ref<InstanceType<typeof PromptParameterEditor> | null>(null);
const showPromptParameterEditor = ref(false); // 需要PromptParameterEditor组件处用于控制 PromptParameterEditor 的显示/隐藏
const clickedVarKeyForFocus = ref<string | null>(null); // 记录被点击的变量key，用于聚焦
/**
 * 控制 PromptParameterEditor 显示的统一函数
 * @param keyToFocus 可选，指定打开后需要聚焦的变量key
 */
const showVariablesEditor = (keyToFocus?: string) => {
    showPromptParameterEditor.value = true;
    clickedVarKeyForFocus.value = keyToFocus || null; // 保存需要聚焦的key
    nextTick(() => {
        // 如果指定了 keyToFocus，则调用子组件的方法进行聚焦和滚动
        if (showPromptParameterEditor.value && promptParameterEditor.value && clickedVarKeyForFocus.value) {
            promptParameterEditor.value.focusAndScrollToVariable(clickedVarKeyForFocus.value);
        }
    });
};
// 处理"AI生成变量"按钮点击 (从 PromptParameterEditor 透传上来)
const handleGenerate = () => {
    emits('generate-variables-click');
};

// 适配外层父组件的方法
// 暴露给父组件的方法
defineExpose({
    openEditorForAllVariables: showVariablesEditor,
    setContent: (content: string) => {
        modelContent.value = content;
    },
    getContent: () => {
        // 返回纯文本内容
        return promptEditorRef.value?.editor?.getText() || '';
    },
    validateVariables: () => promptParameterEditor.value?.validateAll(),
    getVariables: (): Variable[] => {
        return transformVariablesObjectToArray(variables.value);
    },
    setVariables: (newVariables: Record<string, string>) => {
        Object.entries(newVariables).forEach(([key, value]) => {
            variables.value[key] = value;
        });
        // 关闭加载状态
        promptParameterEditor.value?.closeLoading();
    },
    getEditor: () => {
        return promptEditorRef.value?.editor;
    },
});

// 监听编辑器内容变化，向父组件传递最新变量（适配外层父组件）
watch(modelContent, async () => {
    await nextTick(); // 确保编辑器内容已经更新
    // 向父组件发出 change 事件，将最新的变量转为上层父组件需要的形式返回
    emits('change', {
        contentWithVar: '',
        contentRealVar: '',
        variables: transformVariablesObjectToArray(variables.value),
    });
});

// 生命周期
// 点击PromptParameterEditor白名单外的元素关闭PromptParameterEditor
const handleClickOutside = (event: MouseEvent) => {
    if (!showPromptParameterEditor.value) return; // 如果PromptParameterEditor未打开，直接返回
    const target = event.target as HTMLElement; // 取得点击的目标元素
    const promptParameterEditorElement = document.querySelector('.prompt-parameter-editor');
    // 点击元素在PromptParameterEditor外部
    if (promptParameterEditorElement && !promptParameterEditorElement.contains(target)) {
        if (!whiteListClass.some(className => target.classList.contains(className))) {
            // 查看当前点击元素不在白名单内，关闭PromptParameterEditor
            showPromptParameterEditor.value = false;
        }
        // 清空聚焦变量key,清空表单校验状态
        promptParameterEditor.value?.clearFormRefValidate();
        clickedVarKeyForFocus.value = null;
    }
};
onMounted(() => {
    document.addEventListener('click', handleClickOutside, true);
});
onBeforeUnmount(() => {
    document.removeEventListener('click', handleClickOutside, true);
    resetVariables();
});
</script>

<style lang="scss" scoped>
.prompt-editor-container {
    position: relative;
    /* PromptParameterEditor (变量编辑弹窗) 的样式 */
    .prompt-parameter-editor {
        position: absolute; /* 绝对定位 */
        top: 5px; /* 距离顶部 5px (可调整) */
        right: 5px; /* 距离右侧 5px (可调整) */
        background: white;
        border: 1px solid #e0e0e0;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15); /* 更明显的阴影 */
        z-index: 1000; /* 确保在最上层 */
        min-width: 336px; /* 最小宽度 */
        border-radius: 6px; /* 圆角 */
    }
}
</style>
