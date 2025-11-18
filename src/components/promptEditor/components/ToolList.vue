<template>
    <div class="app-variable-popover">
        <!-- 左侧筛选按钮 -->
        <div class="filter-sidebar">
            <div
                v-for="filter in filterOptions"
                :key="filter.key"
                class="filter-item"
                :class="{ active: activeFilter === filter.key }"
                @click="handleFilterChange(filter.key)"
            >
                <el-icon v-if="filter.icon" :config="filter.icon" class="filter-icon" />
                <span class="filter-text">{{ filter.label }}</span>
            </div>
        </div>

        <!-- 右侧内容区域 -->
        <div class="content-area" v-if="hasAnyData">
            <!-- 知识库内容 -->
            <div v-if="shouldShowKnowledgeBase">
                <div class="content-title">知识库</div>
                <div class="content-content-empty" v-if="filteredKnowledgeBase.length === 0">暂无配置</div>
                <div v-else>
                    <div v-for="item in filteredKnowledgeBase" :key="item.knowledgeBaseId">
                        <div
                            class="kb-item-header"
                            :class="{ 'is-selected': isItemSelected('knowledge-base', item) }"
                            @click="selectCurrentItem"
                        >
                            <img
                                class="kb-icon"
                                src="https://h1.static.yximgs.com/kcdn/cdn-kcdn112542/images/knowledge-icon.svg"
                                width="20"
                                height="20"
                            />
                            <div class="kb-title">
                                <TextOverflowTooltip :text="item.knowledgeBaseName" />
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- MCP内容 -->
            <div v-if="shouldShowMCP">
                <div class="content-title">MCP</div>
                <div v-if="isLoadingMcpTools" class="loading-container">
                    <div class="loading-skeleton" v-for="i in 3" :key="i">
                        <div class="skeleton-icon"></div>
                        <div class="skeleton-text"></div>
                    </div>
                </div>
                <div v-else-if="filteredMcpInfoList.length === 0" class="content-content-empty">暂无配置</div>
                <div v-else>
                    <div
                        class="kb-item-header"
                        :class="{ 'is-selected': isItemSelected('mcp', item) }"
                        v-for="item in filteredMcpInfoList"
                        :key="`${item.mcpId}-${item.toolId}`"
                        @click="selectCurrentItem"
                    >
                        <img class="kb-icon" :src="item.icon" width="20" height="20" />
                        <div class="kb-title">
                            <TextOverflowTooltip :text="`${item.mcpName}/${item.toolName}`" />
                        </div>
                    </div>
                </div>
            </div>

            <!-- 记忆变量内容 -->
            <div v-if="shouldShowMemoryVariables">
                <div class="content-title">记忆变量</div>
                <div class="content-content-empty" v-if="filteredMemoryVariables.length === 0">暂无配置</div>
                <div v-else>
                    <div
                        class="kb-item-header"
                        :class="{ 'is-selected': isItemSelected('memory-variable', item) }"
                        v-for="item in filteredMemoryVariables"
                        :key="item.key"
                        @click="selectCurrentItem"
                    >
                        <div class="kb-title">
                            <TextOverflowTooltip :text="item.key" />
                        </div>
                    </div>
                </div>
            </div>
        </div>
        <div class="empty-state" v-else>暂无配置</div>
    </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, nextTick } from 'vue';
import { IKnowledgeBaseConfig } from '@/modules/data-management/services/types';
import { ILongMemoryCustomVariable } from '@/modules/application/types';
import TextOverflowTooltip from '@/components/TextOverflowTooltip.vue';
import { useMCPToolsMeta } from '@/modules/application/useMCPToolsMeta';
import { ToolItemKey } from '../types';

// 定义筛选选项接口
interface FilterOption {
    key: string;
    label: string;
    icon?: any;
}

