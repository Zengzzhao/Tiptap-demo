import { computePosition, flip, shift } from "@floating-ui/dom";
import { posToDOMRect, VueRenderer } from "@tiptap/vue-3";
import MentionList from "./MentionList.vue";

const updatePosition = (editor: any, element: HTMLElement) => {
  const virtualElement = {
    getBoundingClientRect: () =>
      posToDOMRect(
        editor.view,
        editor.state.selection.from,
        editor.state.selection.to,
      ),
  };

  computePosition(virtualElement, element, {
    placement: "bottom-start",
    strategy: "absolute",
    middleware: [shift(), flip()],
  }).then(({ x, y, strategy }) => {
    element.style.width = "max-content";
    element.style.position = strategy;
    element.style.left = `${x}px`;
    element.style.top = `${y}px`;
  });
};

// 参见源码：https://github.com/ueberdosis/tiptap/blob/main/packages/suggestion/src/suggestion.ts
export default {
  items: ({ query }: { query: string }) => {
    return [
      "Lea Thompson",
      "Cyndi Lauper",
      "Tom Cruise",
      "Madonna",
      "Jerry Hall",
      "Joan Collins",
      "Winona Ryder",
      "Christina Applegate",
      "Alyssa Milano",
      "Molly Ringwald",
      "Ally Sheedy",
      "Debbie Harry",
      "Olivia Newton-John",
      "Elton John",
      "Michael J. Fox",
      "Axl Rose",
      "Emilio Estevez",
      "Ralph Macchio",
      "Rob Lowe",
      "Jennifer Grey",
      "Mickey Rourke",
      "John Cusack",
      "Matthew Broderick",
      "Justine Bateman",
      "Lisa Bonet",
    ]
      .filter((item) => item.toLowerCase().startsWith(query.toLowerCase()))
      .slice(0, 5);
  },

  // 渲染函数：自动渲染出弹窗
  render: () => {
    let component: any;
    return {
      onStart: (props: any) => {
        component = new VueRenderer(MentionList, {
          props,
          editor: props.editor,
        });
        if (!props.clientRect) {
          return;
        }
        component.element.style.position = "absolute";
        document.body.appendChild(component.element);
        updatePosition(props.editor, component.element);
      },
      onUpdate(props: any) {
        component.updateProps(props);
        if (!props.clientRect) {
          return;
        }
        updatePosition(props.editor, component.element);
      },
      onKeyDown(props: any) {
        if (props.event.key === "Escape") {
          component.destroy();
          return true;
        }
        return component.ref?.onKeyDown(props);
      },
      onExit() {
        component.element.remove();
        component.destroy();
      },
    };
  },
};
