<template>
  <div
    contenteditable="true"
    class="container"
    @compositionstart="handleCompositionStart"
    @compositionupdate="handleCompositionUpdate"
    @compositionend="handleCompositionEnd"
    @beforeinput="handleBeforeInput"
    @input="handleInput"
  ></div>
</template>

<script setup lang="ts">
const handleCompositionStart = (event: CompositionEvent) => {
  // Placeholder for future logic during composition start
  console.log("开始拼音", event);
};
const handleCompositionUpdate = (event: CompositionEvent) => {
  // Placeholder for future logic during composition update
  console.log("拼音中", event);
};
const handleCompositionEnd = (event: CompositionEvent) => {
  // Placeholder for future logic during composition end
  console.log("end", event);
};
const handleBeforeInput = (event: InputEvent) => {
  // Placeholder for future logic before input
  console.log("beforeinput", event);
};
const handleInput = (event: InputEvent) => {
  // Placeholder for future logic during input
  console.log("input", event);
};
</script>

<style lang="scss" scoped>
.container {
  width: 100%;
  height: 100vh;
  border: 1px solid #ccc;
  padding: 16px;
  box-sizing: border-box;
  font-family: Arial, sans-serif;
  font-size: 16px;
  line-height: 1.5;
  outline: none;

  &:focus {
    border-color: #66afe9;
    box-shadow: 0 0 8px rgba(102, 175, 233, 0.6);
  }
}
</style>
