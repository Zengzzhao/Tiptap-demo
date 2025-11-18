<template>
  <div class="about">
    <h1>About</h1>
    <div class="container"></div>
  </div>
</template>

<script setup lang="ts">
import { onBeforeMount, onMounted } from "vue";
let container: Element | null = null;
onMounted(() => {
  container = document.querySelector(".container");
  container?.addEventListener("click", () => {
    console.log("container clicked");
  });
});
onBeforeMount(() => {
  if (container) {
    container.removeEventListener("click", () => {
      console.log("container clicked");
    });
  }
});
</script>

<style lang="scss" scoped>
.container {
  width: 400px;
  height: 400px;
  padding: 100px;
  background-color: lightgreen;
}
</style>