// Props 定义
const props = defineProps<{
    items: Array<{ [key in ToolItemKey]: any[] }>; // 每个元素为一类工具,元素的key为工具名,值为该工具对应的工具项数组
    command: any;
}>();
const knowledgeBase = computed(() => props.items[0][ToolItemKey.knowledgeBase] || []);
const mcpInfoList = computed(() => props.items[0][ToolItemKey.mcpInfoList] || []);
const memoryVariables = computed(() => props.items[0][ToolItemKey.memoryVariables] || []);
console.log(22222222, props);
// 筛选选项配置
const filterOptions: FilterOption[] = [
    { key: 'all', label: '全部' },
    { key: 'knowledge-base', label: '知识库' },
    { key: 'mcp', label: 'MCP' },
    { key: 'memory-variable', label: '记忆变量' },
];

// 当前激活的筛选器
const activeFilter = ref<string>('all');
// 当前选中的工具索引id
const selectedIndex = ref<number>(0);

// 展示用的 MCP 工具项（兼容 selectedTools 分组与逐工具形态）
type DisplayMcpTool = {
    mcpId: string;
    mcpName: string;
    icon: string;
    toolId: string;
    toolName: string;
};

const mcpToolItems = computed<DisplayMcpTool[]>(() => {
    const list: DisplayMcpTool[] = [];
    (mcpInfoList.value || []).forEach((item: any) => {
        if (item && item.toolId) {
            const metaName = getToolMeta(item.mcpId, item.toolId || '')?.name;
            list.push({
                mcpId: item.mcpId,
                mcpName: item.mcpName,
                icon: item.icon,
                toolId: item.toolId,
                toolName: item.toolName || metaName || item.toolId,
            });
        } else if (item && Array.isArray(item.selectedTools)) {
            item.selectedTools.forEach((id: string) => {
                if (!id) return;
                const metaName = getToolMeta(item.mcpId, id)?.name;
                list.push({
                    mcpId: item.mcpId,
                    mcpName: item.mcpName,
                    icon: item.icon,
                    toolId: id,
                    toolName: metaName || id,
                });
            });
        } else if (item && !item.toolId && !item.selectedTools) {
            const allTools = getAllToolsMetaByServerId(item.mcpId);
            if (allTools && allTools.size > 0) {
                allTools.forEach((meta, toolId) => {
                    list.push({
                        mcpId: item.mcpId,
                        mcpName: item.mcpName,
                        icon: item.icon,
                        toolId: toolId,
                        toolName: meta?.name || toolId,
                    });
                });
            }
        }
    });
    return list;
});

// 使用 MCP 工具元数据管理 Composable
const { loadBatchToolsMeta, getToolMeta, getAllToolsMetaByServerId, loadedMcpIdsCache } = useMCPToolsMeta();
const isLoadingMcpTools = ref(false);

// 监听传入的 mcpInfoList，按需加载工具名称映射
watch(
    () => mcpInfoList.value,
    async mcpList => {
        const ids = (mcpList || []).map((item: any) => item?.mcpId).filter(Boolean);

        // 检查是否有需要加载的新 MCP
        const needsLoading = ids.some(id => !loadedMcpIdsCache.has(id));
        if (needsLoading) {
            isLoadingMcpTools.value = true;
        }

        await loadBatchToolsMeta(ids);

        isLoadingMcpTools.value = false;
    },
    { immediate: true, deep: true },
);

