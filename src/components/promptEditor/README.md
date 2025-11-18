# PromptEditor 提示词编辑器组件

基于 Tiptap 富文本编辑器的提示词编辑组件，支持变量标记、变量编辑、工具浮层等功能。本组件专为 AI Prompt 场景设计，提供了便捷的变量管理和工具集成能力。

## ✨ 特性

### 核心功能
- **变量标记**：支持 `{{变量名}}` 语法，自动识别并高亮显示
- **变量编辑**：可视化编辑变量值，支持实时预览和验证
- **工具浮层**：输入 `{{` 触发工具选择浮层（知识库、MCP、记忆变量）
- **AI 生成变量**：支持 AI 智能生成变量值
- **Markdown 支持**：基础的 Markdown 格式化能力
- **响应式设计**：自适应不同屏幕尺寸

### 用户体验
- **智能补全**：输入 `{` 自动补全 `}`
- **一键删除**：Backspace 键可删除整个变量标记
- **聚焦定位**：点击变量编辑按钮自动定位到对应输入框
- **状态可视化**：已填写和未填写变量的样式区分
- **表单验证**：支持必填和格式校验（如 URL 格式）

---

## 🏗️ 架构设计

### 组件层次结构

```
PromptEditor (入口组件)
├── Core (编辑器核心)
│   ├── Tiptap EditorContent (编辑器实例)
│   └── Extensions (扩展)
│       ├── VariableMark (变量标记扩展)
│       ├── ToolMark (工具标记扩展)
│       ├── Mention (提及扩展 - 用于工具浮层)
│       └── 其他 Tiptap 扩展
└── PromptParameterEditor (变量编辑面板)
    └── 变量表单列表
```

### 技术栈

- **Tiptap**: 基于 ProseMirror 的富文本编辑器框架
- **Vue 3**: 组合式 API
- **Element Plus**: UI 组件库
- **@floating-ui/dom**: 浮层定位
- **Pinia/自定义 Store**: 状态管理

### 目录结构

```
promptEditor/
├── index.vue                    # 入口组件
├── core/
│   └── index.vue               # 编辑器核心组件
├── components/
│   ├── PromptParameterEditor.vue  # 变量编辑面板
│   └── ToolList.vue            # 工具浮层列表
├── extension/
│   ├── VariableMark.ts         # 变量标记扩展
│   ├── ToolMark.ts             # 工具标记扩展
│   └── suggestion.ts           # Mention 配置
├── hooks/
│   └── usePromptEditorStore.ts # 状态管理 Hook
├── common/
│   ├── constant.ts             # 常量配置
│   └── utils.ts                # 工具函数
├── types/
│   └── index.ts                # TypeScript 类型定义
└── README.md                   # 文档
```

---

## 🔧 核心实现思路

### 1. 变量标记系统 (VariableMark Extension)

#### 实现原理

变量标记基于 Tiptap 的 **Mark** 概念实现，Mark 是一种文本装饰，可以附加在文本节点上。

#### 关键技术点

**1.1 变量识别与标记**

```typescript
// 正则匹配 {{变量名}} 语法
const VALID_VAR_REGEX = /{{[^{}\s]+}}/;

// normalizeVariables 命令：自动扫描文档并标记变量
state.doc.descendants((node, pos) => {
  if (!node.isText) return;
  const text = node.text;
  const ranges = findInnerVariableRanges(text);
  if (ranges) {
    const { start, end } = ranges;
    tr.addMark(pos + start, pos + end, this.type.create());
  }
});
```

**1.2 变量值存储与同步**

- 使用 `usePromptEditorStore` 维护变量键值对
- 在 `onUpdate` 钩子中同步编辑器内容与 Store
- 自动添加新变量，删除不存在的变量

```typescript
onUpdate({ editor }) {
  const variableKeysInEditor = getAllVariableKeysFromEditorContent(editor.state.doc);
  // 删除 Store 中已不存在于编辑器的变量
  for (const key in variables.value) {
    if (!variableKeysInEditor.includes(key)) {
      delete variables.value[key];
    }
  }
  // 添加新变量
  for (const key of variableKeysInEditor) {
    if (!(key in variables.value)) {
      variables.value[key] = '';
    }
  }
}
```

**1.3 编辑按钮装饰器 (Decoration)**

使用 ProseMirror 的 **Decoration** 在每个变量标记后动态渲染编辑按钮：

