<script setup lang="ts">
import MarkdownIt from 'markdown-it';
import mdKatex from '@traptitech/markdown-it-katex';
import mila from 'markdown-it-link-attributes';
import hljs from 'highlight.js';
import '~/assets/lib/style.less';
import 'katex/dist/katex.min.css';
import '~/assets/lib/tailwind.css';
import '~/assets/lib/highlight.less';
import '~/assets/lib/github-markdown.less';
import {copyToClip} from "~/utils/copy";

const props = withDefaults(defineProps<{
  // Markdown 内容
  content: string;
  // 把 Markdown 生成的 h1 降级为 h2，避免页面出现多个 H1
  demoteH1?: boolean;
}>(), {
  demoteH1: false
});

const textRef = ref<HTMLElement | null>(null);

const mdi = new MarkdownIt({
  html: false,
  linkify: true,
  highlight(code, language) {
    const validLang = !!(language && hljs.getLanguage(language))
    if (validLang) {
      const lang = language ?? ''
      return highlightBlock(hljs.highlight(code, { language: lang }).value, lang)
    }
    return highlightBlock(hljs.highlightAuto(code).value, '')
  },
})

/**
 * 后台 Markdown 的“文字颜色”工具会写入：
 * <span style="color:#ff0000">文字</span>
 * 这里只识别这一种安全写法，html:false 下也能渲染颜色，
 * 其他原始 HTML 仍然按普通文本转义。
 */
const colorSpanOpen = /^<span\s+style="color:\s*(#[0-9a-fA-F]{3,8})\s*;?\s*"\s*>/;
const colorSpanClose = /^<\/span>/;

mdi.inline.ruler.before('text', 'color_span', (state: any, silent: boolean) => {
  const source = state.src.slice(state.pos);
  const open = colorSpanOpen.exec(source);
  const closing = colorSpanClose.test(source);
  if (!open && !closing) {
    return false;
  }
  if (!silent) {
    if (open) {
      const token = state.push('color_span_open', 'span', 1);
      token.meta = { color: open[1] };
      state.pos += open[0].length;
    } else {
      state.push('color_span_close', 'span', -1);
      state.pos += '</span>'.length;
    }
    return true;
  }
  state.pos += open ? open[0].length : '</span>'.length;
  return true;
});
mdi.renderer.rules.color_span_open = (tokens, idx) => {
  const color = String(tokens[idx].meta?.color ?? '#000000');
  return `<span style="color:${color}">`;
};
mdi.renderer.rules.color_span_close = () => '</span>';

mdi.use(mila as any, { attrs: { target: '_blank', rel: 'noopener' } })
mdi.use(mdKatex, { blockClass: 'katexmath-block rounded-md p-[10px]', errorColor: ' #cc0000' })

/**
 * 编辑器插入视频时使用 ![video](url) 图片语法，这里按视频渲染，
 * 避免开启 Markdown 原始 HTML 带来的 XSS 风险。
 */
function isVideoSource(src?: string | null, alt?: string | null) {
  const altText = String(alt ?? '').trim().toLowerCase();
  if (altText === 'video' || altText === '视频') {
    return true;
  }
  const clean = String(src ?? '').split(/[?#]/);
  const path = (clean[0] ?? '').toLowerCase();
  return /\.(mp4|webm|ogg|ogv|mov|m4v)$/.test(path);
}

const defaultImageRule = mdi.renderer.rules.image;
mdi.renderer.rules.image = (tokens, idx, options, env, self) => {
  const token = tokens[idx];
  const src = token?.attrGet('src') ?? '';
  const alt = token?.content ?? '';
  if (token && isVideoSource(src, alt)) {
    const safeSrc = mdi.utils.escapeHtml(src);
    return `<video class="md-video" src="${safeSrc}" controls playsinline preload="metadata"></video>`;
  }
  if (defaultImageRule) {
    return defaultImageRule(tokens, idx, options, env, self);
  }
  return self.renderToken(tokens, idx, options);
};

const text = computed(() => {
  const html = mdi.render(props.content ?? '');
  if (!props.demoteH1) {
    return html;
  }
  return html
      .replace(/<h1(\s[^>]*)?>/g, '<h2$1>')
      .replace(/<\/h1>/g, '</h2>');
})

function highlightBlock(str: string, lang?: string) {
  return `<pre class="code-block-wrapper"><div class="code-block-header"><span class="code-block-header__lang">${lang}</span><span class="code-block-header__copy">复制代码</span></div><code class="hljs code-block-body ${lang}">${str}</code></pre>`
}

/**
 * 使用事件委托：v-html 更新后无需重复绑定，也不会因为匿名函数无法解绑而泄漏
 */
function handleCopyClick(event: MouseEvent) {
  const target = event.target as HTMLElement | null;
  const btn = target?.closest?.('.code-block-header__copy') as HTMLElement | null;
  if (!btn) {
    return;
  }
  const code = btn.parentElement?.nextElementSibling?.textContent;
  if (!code) {
    return;
  }
  copyToClip(code).then(() => {
    btn.textContent = '复制成功'
    setTimeout(() => {
      if (btn.isConnected) {
        btn.textContent = '复制代码'
      }
    }, 1000)
  }).catch(() => {
    // 复制失败时保持原文案
  })
}

onMounted(() => {
  textRef.value?.addEventListener('click', handleCopyClick)
})

onUnmounted(() => {
  textRef.value?.removeEventListener('click', handleCopyClick)
})
</script>

<template>
  <div ref="textRef">
    <div class="markdown-body" v-html="text"></div>
  </div>
</template>

<style scoped lang="less">
  :deep(.markdown-body video) {
    display: block;
    max-width: 100%;
    max-height: 520px;
    margin: 12px 0;
    background: #000;
    border-radius: 8px;
  }
</style>