// 是否显示知识库的工具
const shouldShowKnowledgeBase = computed(() => {
    return activeFilter.value === 'all' || activeFilter.value === 'knowledge-base';
});
// 是否显示MCP的工具
const shouldShowMCP = computed(() => {
    return activeFilter.value === 'all' || activeFilter.value === 'mcp';
});
// 是否显示记忆变量的工具
const shouldShowMemoryVariables = computed(() => {
    return activeFilter.value === 'all' || activeFilter.value === 'memory-variable';
});
// 当前选中的tab的工具列表是否有工具
const hasAnyData = computed(() => {
    if (activeFilter.value === 'all') {
        return knowledgeBase.value.length > 0 || mcpInfoList.value.length > 0 || memoryVariables.value.length > 0;
    } else if (activeFilter.value === 'knowledge-base') {
        return knowledgeBase.value.length > 0;
    } else if (activeFilter.value === 'mcp') {
        return mcpInfoList.value.length > 0;
    } else if (activeFilter.value === 'memory-variable') {
        return memoryVariables.value.length > 0;
    }
    return false;
});
// 处理筛选器变化
const handleFilterChange = (filterKey: string) => {
    activeFilter.value = filterKey;
    selectedIndex.value = 0; // 切换筛选器时重置选中索引
};
// 筛选后的MCP数据（以工具为粒度）
const filteredMcpInfoList = computed<DisplayMcpTool[]>(() => {
    if (activeFilter.value === 'all' || activeFilter.value === 'mcp') {
        return mcpToolItems.value;
    }
    return [];
});
// 筛选后的记忆变量数据
const filteredMemoryVariables = computed(() => {
    if (activeFilter.value === 'all' || activeFilter.value === 'memory-variable') {
        return memoryVariables.value;
    }
    return [];
});
// 筛选后的知识库数据
const filteredKnowledgeBase = computed(() => {
    if (activeFilter.value === 'all' || activeFilter.value === 'knowledge-base') {
        return knowledgeBase.value;
    }
    return [];
});
// 定义统一的列表项类型
type ListItem = {
    type: 'knowledge-base' | 'mcp' | 'memory-variable';
    data: IKnowledgeBaseConfig | DisplayMcpTool | ILongMemoryCustomVariable;
};
// 获取当前显示的所有项（按显示顺序）
const displayedItems = computed<ListItem[]>(() => {
    const items: ListItem[] = [];
    if (shouldShowKnowledgeBase.value) {
        filteredKnowledgeBase.value.forEach(kb => {
            items.push({ type: 'knowledge-base', data: kb });
        });
    }
    if (shouldShowMCP.value) {
        filteredMcpInfoList.value.forEach(mcp => {
            items.push({ type: 'mcp', data: mcp });
        });
    }
    if (shouldShowMemoryVariables.value) {
        filteredMemoryVariables.value.forEach(mem => {
            items.push({ type: 'memory-variable', data: mem });
        });
    }
    return items;
});

// 监听显示项变化，确保选中索引在有效范围内
watch(
    displayedItems,
    items => {
        if (items.length > 0 && selectedIndex.value >= items.length) {
            selectedIndex.value = items.length - 1;
        } else if (items.length > 0 && selectedIndex.value < 0) {
            selectedIndex.value = 0;
        }
    },
    { immediate: true },
);

// 监听选中索引变化，自动滚动到选中项
watch(selectedIndex, () => {
    // 使用 nextTick 确保 DOM 已更新
    nextTick(() => {
        const selectedEl = document.querySelector('.kb-item-header.is-selected');
        if (selectedEl) {
            selectedEl.scrollIntoView({
                behavior: 'smooth',
                block: 'nearest',
                inline: 'nearest',
            });
        }
    });
});

// 根据索引判断是否选中
const isItemSelected = (type: string, item: any): boolean => {
    const currentItem = displayedItems.value[selectedIndex.value];
    if (!currentItem || currentItem.type !== type) return false;
    if (type === 'knowledge-base') {
        return (
            (currentItem.data as IKnowledgeBaseConfig).knowledgeBaseId ===
            (item as IKnowledgeBaseConfig).knowledgeBaseId
        );
    } else if (type === 'mcp') {
        const current = currentItem.data as DisplayMcpTool;
        const target = item as DisplayMcpTool;
        return current.mcpId === target.mcpId && current.toolId === target.toolId;
    } else if (type === 'memory-variable') {
        return (currentItem.data as ILongMemoryCustomVariable).key === (item as ILongMemoryCustomVariable).key;
    }
    return false;
};

// 选中当前选中项
const selectCurrentItem = () => {
    const currentItem = displayedItems.value[selectedIndex.value];
    if (!currentItem) return;
    if (currentItem.type === 'knowledge-base') {
        props.command({ id: `知识库::${(currentItem.data as IKnowledgeBaseConfig).knowledgeBaseName}` });
    } else if (currentItem.type === 'mcp') {
        props.command({ id: `MCP::${(currentItem.data as DisplayMcpTool).toolName}` });
    } else if (currentItem.type === 'memory-variable') {
        props.command({ id: `记忆变量::${(currentItem.data as ILongMemoryCustomVariable).key}` });
    }
};

