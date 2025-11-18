// 常量文件

// 变量按钮的 SVG 编辑图标
export const editIconSVG = `<svg class="promptEditor-variable-edit-svg" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" contentScriptType="text/ecmascript" fill="none" width="16" zoomAndPan="magnify" contentStyleType="text/css" viewBox="0 0 16 16" height="16" preserveAspectRatio="xMidYMid meet" version="1.0"><path class="promptEditor-variable-edit-svg-path" fill="#999999" d="M9.72656 1.73035C10.1151 1.32893 10.7573 1.32359 11.1523 1.71863L14.3105 4.87683C14.7056 5.27191 14.7004 5.91508 14.2988 6.30359L7.37793 12.9999H13.75C14.1642 12.9999 14.5 13.3357 14.5 13.7499C14.4999 14.164 14.1642 14.4999 13.75 14.4999H3.25C3.21144 14.4999 3.17371 14.4957 3.13672 14.4901H2.53906C1.98688 14.49 1.53906 14.0423 1.53906 13.4901V10.5966C1.53914 10.3372 1.63997 10.0877 1.82031 9.90124L9.72656 1.73035ZM3.00098 10.8993V12.9999H5.12988L12.9082 5.59558L10.4336 3.12097L3.00098 10.8993Z"/></svg>`;

// 全局点击时触发关闭PromptParameterEditor的白名单（包含白名单内类名的元素点击时不关闭PromptParameterEditor）
// add-var-btn:填写变量按钮
// promptEditor-variable-edit-btn:编辑器内的变量编辑按钮
// promptEditor-variable-edit-value:变量编辑按钮下的变量值展示span
// promptEditor-variable-edit-svg:变量编辑按钮下的svg图标
// prompt-parameter-editor:PromptParameterEditor本身
export const whiteListClass = [
    'add-var-btn',
    'promptEditor-variable-edit-btn',
    'promptEditor-variable-edit-value',
    'promptEditor-variable-edit-svg',
    'promptEditor-variable-edit-svg-path',
    'prompt-parameter-editor',
];
