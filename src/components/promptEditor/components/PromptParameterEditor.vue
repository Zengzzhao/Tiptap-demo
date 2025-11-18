<template>
    <div class="prompt-parameter-editor" v-loading="loading">
        <div class="header">
            <span class="title">变量内容</span>
            <el-button
                type="primary"
                link
                @click="handleGenerateVariablesClick"
                :disabled="Object.keys(variables).length === 0"
            >
                <img :src="common_ai" alt="AI 优化" style="width: 16px; height: 16px" />
                AI 生成变量
            </el-button>
        </div>
        <!--   变量表单部分  -->
        <div class="content">
            <!-- 当前编辑器变量为空时的提示 -->
            <div v-if="Object.keys(variables).length === 0" class="empty-state">
                <el-empty description="暂无变量可编辑" :image-size="100" />
            </div>
            <!-- 变量编辑表单 -->
            <el-form v-if="Object.keys(variables).length > 0" :model="variables" :rules="formRules" ref="formRef">
                <div
                    v-for="(variable, key) in variables"
                    :key="key"
                    class="parameter-item"
                    :ref="el => (itemRefs[key] = el as HTMLElement)"
                >
                    <el-tag
                        type="info"
                        effect="plain"
                        :class="[
                            'key-tag',
                            {
                                'key-tag-filled':
                                    typeof variables[key] === 'string' ? variables[key]?.trim() : !!variables[key],
                            },
                        ]"
                    >
                        &#123;&#123;{{ key }}&#125;&#125;
                    </el-tag>
                    <el-form-item :prop="key">
                        <el-input
                            :ref="
                                el => {
                                    if (el) inputRefs[key] = el;
                                }
                            "
                            v-model="variables[key]"
                            type="textarea"
                            :autosize="{ minRows: 2, maxRows: 2 }"
                            placeholder="请输入"
                        />
                        <!-- 字段错误信息 -->
                        <div v-if="fieldErrors[key]" class="error-message">
                            {{ fieldErrors[key] }}
                        </div>
                    </el-form-item>
                </div>
            </el-form>
        </div>
    </div>
</template>

<script setup lang="ts">
import { ref, nextTick, onBeforeUpdate, computed } from 'vue';
import { ElInput, ElTag, ElButton, ElEmpty, ElForm, ElFormItem } from '@ks-infra/element-plus';
import common_ai from '@/assets/images/common_ai.light2x.png';
import { usePromptEditorStore } from '../hooks/usePromptEditorStore';

const { variables } = usePromptEditorStore();
const emit = defineEmits<{
    (e: 'generate-variables-click'): void;
}>();
const loading = ref(false); // 加载状态
// 用于存储每个变量项的 DOM 元素引用，用于滚动
const itemRefs = ref<Record<string, HTMLElement | null>>({});
// 用于存储每个 ElInput 组件实例的引用，用于聚焦
const inputRefs = ref<Record<string, any>>({});
// 表单引用
const formRef = ref<InstanceType<typeof ElForm>>();
// 字段错误信息
const fieldErrors = ref<Record<string, string>>({});

// 验证逻辑
// 表单验证规则
const formRules = computed(() => {
    const rules: Record<string, any[]> = {};
    Object.keys(variables.value).forEach(key => {
        const isMediaVariable = /^(image::|video::|audio::)/.test(key);

        rules[key] = [
            {
                required: true,
                message: '变量内容不能为空',
                trigger: 'change',
            },
        ];

        if (isMediaVariable) {
            rules[key].push({
                validator: (rule: any, value: string, callback: Function) => {
                    if (!value) return callback();
                    if (!value.trim().toLowerCase().startsWith('http')) {
                        callback(new Error('请输入正确的链接地址'));
                    } else {
                        callback();
                    }
                },
                trigger: 'change',
            });
        }
    });
    return rules;
});
// 验证指定字段
const validateField = (key: string) => {
    if (formRef.value) {
        formRef.value.validateField(key, (valid, invalidFields) => {
            if (!valid && invalidFields && invalidFields[key]) {
                fieldErrors.value[key] = invalidFields[key][0].message;
            } else {
                delete fieldErrors.value[key];
            }
        });
    }
};
// 验证所有字段
const validateAll = (): Promise<boolean> => {
    return new Promise(resolve => {
        if (formRef.value) {
            formRef.value.validate(valid => {
                resolve(valid);
            });
        } else {
            resolve(true);
        }
    });
};
// 清除表单验证状态
const clearFormRefValidate = () => {
    if (formRef.value) {
        formRef.value.clearValidate();
    }
};

