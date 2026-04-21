import { ref, provide, inject } from "vue";

const key = Symbol("CzmMap");

export function provideCzmMap() {
  const viewerRef = ref();

  const vars = { viewerRef };
  provide(key, vars);
  return vars;
}

export function useCzmMap() {
  const czmMap = inject(key);

  if (!czmMap) throw new Error("CzmMap 未注册");

  return czmMap;
}
