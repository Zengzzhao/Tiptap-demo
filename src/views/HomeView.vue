<script setup lang="ts">
import Tiptap from "@/components/myTiptapEditor.vue";
import { ref } from "vue";

// 12112\n# 标题1\nqweqweqwedqw\n{{content}}\n{{image::url}}\n{{audio::url}}\n{{video::url}}\n## 标题2\nadadfasdf\n\n"`);
const originContent=`# Hello World\n\nThis is **Markdown**!`
const convertNewlinesToBr = (text: string) => {
  return text.replace(/\n/g, '<br>');
};
const content = ref(originContent);
</script>

<template>
  <main>
    <h1>Home</h1>
    <Tiptap v-model:modelContent="content" />
    <code>{{ content }}</code>
  </main>
</template>
