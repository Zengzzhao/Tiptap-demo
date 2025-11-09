// 告诉编译器使用@tipptap/core提供的jsx/h工程函数，这样使得renderHtml函数可以使用jsx语法，例如直接写<strong/>会被正确处理
/** @jsxImportSource @tiptap/core */
import {
  Mark,
  markInputRule,
  markPasteRule,
  mergeAttributes,
} from "@tiptap/core";

// 定义该扩展的配置选项，此处只有HTMLAttributes，用于设置<strong>上要带的属性
export interface BoldOptions {
  /**
   * HTML attributes to add to the bold element.添加到粗体元素的HTML属性。
   * @default {}
   * @example { class: 'foo' }
   */
  HTMLAttributes: Record<string, any>;
}

// ts模块补充，把editor.commands.bold.setBold/toggleBold/unsetBold方法的类型添加到tiptap的Commands接口中
declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    bold: {
      /**
       * Set a bold mark  设置粗体标记
       */
      setBold: () => ReturnType;
      /**
       * Toggle a bold mark 切换粗体标记
       */
      toggleBold: () => ReturnType;
      /**
       * Unset a bold mark  取消粗体标记
       */
      unsetBold: () => ReturnType;
    };
  }
}

// 匹配输入与粘贴对应语法的正则表达式
/**
 * Matches bold text via `**` as input.
 * 输入时匹配**text**粗体文本。
 */
export const starInputRegex =
  /(?:^|\s)(\*\*(?!\s+\*\*)((?:[^*]+))\*\*(?!\s+\*\*))$/;

/**
 * Matches bold text via `**` while pasting.
 * 粘贴时匹配**text**粗体文本。
 */
export const starPasteRegex =
  /(?:^|\s)(\*\*(?!\s+\*\*)((?:[^*]+))\*\*(?!\s+\*\*))/g;

/**
 * Matches bold text via `__` as input.
 * 输入时匹配__text__粗体文本。
 */
export const underscoreInputRegex =
  /(?:^|\s)(__(?!\s+__)((?:[^_]+))__(?!\s+__))$/;

/**
 * Matches bold text via `__` while pasting.
 * 粘贴时匹配__text__粗体文本。
 */
export const underscorePasteRegex =
  /(?:^|\s)(__(?!\s+__)((?:[^_]+))__(?!\s+__))/g;

// 创建mark标记的核心对象
/**
 * This extension allows you to mark text as bold.
 * @see https://tiptap.dev/api/marks/bold
 */
export const Bold = Mark.create<BoldOptions>({
  name: "bold", // 标记在schema中的名称，用于this.type/name/commands等标识

  // 提供默认选项，当创建扩展时可以传入自定义选项覆盖这些默认值（例如Bold.configure({HTMLAttributes:{class:'my-bold'}})
  // 添加的选项可以在parseHTML、renderHTML方法中使用，通过this.options.XXX访问
  addOptions() {
    return {
      HTMLAttributes: {},
    };
  },

  // 从HTML->prosemirror schema的转换规则,解析html时识别何为bold标记
  // 可以是一个对象数组，每个对象描述一种解析规则
  parseHTML() {
    return [
      // 解析<strong>标签为bold标记
      {
        tag: "strong",
      },
      // 解析<b>标签且其style.fontWeight不是normal则为bold标记
      {
        tag: "b",
        getAttrs: (node) =>
          (node as HTMLElement).style.fontWeight !== "normal" && null,
      },
      {
        style: "font-weight=400",
        clearMark: (mark) => mark.type.name === this.name,
      },
      {
        style: "font-weight",
        getAttrs: (value) =>
          /^(bold(er)?|[5-9]\d{2,})$/.test(value as string) && null,
      },
    ];
  },

  // 从prosemirror schema->HTML的转换规则,将bold标记渲染为HTML
  // 接受HTMLAttributes参数，表示该标记上要添加的属性
  // 返回是一个数组，第一个值是HTML标签的名称。第二个值是一个对象或一个数组，若是对象它被解释为一组属性。第三个值是一个数字，用于指示应该插入内容的位置。
  renderHTML({ HTMLAttributes }) {
    return (
      <strong {...mergeAttributes(this.options.HTMLAttributes, HTMLAttributes)}>
        <slot />
      </strong>
    );
  },

  // 在编辑器中添加可用的commands方法
  addCommands() {
    return {
      setBold:
        () =>
        ({ commands }) => {
          return commands.setMark(this.name);
        },
      toggleBold:
        () =>
        ({ commands }) => {
          return commands.toggleMark(this.name);
        },
      unsetBold:
        () =>
        ({ commands }) => {
          return commands.unsetMark(this.name);
        },
    };
  },

  // 添加键盘快捷键支持
  addKeyboardShortcuts() {
    return {
      "Mod-b": () => this.editor.commands.toggleBold(),
      "Mod-B": () => this.editor.commands.toggleBold(),
    };
  },

  // 添加输入规则支持（用户输入时当检测到匹配模式时，执行相应的转换，如添加标记、插入节点、运行命令等）
  // 当用户输入满足正则表达式的内容时，自动将其转换为bold标记
  addInputRules() {
    return [
      markInputRule({
        find: starInputRegex, // 匹配输入规则的正则表达式
        type: this.type, // 要应用/添加的mark类型
        // getAttributes从正则表达式匹配中提取属性并传递给节点/标记
      }),
      markInputRule({
        find: underscoreInputRegex,
        type: this.type,
      }),
    ];
  },

  // 添加粘贴规则支持
  // 当用户粘贴满足正则表达式的内容时，自动将其转换为bold标记
  addPasteRules() {
    return [
      markPasteRule({
        find: starPasteRegex,
        type: this.type,
      }),
      markPasteRule({
        find: underscorePasteRegex,
        type: this.type,
      }),
    ];
  },
});

// 生命周期
// 编辑器初始化阶段
// 通过Bold.create()创建扩展，tiptap加载该扩展并创建mark
// 执行addOptions将对应的配置添加到编辑器实例中
// 注册addCommands命令
// 注册addKeyboardShortcuts快捷键，tiptap监听键盘事件执行相应函数
// 注册addInputRules/addPasteRules等方法，添加输入和粘贴规则

// 编辑器运行阶段
// 用户输入任意字符时，tiptap会检测是否匹配输入规则正则表达式，若匹配则执行markInputRule(),添加bold标记
// 用户粘贴任意内容时，tiptap会检测是否匹配粘贴规则正则表达式，若匹配则执行markPasteRule(),添加bold标记
// 用户按下快捷键时，tiptap会执行对应的命令函数，例如执行toggleBold切换bold标记

// 编辑器渲染HTML
// 文档内容变化后，tiptap调用renderHTML，把bold标记渲染为<strong>标签

// 从html导入时触发parseHTML
// tiptap解析html内容时，遇到<strong>或符合规则的<b>标签时，调用parseHTML方法，把它们转换为bold标记
