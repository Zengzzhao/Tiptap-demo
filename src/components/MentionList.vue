<template>
  <div class="dropdown-menu">
    <template v-if="items.length">
      <button
        :class="{ 'is-selected': index === selectedIndex }"
        v-for="(item, index) in items"
        :key="index"
        @click="selectItem(index)"
      >
        {{ item }}
      </button>
    </template>
    <div class="item" v-else>No result</div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from "vue";
interface Props {
  items: Array<any>;
  command: Function;
}
const props = defineProps<Props>();
const selectedIndex = ref(0);
watch(
  () => props.items,
  () => {
    selectedIndex.value = 0;
  },
);
const upHandler = () => {
  selectedIndex.value =
    (selectedIndex.value + props.items.length - 1) % props.items.length;
};
const downHandler = () => {
  selectedIndex.value = (selectedIndex.value + 1) % props.items.length;
};
const selectItem = (index: number) => {
  const item = props.items[index];
  if (item) {
    // 选中某项时，执行传入的command回调
    // 此处suggestion中没有自定义，直接使用Mention的默认回调：将@xxx替换为一个mention节点（源码实现为mention的suggestion配置会使用/utils/get-default-suggestion-attributes.ts，其中它的command回调中插入了mention）
    // 也可以在suggestion的command中自定义
    props.command({ id: item });
  }
};

const onKeyDown = ({ event }: { event: KeyboardEvent }) => {
  if (event.key === "ArrowUp") {
    upHandler();
    return true;
  }

  if (event.key === "ArrowDown") {
    downHandler();
    return true;
  }

  if (event.key === "Enter") {
    selectItem(selectedIndex.value);
    return true;
  }

  return false;
};
defineExpose({
  onKeyDown,
});
</script>

<style lang="scss">
/* Dropdown menu */
.dropdown-menu {
  background: #fff;
  border: 1px solid rgba(61, 37, 20, 0.05);
  border-radius: 0.7rem;
  box-shadow:
    0px 12px 33px 0px rgba(0, 0, 0, 0.06),
    0px 3.618px 9.949px 0px rgba(0, 0, 0, 0.04);
  display: flex;
  flex-direction: column;
  gap: 0.1rem;
  overflow: auto;
  padding: 0.4rem;
  position: relative;

  button {
    padding: 0.375rem 0.625rem;
    border: none;
    border-radius: 0.5rem;
    align-items: center;
    background-color: transparent;
    display: flex;
    gap: 0.25rem;
    text-align: left;
    width: 100%;

    &:hover,
    &:hover.is-selected {
      background-color: rgba(61, 37, 20, 0.12);
    }

    &.is-selected {
      background-color: rgba(61, 37, 20, 0.08);
    }
  }
}
</style>