```typescript
addProseMirrorPlugins() {
  return [
    new Plugin({
      props: {
        decorations: state => {
          const editBtns: Decoration[] = [];
          state.doc.descendants((node, pos) => {
            if (hasVariableMark(node)) {
              const key = extractVariableKey(node.text);
              const val = variables.value[key] || '';
              // 创建编辑按钮 Widget
              const editBtn = Decoration.widget(pos + node.text.length, () => {
                const button = createEditButton(key, val);
                button.addEventListener('click', () => onEditVariable(key));
                return button;
              });
              editBtns.push(editBtn);
            }
          });
          return DecorationSet.create(state.doc, editBtns);
        }
      }
    })
  ];
}
```

**1.4 键盘交互优化**

```typescript
addKeyboardShortcuts() {
  return {
    // 输入 { 自动补全 }
    '{': ({ editor }) => {
      editor.chain().insertContent('{}').setTextSelection(from + 1).run();
      return true;
    },
    // Backspace 删除整个变量标记
    'Backspace': ({ editor }) => {
      const range = getMarkRange($from, this.type);
      if (range) {
        editor.chain().setTextSelection(range).deleteSelection().run();
        return true;
      }
      return false;
    }
  };
}
```

---

### 2. 工具浮层系统 (Mention Extension + Suggestion)

#### 实现原理

利用 Tiptap 的 **Mention** 扩展和自定义 **Suggestion** 配置实现输入 `{{` 触发浮层。

#### 关键技术点

**2.1 触发机制**

```typescript
// suggestion.ts
export default {
  char: '{{', // 输入 {{ 触发
  items: () => transformToolsDataToArrayFormat({
    knowledgeBase: props.knowledgeBase,
    mcpInfoList: props.mcpInfoList,
    memoryVariables: props.memoryVariables
  })
}
```

**2.2 浮层定位**

使用 `@floating-ui/dom` 实现智能定位：

```typescript
import { computePosition, flip, shift } from '@floating-ui/dom';

const updatePosition = (editor, element) => {
  const virtualElement = {
    getBoundingClientRect: () => posToDOMRect(editor.view, from, to)
  };
  computePosition(virtualElement, element, {
    placement: 'bottom-start',
    middleware: [shift(), flip()] // 防止溢出
  }).then(({ x, y }) => {
    element.style.left = `${x}px`;
    element.style.top = `${y}px`;
  });
};
```

**2.3 选择处理**

