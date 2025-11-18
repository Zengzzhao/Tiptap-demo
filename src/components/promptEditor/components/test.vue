<!-- 工具浮层 -->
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
import { ref, watch } from 'vue';
const props = defineProps<{
    items: string[];
    command: any;
}>();
const selectedIndex = ref(0);
watch(
    () => props.items,
    () => {
        selectedIndex.value = 0;
    },
);
function upHandler() {
    selectedIndex.value = (selectedIndex.value + props.items.length - 1) % props.items.length;
}
function downHandler() {
    selectedIndex.value = (selectedIndex.value + 1) % props.items.length;
}
function selectItem(index: number) {
    const item = props.items[index];
    if (item) {
        props.command({ id: item });
    }
}
function enterHandler() {
    selectItem(selectedIndex.value);
}
function onKeyDown({ event }: { event: KeyboardEvent }) {
    if (event.key === 'ArrowUp') {
        upHandler();
        return true;
    }
    if (event.key === 'ArrowDown') {
        downHandler();
        return true;
    }
    if (event.key === 'Enter') {
        enterHandler();
        return true;
    }
    return false;
}

// 暴露给外部调用
defineExpose({ onKeyDown });
</script>

<style lang="scss" scoped>
.dropdown-menu {
    z-index: 1000;
    background: white;
    border: 1px solid #ccc;
    border-radius: 0.7rem;
    box-shadow: gray;
    display: flex;
    flex-direction: column;
    gap: 0.1rem;
    overflow: auto;
    padding: 0.4rem;
    position: relative;

    button {
        align-items: center;
        background-color: transparent;
        display: flex;
        gap: 0.25rem;
        text-align: left;
        width: 100%;

        &:hover,
        &:hover.is-selected {
            background-color: #e0e0e0;
        }

        &.is-selected {
            background-color: #d0d0d0;
        }
    }
}
</style>
