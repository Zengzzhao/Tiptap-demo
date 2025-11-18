// 工具方法
import { ToolItemKey } from '../types';

// 将编辑器内部数据格式转换为外部需要的变量对象格式
// {'a':'1','b':'2'}变为[{key:'a',value:'1',type:'text-input'},{key:'b',value:'2',type:'file'}]形式
export function transformVariablesObjectToArray(variables: Record<string, string>) {
    return Object.entries(variables).map(([key, value]) => {
        const type = /^(image::|audio::|video::)/.test(key) ? 'file' : 'text-input';
        return { key, value, type };
    });
}

// 将文本中的换行符\n转换为<br>标签
export function convertNewlinesToBr(text: string) {
    return text.replace(/\n/g, '<br>');
}

// 将knowledgeBase,mcpInfoList,memoryVariables数据转换为
// [{
//      knowledgeBase:[],
//      mcpInfoList:[],
//      memoryVariables:[]
// }]格式
export function transformToolsDataToArrayFormat(toolsData: {
    knowledgeBase: any;
    mcpInfoList?: any;
    memoryVariables?: any;
}) {
    return [
        {
            [ToolItemKey.knowledgeBase]: toolsData.knowledgeBase || [],
            [ToolItemKey.mcpInfoList]: toolsData.mcpInfoList || [],
            [ToolItemKey.memoryVariables]: toolsData.memoryVariables || [],
        },
    ];
}