```typescript
command: ({ editor, range, props }) => {
  const label = props?.id ?? '';
  const content = `{{${label}`;
  editor
    .chain()
    .insertContentAt(range, content)
    .setTextSelection({ from: range.from, to: range.from + content.length + 2 })
    .setToolMark() // 应用工具标记
    .setTextSelection(range.from + content.length + 2) // 光标定位到 }} 后
    .run();
}
```

---

### 3. 变量编辑面板 (PromptParameterEditor)

#### 实现原理

浮层式变量编辑面板，通过 CSS 绝对定位固定在编辑器右上角。

#### 关键技术点

**3.1 响应式显示/隐藏**

```typescript
// 白名单机制：点击白名单外的元素关闭面板
const handleClickOutside = (event: MouseEvent) => {
  const target = event.target as HTMLElement;
  const panel = document.querySelector('.prompt-parameter-editor');
  if (panel && !panel.contains(target)) {
    if (!whiteListClass.some(cls => target.classList.contains(cls))) {
      showPromptParameterEditor.value = false;
    }
  }
};
```

**3.2 聚焦与滚动**

点击变量编辑按钮后自动聚焦到对应输入框：

```typescript
const focusAndScrollToVariable = async (key: string) => {
  await nextTick();
  const inputInstance = inputRefs.value[key];
  const itemElement = itemRefs.value[key];
  inputInstance?.focus();
  itemElement?.scrollIntoView({ behavior: 'smooth', block: 'center' });
};
```

**3.3 表单验证**

```typescript
const formRules = computed(() => {
  const rules: Record<string, any[]> = {};
  Object.keys(variables.value).forEach(key => {
    rules[key] = [{ required: true, message: '变量内容不能为空' }];
    // 媒体类型变量需要 URL 格式校验
    if (/^(image::|video::|audio::)/.test(key)) {
      rules[key].push({
        validator: (rule, value, callback) => {
          if (value && !value.trim().toLowerCase().startsWith('http')) {
            callback(new Error('请输入正确的链接地址'));
          } else {
            callback();
          }
        }
      });
    }
  });
  return rules;
});
```

---

### 4. 状态管理 (usePromptEditorStore)

#### 实现原理

基于 Vue 3 组合式 API 实现的轻量级状态管理，支持多实例隔离。

```typescript
const storeInstances = new Map<string, SharedStore>();

export function usePromptEditorStore(storeKey = 'default') {
  if (storeInstances.has(storeKey)) {
    return storeInstances.get(storeKey)!;
  }
  const store: SharedStore = {
    variables: ref<Variables>({}),
    setVariable(key, value) { store.variables.value[key] = value; },
    getVariable(key) { return store.variables.value[key]; },
    resetVariables() { store.variables.value = {}; }
  };
  storeInstances.set(storeKey, store);
  return store;
}
```

---

## 📖 使用方式

### 基础用法

```vue
<template>
  <PromptEditor
    v-model:model-content="promptContent"
    :need-prompt-parameter-editor="true"
    :need-tool-popover="true"
    :knowledgeBase="knowledgeBaseList"
    :mcpInfoList="mcpList"
    :memoryVariables="memoryVars"
    @change="handleChange"
    @generate-variables-click="handleAIGenerate"
  />
</template>

<script setup>
import { ref } from 'vue';
import PromptEditor from '@/components/promptEditor/index.vue';

const promptContent = ref('你好，{{userName}}！');

const handleChange = (changeData) => {
  console.log('变量列表：', changeData.variables);
};

const handleAIGenerate = () => {
  // 调用 AI API 生成变量值
};
</script>
```

### 通过 Ref 调用方法

```vue
<template>
  <PromptEditor ref="editorRef" />
  <button @click="validate">验证变量</button>
</template>

<script setup>
const editorRef = ref();

const validate = async () => {
  const isValid = await editorRef.value?.validateVariables();
  if (isValid) {
    const variables = editorRef.value?.getVariables();
    console.log('变量值：', variables);
  }
};
</script>
```

---

## 📚 API 文档

### Props

| 属性名 | 类型 | 默认值 | 说明 |
|--------|------|--------|------|
| `modelContent` | `String` | `''` | v-model 绑定的编辑器内容（纯文本） |
| `needPromptParameterEditor` | `Boolean` | `true` | 是否显示变量编辑面板和编辑按钮 |
| `needToolPopover` | `Boolean` | `false` | 是否启用工具浮层（输入 `{{` 触发） |
| `knowledgeBase` | `Array` | `[]` | 知识库数据列表 |
| `mcpInfoList` | `Array` | `[]` | MCP 工具列表 |
| `memoryVariables` | `Array` | `[]` | 记忆变量列表 |

### Events

| 事件名 | 参数 | 说明 |
|--------|------|------|
| `change` | `(changeData: ChangeEventData)` | 编辑器内容或变量变化时触发 |
| `generate-variables-click` | `()` | 点击 "AI 生成变量" 按钮时触发 |

**ChangeEventData 类型：**

```typescript
interface ChangeEventData {
  contentWithVar: string;      // 保留字段
  contentRealVar: string;      // 保留字段
  variables: Variable[];       // 变量列表
}

interface Variable {
  key: string;                 // 变量名
  value: string;               // 变量值
  type: 'text-input' | 'file'; // 变量类型
}
```

### Methods (通过 Ref 调用)

| 方法名 | 参数 | 返回值 | 说明 |
|--------|------|--------|------|
| `openEditorForAllVariables` | `(keyToFocus?: string)` | `void` | 打开变量编辑面板，可选聚焦到指定变量 |
| `setContent` | `(content: string)` | `void` | 设置编辑器内容 |
| `getContent` | - | `string` | 获取编辑器纯文本内容 |
| `validateVariables` | - | `Promise<boolean>` | 验证所有变量（必填、格式校验） |
| `getVariables` | - | `Variable[]` | 获取变量列表 |
| `setVariables` | `(newVariables: Record<string, string>)` | `void` | 批量设置变量值（常用于 AI 生成） |
| `getEditor` | - | `Editor` | 获取 Tiptap 编辑器实例 |

---

## 🚀 功能扩展思路

### 1. 变量系统增强

#### 1.1 变量类型扩展

**当前支持**：
- `text-input`: 普通文本变量
- `file`: 文件类型变量（`image::`、`video::`、`audio::` 前缀）

**扩展方向**：

```typescript
// 新增变量类型
enum VariableType {
  TEXT = 'text',
  FILE = 'file',
  SELECT = 'select',        // 下拉选择
  MULTI_SELECT = 'multi-select', // 多选
  DATE = 'date',            // 日期
  NUMBER = 'number',        // 数字
  JSON = 'json',            // JSON 对象
  CODE = 'code'             // 代码块
}

// 变量配置扩展
interface VariableConfig {
  key: string;
  type: VariableType;
  defaultValue?: any;
  options?: Array<{ label: string; value: any }>; // 用于 select
  validation?: {
    required?: boolean;
    min?: number;
    max?: number;
    pattern?: RegExp;
    custom?: (value: any) => boolean | string;
  };
  display?: {
    label?: string;
    placeholder?: string;
    description?: string;
  };
}
```

**实现要点**：

1. 扩展 `VariableMark` 解析变量类型语法：
   ```
   {{userName}}           // 默认 text
   {{age:number}}         // 数字类型
   {{gender:select}}      // 下拉选择
   {{tags:multi-select}}  // 多选
   ```

2. `PromptParameterEditor` 根据类型动态渲染输入组件：
   ```vue
   <component
     :is="getInputComponent(variable.type)"
     v-model="variables[key]"
     v-bind="getInputProps(variable)"
   />
   ```

#### 1.2 变量依赖与联动

**场景**：变量 B 的可选项依赖于变量 A 的值。

```typescript
interface VariableDependency {
  target: string;  // 目标变量
  source: string;  // 依赖的源变量
  transform: (sourceValue: any) => any; // 转换函数
}

// 示例：城市依赖于省份
const dependencies: VariableDependency[] = [
  {
    target: 'city',
    source: 'province',
    transform: (province) => getCitiesByProvince(province)
  }
];
```

#### 1.3 变量模板库

**功能**：保存常用变量组合为模板。

```typescript
interface VariableTemplate {
  id: string;
  name: string;
  description: string;
  variables: Record<string, VariableConfig>;
  tags: string[];
}

// 使用场景
const emailTemplate: VariableTemplate = {
  id: 'email-001',
  name: '邮件发送模板',
  variables: {
    'recipient': { type: 'text', validation: { required: true, pattern: EMAIL_REGEX } },
    'subject': { type: 'text', validation: { required: true } },
    'body': { type: 'text', validation: { required: true } }
  }
};
```

---

### 2. 编辑器功能增强

#### 2.1 条件渲染语法

**需求**：支持根据变量值动态显示不同内容。

```
{{#if isPremiumUser}}
  尊敬的高级会员，您好！
{{else}}
  尊敬的用户，您好！
{{/if}}
```

**实现思路**：

1. 创建 `ConditionalBlock` Node Extension
2. 解析 `{{#if}}` `{{else}}` `{{/if}}` 语法
3. 在最终渲染时根据变量值选择分支

```typescript
export const ConditionalBlock = Node.create({
  name: 'conditionalBlock',
  group: 'block',
  content: 'block+',
  addAttributes() {
    return {
      condition: { default: '' },
      branch: { default: 'if' } // 'if' | 'else'
    };
  },
  parseHTML() {
    return [{ tag: 'div[data-conditional-block]' }];
  },
  renderHTML({ node, HTMLAttributes }) {
    return ['div', { ...HTMLAttributes, 'data-conditional-block': '' }, 0];
  }
});
```

#### 2.2 循环渲染语法

**需求**：支持遍历数组变量。

```
{{#each products}}
  - {{this.name}}: {{this.price}}
{{/each}}
```

**实现思路**：

1. 创建 `LoopBlock` Node Extension
2. 解析 `{{#each}}` `{{/each}}` 语法
3. 在渲染时重复内容块

#### 2.3 富文本变量

**需求**：变量值支持富文本格式。

**实现思路**：

1. 变量值存储为 HTML/Markdown
2. 渲染时将变量值插入为 HTML 内容
3. 变量编辑面板集成富文本编辑器

---

### 3. 协同编辑

#### 3.1 实时协作

**技术方案**：

- **Yjs + y-prosemirror**：分布式 CRDT 算法
- **WebSocket**：实时通信
- **Hocuspocus**：Yjs 后端服务

```typescript
import { ySyncPlugin, yCursorPlugin, yUndoPlugin } from 'y-prosemirror';
import * as Y from 'yjs';
import { WebsocketProvider } from 'y-websocket';

const ydoc = new Y.Doc();
const provider = new WebsocketProvider('ws://localhost:1234', 'prompt-editor', ydoc);

const editor = useEditor({
  extensions: [
    // ... 其他扩展
    ySyncPlugin(ydoc.getXmlFragment('prosemirror')),
    yCursorPlugin(provider.awareness),
    yUndoPlugin()
  ]
});
```

#### 3.2 版本历史

**功能**：记录编辑历史，支持回溯。

```typescript
interface EditorVersion {
  id: string;
  timestamp: number;
  content: string;
  variables: Record<string, string>;
  author: { id: string; name: string };
  comment?: string;
}

// 自动保存版本
let autoSaveTimer: any;
watch(modelContent, () => {
  clearTimeout(autoSaveTimer);
  autoSaveTimer = setTimeout(() => {
    saveVersion({
      content: modelContent.value,
      variables: variables.value
    });
  }, 5000); // 5秒后自动保存
});
```

---

### 4. AI 能力集成

#### 4.1 智能变量提取

**功能**：AI 分析 Prompt 内容，自动识别应该参数化的部分。

```typescript
async function extractVariables(content: string) {
  const response = await aiService.analyze({
    prompt: `分析以下 Prompt，提取应该参数化的内容：\n${content}`,
    schema: {
      variables: [
        { key: 'string', description: 'string', suggestedType: 'string' }
      ]
    }
  });
  return response.variables;
}
```

#### 4.2 Prompt 优化建议

**功能**：AI 分析 Prompt 质量并给出优化建议。

```typescript
interface PromptAnalysis {
  score: number; // 0-100
  issues: Array<{
    type: 'clarity' | 'structure' | 'specificity';
    severity: 'error' | 'warning' | 'info';
    message: string;
    suggestion: string;
    position?: { from: number; to: number };
  }>;
}

// 实时分析
const debouncedAnalyze = debounce(async (content: string) => {
  const analysis = await aiService.analyzePrompt(content);
  showAnalysisPanel(analysis);
}, 1000);
```

#### 4.3 变量值智能生成

**当前实现**：通过 `@generate-variables-click` 事件触发。

**增强方向**：

1. **上下文感知**：根据 Prompt 内容生成更准确的变量值
2. **批量生成**：一次生成多组测试数据
3. **历史学习**：基于用户历史输入学习偏好

```typescript
async function generateVariableValues(context: {
  promptContent: string;
  variableKeys: string[];
  userHistory?: Array<Record<string, string>>;
}) {
  return await aiService.generateVariables({
    prompt: context.promptContent,
    variables: context.variableKeys,
    examples: context.userHistory?.slice(-5) // 最近5条历史
  });
}
```

---

### 5. 性能优化

#### 5.1 虚拟滚动

**场景**：变量数量超过 100 个时的性能优化。

```vue
<template>
  <VirtualList
    :items="Object.keys(variables)"
    :item-height="80"
    :buffer="5"
  >
    <template #default="{ item: key }">
      <VariableItem :variable-key="key" />
    </template>
  </VirtualList>
</template>
```

#### 5.2 延迟加载装饰器

**优化**：只为可见区域的变量渲染编辑按钮。

```typescript
addProseMirrorPlugins() {
  return [
    new Plugin({
      props: {
        decorations: state => {
          const { from, to } = getVisibleRange(state); // 获取可见区域
          const editBtns: Decoration[] = [];
          state.doc.nodesBetween(from, to, (node, pos) => {
            // 只处理可见区域内的节点
            if (hasVariableMark(node)) {
              editBtns.push(createEditButton(node, pos));
            }
          });
          return DecorationSet.create(state.doc, editBtns);
        }
      }
    })
  ];
}
```

#### 5.3 防抖与节流

```typescript
// 编辑器内容变化防抖
const debouncedEmit = debounce((data: ChangeEventData) => {
  emits('change', data);
}, 300);

watch(modelContent, () => {
  debouncedEmit({
    contentWithVar: '',
    contentRealVar: '',
    variables: transformVariablesObjectToArray(variables.value)
  });
});
```

---

### 6. 测试与调试

#### 6.1 单元测试

```typescript
// VariableMark.spec.ts
import { describe, it, expect } from 'vitest';
import { createEditor } from '@tiptap/core';
import { VariableMark } from './VariableMark';

describe('VariableMark', () => {
  it('should recognize {{variable}} syntax', () => {
    const editor = createEditor({
      extensions: [VariableMark],
      content: 'Hello {{userName}}!'
    });
    const marks = editor.state.doc.firstChild?.marks;
    expect(marks?.some(m => m.type.name === 'variable')).toBe(true);
  });

  it('should delete entire mark on Backspace', () => {
    const editor = createEditor({
      extensions: [VariableMark],
      content: 'Hello {{userName}}!'
    });
    editor.commands.setTextSelection(10); // 光标在变量内
    editor.commands.deleteSelection();
    expect(editor.getText()).toBe('Hello !');
  });
});
```

#### 6.2 调试工具

```typescript
// 添加开发者工具
if (process.env.NODE_ENV === 'development') {
  window.__PROMPT_EDITOR_DEBUG__ = {
    getEditor: () => editor.value,
    getVariables: () => variables.value,
    getContent: () => editor.value?.getJSON(),
    logMarks: () => {
      editor.value?.state.doc.descendants((node, pos) => {
        console.log(`[${pos}]`, node.marks);
      });
    }
  };
}
```

---

### 7. 无障碍支持 (A11y)

```vue
<!-- 变量标记的无障碍属性 -->
<span
  class="promptEditor-variable-mark"
  role="button"
  tabindex="0"
  :aria-label="`变量 ${key}，当前值：${value || '未设置'}`"
  @keydown.enter="handleEdit(key)"
>
  {{key}}
</span>

<!-- 编辑按钮的无障碍属性 -->
<button
  class="promptEditor-variable-edit-btn"
  :aria-label="`编辑变量 ${key}`"
  @click="onEditVariable(key)"
>
  <span class="sr-only">编辑</span>
  <EditIcon />
</button>
```

---

## 🛠️ 开发建议

### 扩展开发流程

1. **需求分析**：明确功能目标和用户场景
2. **设计 API**：定义 Props、Events、Methods
3. **Extension 开发**：如需新语法，创建 Tiptap Extension
4. **组件开发**：UI 组件开发
5. **状态管理**：扩展 Store 或创建新 Hook
6. **测试**：编写单元测试和集成测试
7. **文档**：更新 README 和 API 文档

### 最佳实践

1. **保持 Extension 独立**：每个 Extension 只负责一个功能
2. **使用 Command 模式**：所有编辑器操作通过 Command 执行
3. **避免直接操作 DOM**：使用 Decoration 而非手动插入元素
4. **性能优先**：大数据量场景优先考虑虚拟化
5. **类型安全**：充分利用 TypeScript 类型系统

### 数据格式约定

**编辑器内容格式**：
- 传递给编辑器的内容为纯文本 (text)
- 编辑器传出的内容也是纯文本 (text)
- 编辑器内部自动将纯文本处理渲染成 HTML 到页面

**Markdown 支持限制**：
- 使用 Tiptap 官方插件 `Highlight` + `Typography`
- 不会解析整段纯 Markdown 文本
- 只提供局部的输入规则和按键快捷方式
- 目前仅支持行首输入控制（例如：`aslkdnas**1**` 中的粗体不生效）

---

## 📝 常见问题

**Q: 如何支持多实例隔离？**

A: 使用 `usePromptEditorStore(storeKey)` 传入不同的 key：

```typescript
const { variables } = usePromptEditorStore('editor-1');
```

**Q: 如何自定义变量样式？**

A: 覆盖 CSS 类：

```scss
.promptEditor-variable-mark {
  background-color: #your-color !important;
}
```

**Q: 如何禁用某些功能？**

A: 通过 Props 控制：

```vue
<PromptEditor
  :need-prompt-parameter-editor="false"  // 禁用变量编辑面板
  :need-tool-popover="false"             // 禁用工具浮层
/>
```

**Q: 如何获取原始编辑器内容（HTML）？**

A:

```typescript
const htmlContent = editorRef.value?.getEditor().getHTML();
const jsonContent = editorRef.value?.getEditor().getJSON();
```

