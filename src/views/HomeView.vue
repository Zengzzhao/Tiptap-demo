<script setup lang="ts">
import Tiptap from "@/components/myTiptapEditor.vue";
import { ref } from "vue";

const content = ref('');
</script>

<template>
  <main>
    <h1>Home</h1>
    <Tiptap v-model:modelContent="content" />
  </main>
</template>
