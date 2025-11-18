<template>
  <div class="btn-container">
    <button
      @click="editor?.chain().focus().toggleBold().run()"
      :class="{ 'is-active': editor?.isActive('bold') }"
      :disabled="!editor?.can().chain().focus().toggleBold().run()"
    >
      Bold
    </button>
    <button
      @click="editor?.chain().focus().toggleItalic().run()"
      :class="{ 'is-active': editor?.isActive('italic') }"
      :disabled="!editor?.can().chain().focus().toggleItalic().run()"
    >
      Italic
    </button>
    <button @click="editor?.chain().focus().setTextSelection(6).run()">
      moveSelection
    </button>
  </div>
  <EditorContent :editor="editor"></EditorContent>
</template>

<script setup lang="ts">
import { useEditor, EditorContent } from "@tiptap/vue-3";
import StarterKit from "@tiptap/starter-kit";
import { Markdown } from "@tiptap/markdown";
import { onBeforeUnmount, watch } from "vue";

const props = defineProps<{
  modelContent: string;
}>();
const emits = defineEmits<{
  (e: "update:modelContent", value: string): void;
}>();
// 编辑器实例
const editor = useEditor({
  content: props.modelContent,
  extensions: [StarterKit, Markdown],
  contentType: "markdown",
  onUpdate: ({ editor }) => {
    // 编辑器内容变化，往父组件同步
    emits("update:modelContent", editor.getHTML());
    // console.log(editor.getHTML());
    // console.log(editor.getJSON());
    // console.log(editor.getText());
    fetch("http://localhost:3000/saveContent", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ content: editor.getText() }),
    });
  },
});
// 外部v-model更新内容，同步到编辑器
watch(
  () => props.modelContent,
  (newContent) => {
    // 如果内容不一样，才更新，避免重复写入
    if (editor.value?.getHTML() !== newContent) {
      editor.value?.commands.setContent(newContent);
    }
  }
);

// 卸载前销毁编辑器实例
onBeforeUnmount(() => {
  editor.value?.destroy();
});
</script>

<style lang="scss" scoped>
// 按钮样式
.btn-container {
  margin-bottom: 10px;
  button {
    margin-right: 10px;
    border-radius: 5px;
    border: none;
    padding: 5px;
    &.is-active {
      background-color: rgb(87, 2, 201);
      color: white;
    }
  }
}
// 编辑器样式
:global(.tiptap) {
  padding: 20px;
  border: 2px solid #ccc;
  outline: none;
  .my-bold {
    color: rebeccapurple;
  }
}
</style>
