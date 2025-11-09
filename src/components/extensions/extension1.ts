import { Extension } from "@tiptap/vue-3";

export const Extension1 = Extension.create({
  name: "extension1",
  onCreate(){
    console.log(1);
  }
});
