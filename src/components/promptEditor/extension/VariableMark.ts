// {{变量}}标记扩展
import { Mark, getMarkRange } from '@tiptap/core';
import { Plugin } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import { editIconSVG } from '../common/constant';
import { usePromptEditorStore } from '../hooks/usePromptEditorStore';
import { watch } from 'vue';

const { variables } = usePromptEditorStore();

declare module '@tiptap/core' {
    interface Commands<ReturnType> {
        variable: {
            // 将当前选区设置为变量标记
            setVariableMark: () => ReturnType;
            // 切换当前选区的变量标记
            toggleVariableMark: () => ReturnType;
            // 取消当前选区的变量标记
            unsetVariableMark: () => ReturnType;
            // 规范化文档中的变量标记
            normalizeVariables: () => ReturnType;
        };
    }
}

// 辅助正则：判断字符串中是否有合法的变量语法
const VALID_VAR_REGEX = /{{[^{}\s]+}}/;
// 辅助函数：查找文本中所有内层 {{变量名}} 的起止位置与变量名key
function findInnerVariableRanges(text: string): { start: number; end: number } | null {
    let ranges: { start: number; end: number } | null = null;
    const match = text.match(VALID_VAR_REGEX);
    if (match) {
        const matchText = match[0]; // 整个匹配到的 {{变量名}}
        const startIndex = match.index!; // 匹配到的{{变量名}}在整个text文本的起始位置
        const endIndex = startIndex + matchText.length; // 匹配到的{{变量名}}在整个text文本的结束位置
        ranges = { start: startIndex, end: endIndex };
    }
    return ranges;
}
// 辅助函数：获取编辑器内容中所有变量标记{{变量}}中的变量名
function getAllVariableKeysFromEditorContent(doc: any, markName: string): string[] {
    const variableKeysSet = new Set<string>();
    doc.descendants((node: any) => {
        if (!node.isText) return; // 只处理纯文本节点，跳过结构节点
        // 该 text 节点是否被 variable mark 覆盖
        const hasVariableMark = node.marks.some((mark: any) => mark.type.name === markName);
        if (!hasVariableMark) return; // 没有变量标记，跳过
        const text = node.text || '';
        const key = text.replace(/[{}]/g, '').trim(); // 提取变量名（去掉{{}}和空白）
        if (key) variableKeysSet.add(key);
    });
    return Array.from(variableKeysSet);
}