// 键盘事件处理
const onKeyDown = ({ event }: { event: KeyboardEvent }) => {
    const itemCount = displayedItems.value.length;
    if (itemCount === 0) return false;
    if (event.key === 'ArrowUp') {
        event.preventDefault();
        selectedIndex.value = (selectedIndex.value - 1 + itemCount) % itemCount;
        return true;
    }
    if (event.key === 'ArrowDown') {
        event.preventDefault();
        selectedIndex.value = (selectedIndex.value + 1) % itemCount;
        return true;
    }
    if (event.key === 'Enter') {
        event.preventDefault();
        selectCurrentItem();
        return true;
    }
    return false;
};
defineExpose({ onKeyDown });
</script>

<style lang="scss" scoped>
.app-variable-popover {
    z-index: 1000000;
    display: flex;
    width: 400px;
    max-height: 480px;
    border-radius: 4px;
    border: 1px solid rgba(235, 237, 240, 1);
    box-shadow:
        0px 8px 16px -8px #0c121f14,
        0px 1px 8px #0c121f14;
    overflow: hidden;
    padding: 0px 16px;
    background-color: #fff;
}

.filter-sidebar {
    padding-top: 12px;
    padding-bottom: 12px;
    padding-right: 16px;
    border-right: 1px solid rgba(235, 237, 240, 1);
}

.filter-item {
    width: 88px;
    display: flex;
    align-items: center;
    padding: 8px 16px;
    cursor: pointer;
    transition: all 0.2s ease;
    font-size: 14px;
    border-radius: 4px;
    margin-bottom: 2px;

    &:hover {
        background: rgba(240, 242, 245, 1);
    }

    &.active {
        background: rgba(240, 242, 245, 1);

        .filter-text {
            font-weight: 500;
        }
    }
}

.filter-icon {
    width: 16px;
    height: 16px;
    margin-right: 8px;
    flex-shrink: 0;
}

.filter-text {
    font-weight: 400;
}

.content-area {
    flex: 1;
    display: flex;
    flex-direction: column;
    overflow-y: auto;
    padding: 12px 8px;
    gap: 16px;
}
.content-title {
    font-size: 14px;
    line-height: 22px;
    color: rgba(137, 138, 140, 1);
    padding: 0px 8px;
}
.content-content-empty {
    text-align: center;
    font-size: 14px;
    line-height: 22px;
    color: rgba(137, 138, 140, 1);
    padding: 8px;
}
.kb-item-header {
    display: flex;
    align-items: center;
    padding: 8px;
    border-radius: 4px;
    transition: all 0.2s ease;
    cursor: pointer;

    &:hover {
        background: rgba(240, 242, 245, 1);
    }

    &.is-selected {
        background: rgba(240, 242, 245, 1);
    }

    .kb-icon {
        margin-right: 8px;
        flex-shrink: 0;
    }
}
.kb-title {
    flex: 1;
    font-size: 14px;
    font-weight: 400;
    color: var(--el-text-primary);
}

.empty-state {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    text-align: center;
    font-size: 14px;
    color: rgba(137, 138, 140, 1);
    min-height: 200px;
}

.loading-container {
    padding: 8px;
}

.loading-skeleton {
    display: flex;
    align-items: center;
    padding: 8px;
    margin-bottom: 4px;
    animation: pulse 1.5s ease-in-out infinite;

    .skeleton-icon {
        width: 20px;
        height: 20px;
        border-radius: 4px;
        background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
        background-size: 200% 100%;
        animation: shimmer 1.5s ease-in-out infinite;
        margin-right: 8px;
        flex-shrink: 0;
    }

    .skeleton-text {
        flex: 1;
        height: 14px;
        border-radius: 4px;
        background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
        background-size: 200% 100%;
        animation: shimmer 1.5s ease-in-out infinite;
    }
}

@keyframes shimmer {
    0% {
        background-position: 200% 0;
    }
    100% {
        background-position: -200% 0;
    }
}

@keyframes pulse {
    0%,
    100% {
        opacity: 1;
    }
    50% {
        opacity: 0.7;
    }
}
</style>