// 处理"AI生成变量"按钮点击
const handleGenerateVariablesClick = () => {
    loading.value = true;
    emit('generate-variables-click');
};
// 关闭"AI生成变量"的加载状态
const closeLoading = () => {
    loading.value = false;
};

// 聚焦并滚动到指定的变量输入框
const focusAndScrollToVariable = async (key: string) => {
    await nextTick(); // 确保 DOM 元素已渲染和 refs 已更新

    const inputInstance = inputRefs.value[key]; // 获取 ElInput 组件实例
    const itemElement = itemRefs.value[key]; // 获取包含变量项的 DOM 元素

    if (inputInstance && typeof inputInstance.focus === 'function') {
        inputInstance.focus(); // 调用 ElInput 的 focus 方法
        if (itemElement) {
            // 将对应的变量项滚动到视图中央
            itemElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } else {
            console.warn(`未能找到键为 "${key}" 的变量项元素进行滚动。`);
        }
    } else {
        console.warn(`未能找到键为 "${key}" 的输入框实例或其没有 focus 方法。`);
    }
};

// 暴露给父组件的方法
defineExpose({
    validateAll,
    validateField,
    focusAndScrollToVariable,
    clearFormRefValidate,
    closeLoading,
});

// 生命周期
// 在组件更新前清除 refs，以避免内存泄漏和错误的引用
onBeforeUpdate(() => {
    itemRefs.value = {};
    inputRefs.value = {};
});
</script>

<style scoped lang="scss">
.prompt-parameter-editor {
    padding: 16px 10px;
    background-color: #fff;
    border-radius: 8px;
    box-shadow:
        0px 1px 8px 0px #0c121f14,
        0px 8px 16px -8px #0c121f14;

    // prompt变量编辑器头部
    .header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 15px;
        .title {
            font-size: 16px;
            font-weight: 600;
            color: #303133;
        }
    }

    // 变量表单部分
    .content {
        padding: 0 10px;
        max-height: 400px;
        overflow-y: auto;
        /* --- 自定义滚动条样式 --- */
        /* 滚动条整体部分 */
        &::-webkit-scrollbar {
            width: 8px;
            height: 8px;
        }

        /* 滚动条滑块 - 默认透明 */
        &::-webkit-scrollbar-thumb {
            background-color: transparent; /* 默认透明 */
            border-radius: 4px;
            border: 2px solid transparent;
            background-clip: padding-box;
        }

        /* 滚动条轨道 - 默认透明 */
        &::-webkit-scrollbar-track {
            background-color: transparent; /* 默认透明 */
            border-radius: 4px;
        }

        /* 当鼠标悬停在 .content 区域时，显示滚动条 */
        &:hover::-webkit-scrollbar-thumb {
            background-color: #c1c1c1; /* 滑块颜色 */
        }

        &:hover::-webkit-scrollbar-track {
            background-color: #f1f1f1; /* 轨道颜色 */
        }

        /* 滚动条滑块在悬浮时（当滚动条本身被悬浮时，进一步改变颜色，可选）*/
        /* &:hover::-webkit-scrollbar-thumb:hover {
        background-color: #a8a8a8;
    } */
        /* --- 自定义滚动条样式结束 --- */

        // 表单内容为空时的状态样式
        .empty-state {
            display: flex;
            justify-content: center;
            align-items: center;
            min-height: 150px;
            color: #909399;
        }

        // 每个变量项的样式
        .parameter-item {
            margin-bottom: 20px;
        }
        .parameter-item:last-child {
            margin-bottom: 0;
        }
    }
}
// 每个变量标签的样式
.key-tag {
    margin-bottom: 8px;
    display: inline-block;
    color: var(--el-text-brand);
    background-color: #f0f7ff;
    font-size: 14px;
    font-weight: 400;
    border: none;
}
.key-tag-filled {
    color: #30c453 !important;
    background-color: #eef9f1 !important;
}
// 字段错误信息样式
.error-message {
    color: var(--el-color-danger);
    font-size: 12px;
    margin-top: 4px;
    line-height: 1.2;
}
</style>
