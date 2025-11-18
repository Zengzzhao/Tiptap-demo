import type { Ref } from 'vue';

// 变量数据格式
export interface Variables {
    [key: string]: string;
}
// 共享数据仓库
export interface SharedStore {
    variables: Ref<Variables>; // 变量数据
    setVariable(key: string, value: string): void; // 设置变量值
    getVariable(key: string): string | undefined; // 获取变量值
    resetVariables(): void; // 重置变量数据
}
// 工具项Key枚举
export enum ToolItemKey {
    knowledgeBase = 'knowledgeBase',
    mcpInfoList = 'mcpInfoList',
    memoryVariables = 'memoryVariables',
}
