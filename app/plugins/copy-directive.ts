import type {DirectiveBinding} from "vue";

/**
 * 自定义复制指令
 */
export default defineNuxtPlugin((nuxtApp) => {
    interface ElType extends HTMLElement {
        copyData: string | number;
        __handleClick__: any;
    }

    function handleClick(this: ElType) {
        // 用 String 包一层，避免数字被 toLocaleString 加千分位
        const text = String(this.copyData ?? '');
        navigator.clipboard.writeText(text)
            .then(() => {
                message.success('复制成功')
            })
            .catch(() => {
                message.error('复制失败')
            });
    }

    nuxtApp.vueApp.directive('copy', {
        mounted (el: ElType, binding: DirectiveBinding) {
            el.copyData = binding.value;
            el.__handleClick__ = handleClick;
            el.addEventListener('click', el.__handleClick__);
        },
        updated(el: ElType, binding: DirectiveBinding) {
            el.copyData = binding.value;
        },
        beforeUnmount(el: ElType) {
            el.removeEventListener('click', el.__handleClick__);
        },
        getSSRProps (binding, vnode) {
            // you can provide SSR-specific props here
            return {}
        }
    })
})