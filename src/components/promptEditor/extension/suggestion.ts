// 给mention扩展提供的suggestion配置，用于实现{{的下拉工具列表
import { computePosition, flip, shift } from '@floating-ui/dom';
import { posToDOMRect, VueRenderer } from '@tiptap/vue-3';
import ToolList from '../components/ToolList.vue';

// 辅助函数
// 更新下拉工具列表的位置
const updatePosition = (editor: any, element: HTMLElement) => {
    const virtualElement = {
        getBoundingClientRect: () => posToDOMRect(editor.view, editor.state.selection.from, editor.state.selection.to),
    };
    computePosition(virtualElement, element, {
        placement: 'bottom-start',
        strategy: 'absolute',
        middleware: [shift(), flip()],
    }).then(({ x, y, strategy }) => {
        element.style.width = 'max-content';
        element.style.position = strategy;
        element.style.left = `${x}px`;
        element.style.top = `${y}px`;
    });
};

export default {
    char: '{{', // 触发字符
    items: () => {
        return [];
    },
    // 选择建议时执行的命令
    command: ({ editor, range, props }: { editor: any; range: any; props: any }) => {
        // 获取选中的工具项放入最终文本中，同时将光标定位到{{工具}}文本后面
        const label = props?.id ?? '';
        const content = `{{${label}`; // 选中的 {{工具项 的文本
        editor
            .chain()
            .focus()
            .insertContentAt(range, content) // 用最终文本替换触发区间
            .setTextSelection({ from: range.from, to: range.from + content.length + 2 }) // 选中整个 {{工具}} 文本（由于有自动补全}}，所以这里+2)
            .setToolMark() // 设置工具标记
            // .insertContentAt(range.from + content.length + 2, ' ') // 在}}后插入一个空格
            .setTextSelection(range.from + content.length + 2) // 将光标定位到 "}}" 后(由于有自动补全}}，所以这里+2)
            .run();
    },

    // 渲染函数
    render: () => {
        let component: any;

        return {
            onStart: (props: any) => {
                component = new VueRenderer(ToolList, {
                    props,
                    editor: props.editor,
                }); // 创建Vue组件实例，将suggestion的所有props（items、command、query等）传入组件
                if (!props.clientRect) {
                    return;
                }
                component.element.style.position = 'absolute';
                document.body.appendChild(component.element);
                updatePosition(props.editor, component.element);
            },

            onUpdate(props: any) {
                component.updateProps(props); // 将最新的props更新到组件
                if (!props.clientRect) {
                    return;
                }
                updatePosition(props.editor, component.element);
            },

            onKeyDown(props: any) {
                // 按下Escape键，销毁组件（如何有需求将下面注释释放即可）
                // if (props.event.key === 'Escape') {
                //     component.destroy();
                //     return true;
                // }
                return component.ref?.onKeyDown(props);
            },

            onExit() {
                component.element.remove();
                component.destroy();
            },
        };
    },
};
