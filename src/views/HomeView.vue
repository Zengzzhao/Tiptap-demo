<script setup lang="ts">
import Tiptap from "@/components/myTiptapEditor.vue";
import { ref } from "vue";

const content = ref(`
        <p>This isn’t bold.</p>
        <p><strong>This is bold.</strong></p>
        <p><b>And this.</b></p>
        <p style="font-weight: bold">This as well.</p>
        <p style="font-weight: bolder">Oh, and this!</p>
        <p style="font-weight: 500">Cool, isn’t it!?</p>
        <p style="font-weight: 999">Up to font weight 999!!!</p>
`);
</script>

<template>
  <main>
    <h1>Home</h1>
    <Tiptap v-model:modelContent="content" />
    <code>{{ content }}</code>
  </main>
</template>