// 用于把 {{变量名}} 转成一个可编辑的蓝色高亮标记（Mark）
export const VariableMark = Mark.create({
    name: 'variable',
    inclusive: false,
    // 供使用该插件的编辑器配置的配置项
    addOptions() {
        return {
            onEditVariable: () => {}, // 点击编辑按钮编辑变量的回调函数
            showEditButtons: true, // 是否显示变量编辑的笔的按钮
        };
    },
    parseHTML() {
        return [{ tag: 'span[promptEditor-variable-mark]' }];
    },
    // 将schema解析为HTML时，将变量标记渲染为promptEditor-variable-mark的类class的span
    renderHTML() {
        return ['span', { class: 'promptEditor-variable-mark' }, 0];
    },
    // 注册快捷命令
    addCommands() {
        return {
            setVariableMark:
                () =>
                ({ commands }) => {
                    return commands.setMark(this.name);
                },
            toggleVariableMark:
                () =>
                ({ commands }) => {
                    return commands.toggleMark(this.name);
                },
            normalizeVariables:
                () =>
                ({ state, dispatch }) => {
                    let changed = false; // 标记是否有变更
                    const tr = state.tr;
                    // 遍历所有节点
                    state.doc.descendants((node, pos) => {
                        if (!node.isText) return; // 只处理纯文本节点，跳过结构节点
                        const text = node.text!;
                        const ranges = findInnerVariableRanges(text); // 得到本节点内所有 {{...}} 的相对起止位置 { start, end }（相对于该文本节点的起点，不是整个文档）。
                        // 先移除该 text 节点范围内所有 variable mark，避免历史残留和合并
                        tr.removeMark(pos, pos + text.length, this.type);
                        if (!ranges) {
                            // 本节点内没有合法的变量标记，如果当前节点有变量标记的话，取消该节点的变量标记
                            tr.removeMark(pos, pos + text.length, this.type);
                            changed = true;
                            return;
                        }
                        // 本节点内有合法的变量标记，选中该范围并设置变量标记
                        const { start, end } = ranges;
                        const from = pos + start; // 将节点内部的相对 start 转成文档绝对位置
                        const to = pos + end; // 将节点内部的相对 end 转成文档绝对位置
                        tr.addMark(from, to, this.type.create());
                        changed = true;
                    });
                    if (changed && dispatch) {
                        dispatch(tr);
                    }
                    return true;
                },
        };
    },
    // 组件更新时自动规范化变量标记
    onUpdate({ editor }) {
        // 自动规范化变量标记
        editor.chain().normalizeVariables().run();

        // sync 变量与变量值到 storeHook
        const variableKeysInEditor = getAllVariableKeysFromEditorContent(editor.state.doc, this.name);
        // 删除 storeHook 中已经不存在于编辑器内的变量
        for (const key in variables.value) {
            if (!variableKeysInEditor.includes(key)) {
                delete variables.value[key];
            }
        }
        // 添加编辑器中新出现的变量到 storeHook，初始值设为空字符串
        for (const key of variableKeysInEditor) {
            if (!(key in variables.value)) {
                variables.value[key] = '';
            }
        }
    },
    // 注册键盘快捷键
    addKeyboardShortcuts() {
        return {
            // 拦截Backspace键，删除整个变量标记
            Backspace: ({ editor }) => {
                const $from = editor.state.selection.$from;
                const range = getMarkRange($from, this.type);
                if (!range) return false; // 光标不在变量标记内，放行Backspace
                if (editor.state.selection.from === range.from) return false; // 如果光标处于mark的首部则放行:解决光标位于mark首部时要删除mark前面一个字符却删除了整个mark的问题
                editor.chain().focus().setTextSelection(range).deleteSelection().run(); // 光标选中当前变量标记并删除
                return true;
            },
            // 捕获键入的{，实现输入{时自动补全}
            '{': ({ editor }) => {
                const { from } = editor.state.selection;
                // 插入一对{},并将光标置于中间
                editor
                    .chain()
                    .insertContent('{}')
                    .setTextSelection(from + 1)
                    .run();
                return true; // 返回true阻止默认的{字符再次输入}
            },
        };
    },
    // 为每个{{变量}}标记后面添加一个编辑按钮的Decoration，同时监听 storeHook 中变量值的变化，动态更新编辑按钮前显示的变量值
    addProseMirrorPlugins() {
        return [
            this.options.showEditButtons
                ? new Plugin({
                      props: {
                          // 每次内容更新时，重新计算装饰
                          decorations: state => {
                              const editBtns: Decoration[] = [];
                              // 遍历所有节点
                              state.doc.descendants((node, pos) => {
                                  if (!node.isText) return; // 只处理纯文本节点，跳过结构节点
                                  // 该 text 节点是否被 variable mark 覆盖
                                  const hasVariableMark = node.marks.some(mark => mark.type.name === this.name);
                                  if (!hasVariableMark) return; // 没有变量标记，跳过
                                  const text = node.text || '';
                                  const key = text.replace(/[{}]/g, '').trim(); // 提取变量名（去掉{{}}和空白）
                                  if (!key) return;
                                  const from = pos; // 变量标记起点位置
                                  const to = pos + text.length; // 变量标记的结束位置
                                  const val = (variables.value[key] || '').trim(); // 获取当前变量的值
                                  const isFilled = !!val; // 判断变量值是否已填写
                                  // 创建一个装饰（Decoration）作为编辑按钮
                                  const editBtn = Decoration.widget(
                                      to,
                                      () => {
                                          // 创建编辑按钮 DOM 元素并设置其样式及内部内容
                                          const button = document.createElement('button');
                                          button.className = 'promptEditor-variable-edit-btn';
                                          if (isFilled) {
                                              button.classList.add('promptEditor-variable-edit-btn-filled'); // 已填写变量值的样式
                                          }
                                          button.dataset.variableKey = key; //当前变量
                                          button.innerHTML = `
                                        <span class="promptEditor-variable-edit-value">${val}</span>
                                        ${editIconSVG}
                                    `;
                                          // 点击编辑按钮时，触发回调函数
                                          button.addEventListener('click', () => {
                                              if (typeof this.options.onEditVariable === 'function') {
                                                  this.options.onEditVariable(key);
                                              }
                                          });
                                          return button;
                                      },
                                      { side: 1 }, // side:1 确保按钮在变量标记后面显示
                                  );
                                  editBtns.push(editBtn);
                                  // 如果变量值已填写，给变量标记本身也添加一个装饰以改变其样式为已填写样式
                                  if (isFilled) {
                                      editBtns.push(
                                          Decoration.inline(
                                              from,
                                              to,
                                              { class: 'promptEditor-variable-mark-filled' },
                                              { inclusiveLeft: false, inclusiveRight: false }, // 避免选区粘连
                                          ),
                                      );
                                  }
                              });
                              // 将装饰添加到装饰集合中
                              return DecorationSet.create(state.doc, editBtns);
                          },
                      },
                      // 监听 storeHook 中变量值的变化，触发 decorations 重新计算
                      view: view => {
                          const stop = watch(
                              variables,
                              () => {
                                  // 派发一个不改文档的事务，触发 decorations 重新计算
                                  const tr = view.state.tr.setMeta('variable-values-updated', true);
                                  view.dispatch(tr);
                              },
                              { deep: true, flush: 'post' },
                          );

                          return {
                              destroy() {
                                  stop();
                              },
                          };
                      },
                  })
                : new Plugin({}),
        ];
    },
});
