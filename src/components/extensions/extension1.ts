import { Extension } from "@tiptap/vue-3";

export const Extension1 = Extension.create({
  name: "extension1",
  // 钩子函数
  onCreate() {
    // 编辑器已准备就绪.
  },
  onUpdate() {
    // 内容发生变化
  },
  onSelectionUpdate({ editor }) {
    // 选中的内容发生改变
  },
  onTransaction({ transaction }) {
    // 编辑器状态改变
  },
  onFocus({ event }) {
    // 编辑器被聚焦
  },
  onBlur({ event }) {
    // 编辑器失焦
  },
  onDestroy() {
    // 编辑器销毁
  },
});
